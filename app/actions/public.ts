"use server";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { serverDb } from "@/lib/supabase";
import { env } from "@/lib/env";
import { emailOwner } from "@/lib/notify";
import { mergeSettings } from "@/lib/settings";
import { COUNTRIES, today } from "@/lib/format";
import type { Result } from "./leads";
const bad = (message: string): Result => ({ ok: false, message });
const str = (v: unknown, max: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);

async function tooMany(db: ReturnType<typeof serverDb>, bucket: string, perHour: number, perDay: number) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const ip_hash = createHmac("sha256", env.secret()).update(`${bucket}|${ip}`).digest("hex");
  await db.from("form_hits").delete().lt("created_at", new Date(Date.now() - 2 * 864e5).toISOString());
  await db.from("form_hits").insert({ ip_hash });
  const mine = await db.from("form_hits").select("id", { count: "exact", head: true }).eq("ip_hash", ip_hash).gt("created_at", new Date(Date.now() - 36e5).toISOString());
  const all = await db.from("form_hits").select("id", { count: "exact", head: true }).gt("created_at", new Date(Date.now() - 864e5).toISOString());
  return mine.error || all.error || (mine.count ?? 0) > perHour || (all.count ?? 0) > perDay;
}
const DONE: Result = { ok: true, message: "Thank you. We have your details and will be in touch to set a time for your map check." };

/** The free map check form. Only saves a lead. It never starts a lookup of any kind. */
export async function requestCheck(_: Result | null, f: FormData): Promise<Result> {
  const started = Number(f.get("t"));
  // Never say thanks for something that wasn't saved. A real person can be caught by these two checks, and must be able to try again.
  if (str(f.get("leave_blank"), 200)) return bad("That didn’t send. Please reload the page and try again.");
  if (started && Date.now() - started < 2500) return bad("Please check your details, then press the button once more.");
  const business = str(f.get("business"), 160), contact = str(f.get("contact"), 120), email = str(f.get("email"), 200).toLowerCase(), country = str(f.get("country"), 40), town = str(f.get("city"), 100);
  // The country goes after the town, so the lead and the automatic check both know where it is
  const city = town && country !== COUNTRIES[0] && COUNTRIES.includes(country) && !town.toLowerCase().endsWith(country.toLowerCase()) ? `${town}, ${country}` : town;
  const phone = str(f.get("phone"), 40), website = str(f.get("website"), 200), slug = str(f.get("niche"), 60);
  if (!business || !contact || !city) return bad("Please fill in your name, business and city.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad("Please check your email address.");
  if (/https?:|www\.|<|>/i.test(business + contact + city)) return bad("Please leave links out of your name, business and city.");
  try {
    const db = serverDb();
    if (await tooMany(db, "check", 5, 200)) return bad("We’ve had a lot of requests from here. Please try again in an hour.");
    const { data: n } = await db.from("niches").select("id").eq("slug", slug).eq("published", true).maybeSingle();
    // The same business asking again within a day goes on the lead it already has. The owner still hears about it.
    const { data: recent } = await db.from("leads").select("id,business").eq("email", email).eq("source", "website").gt("created_at", new Date(Date.now() - 864e5).toISOString()).limit(20);
    const again = recent?.find((l) => l.business.toLowerCase() === business.toLowerCase()), details = [`Name: ${contact}`, `Where: ${city}`, `Email: ${email}`, `Phone: ${phone || "not given"}`, `Website: ${website || "not given"}`];
    let id = again?.id as string | undefined;
    if (!id) {
      const { data, error } = await db.from("leads").insert({ business, contact, email, city, phone, website, niche_id: n?.id ?? null, source: "website", next_action: "Reply to their map check request", next_action_on: today() }).select("id").single();
      if (error) throw error;
      id = data.id as string;
    }
    const note = (body: string) => db.from("activities").insert({ lead_id: id, user_id: null, kind: "system", body });
    const { error: lost } = await note(again ? `Asked for a free map check again.\n${details.join("\n")}` : "Asked for a free map check on the website.");
    if (again && lost) throw lost;
    // The request is saved by now, so a failed email never loses it
    try {
      const { data: row } = await db.from("settings").select("data").eq("id", 1).single(), s = mergeSettings(row?.data), to = s.alert_email || s.email, site = process.env.VERCEL_PROJECT_PRODUCTION_URL;
      if (to && env.gmail()) {
        const sent = await emailOwner(to, `New map check request: ${business}`, [`${business} asked for a free map check${again ? " again" : ""}.`, "", ...details, "", site ? `Open it in Onepad: https://${site}/admin/leads/${id}` : "Open Onepad to see it.", "", `To answer, write to ${email}`].join("\n"), email);
        await note(sent.ok ? `Email alert sent to ${to}.` : `The email alert didn’t send. ${sent.message}`);
      }
    } catch (e) { console.error("Alert failed", e); }
    return DONE;
  } catch (e) { console.error("Map check form failed", e); return bad("Something went wrong on our side. Please try again in a minute."); }
}

/** A client saying yes from their private proposal link. */
export async function acceptProposal(token: string, _: Result | null, f: FormData): Promise<Result> {
  const name = str(f.get("name"), 120);
  if (name.length < 3) return bad("Please type your full name.");
  const db = serverDb();
  if (await tooMany(db, "accept", 10, 1000)) return bad("Please try again in an hour.");
  const { data: s } = await db.from("shares").select("lead_id,expires_at,cancelled_at,kind").eq("token", token).maybeSingle();
  if (!s || s.kind !== "proposal" || s.cancelled_at || Date.parse(s.expires_at) < Date.now()) return bad("This link is no longer active. Please contact us.");
  const { data: l } = await db.from("leads").select("proposal").eq("id", s.lead_id).single();
  if (!l) return bad("Please contact us.");
  if (l.proposal?.accepted_at) return { ok: true };
  const { error } = await db.from("leads").update({ proposal: { ...l.proposal, accepted_name: name, accepted_at: new Date().toISOString() }, next_action: "They said yes. Send the agreement and payment request", next_action_on: today() }).eq("id", s.lead_id);
  if (error) return bad("Something went wrong. Please try again.");
  await db.from("activities").insert({ lead_id: s.lead_id, user_id: null, kind: "system", body: `${name} accepted the proposal from the private link.` });
  return { ok: true };
}
