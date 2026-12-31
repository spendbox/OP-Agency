"use server";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { staff } from "@/lib/auth";
import { serverDb, userDb } from "@/lib/supabase";
import { isDate, safeUrl } from "@/lib/format";
import { isSignature } from "@/lib/agreement";
import { splitTalk } from "@/lib/script";
import { KNOWN } from "@/lib/messages";
import { mergeSettings } from "@/lib/settings";
import { emailOwner } from "@/lib/notify";
import type { Result } from "./leads";
const bad = (message: string): Result => ({ ok: false, message });
const str = (v: unknown, max = 4000) => String(v ?? "").trim().slice(0, max);
async function origin() { const h = await headers(); const host = h.get("x-forwarded-host") ?? h.get("host") ?? "onepad.site"; return `${/^(localhost|127\.)/.test(host) ? "http" : "https"}://${host}`; }

export async function login(_: Result | null, f: FormData): Promise<Result> {
  const db = await userDb();
  const { data, error } = await db.auth.signInWithPassword({ email: str(f.get("email"), 200), password: String(f.get("password") ?? "") });
  if (error || !data.user) return bad(error?.status === 429 ? "Too many tries. Wait a few minutes." : "That email or password isn’t right.");
  const { data: me } = await db.from("profiles").select("active").eq("id", data.user.id).maybeSingle();
  if (!me?.active) { await db.auth.signOut(); return bad("This account doesn’t have access. Ask the owner to invite you."); }
  redirect("/admin");
}
export async function logout() { await (await userDb()).auth.signOut(); redirect("/login"); }

/** The invite and reset links open this, so an email scanner opening the link can't use it up. */
export async function acceptLink(_: Result | null, f: FormData): Promise<Result> {
  const token_hash = str(f.get("token"), 300), type = f.get("type") === "recovery" ? "recovery" as const : "invite" as const, password = String(f.get("password") ?? "");
  if (password.length < 10) return bad("Use at least 10 characters.");
  const db = await userDb();
  // A second try after a rejected password: the link is used up, but the person is already signed in.
  const first = await db.auth.verifyOtp({ token_hash, type });
  if (first.error && !(f.get("again") === "1" && (await db.auth.getUser()).data.user)) return bad("This link has expired or was already used. Ask the owner for a new one.");
  const { error } = await db.auth.updateUser({ password });
  if (error) return bad("Please choose a different password. " + error.message);
  redirect("/admin");
}
export async function changePassword(_: Result | null, f: FormData): Promise<Result> {
  const { db } = await staff(); const p = String(f.get("password") ?? "");
  if (p.length < 10) return bad("Use at least 10 characters.");
  const { error } = await db.auth.updateUser({ password: p });
  return error ? bad(error.message) : { ok: true, message: "Password changed." };
}

export async function invite(_: (Result & { link?: string }) | null, f: FormData): Promise<Result & { link?: string }> {
  const { owner } = await staff();
  if (!owner) return bad("Only the owner can invite people.");
  const email = str(f.get("email"), 200).toLowerCase(), name = str(f.get("name"), 100), role = f.get("role") === "owner" ? "owner" : "member";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad("Enter a valid email address.");
  const admin = serverDb();
  const { data: old } = await admin.from("profiles").select("id").eq("email", email).maybeSingle();
  if (old) return bad("That person is already on the team. Use “New password link” next to their name.");
  const made = await admin.auth.admin.createUser({ email, email_confirm: true });
  if (made.error) return bad("The invite wasn’t created. " + made.error.message);
  // New accounts start switched off. Only this owner-only step turns one on.
  const on = await admin.from("profiles").update({ name, role, active: true }).eq("id", made.data.user.id).select("id");
  if (on.error || !on.data.length) return bad("The account was made but is switched off. Turn it on in the team list.");
  const { data, error } = await admin.auth.admin.generateLink({ type: "recovery", email });
  if (error) return bad("The account was made, but the link wasn’t. Use “New password link” next to their name.");
  revalidatePath("/admin/settings");
  return { ok: true, message: "Copy this link and send it to them. It works once.", link: `${await origin()}/welcome?type=recovery&token=${data.properties.hashed_token}` };
}
export async function resetLink(id: string): Promise<Result & { link?: string }> {
  const { owner } = await staff();
  if (!owner) return bad("Only the owner can do this.");
  const admin = serverDb();
  const { data: p } = await admin.from("profiles").select("email,active").eq("id", id).maybeSingle();
  if (!p?.active) return bad("Turn their access on first.");
  const { data, error } = await admin.auth.admin.generateLink({ type: "recovery", email: p.email });
  return error ? bad("The link wasn’t created. Please try again.") : { ok: true, link: `${await origin()}/welcome?type=recovery&token=${data.properties.hashed_token}` };
}
export async function saveMember(id: string, patch: { role?: string; active?: boolean }): Promise<Result> {
  const { db, owner } = await staff();
  if (!owner) return bad("Only the owner can change the team.");
  const row: Record<string, unknown> = {};
  if (patch.role) row.role = patch.role === "owner" ? "owner" : "member";
  if ("active" in patch) row.active = !!patch.active;
  const { error } = await db.from("profiles").update(row).eq("id", id);
  if (error) return bad(error.message.includes("owner") ? error.message : "That didn’t save. Please try again.");
  revalidatePath("/admin/settings");
  return { ok: true };
}

const TEXT = ["agency_name", "your_name", "postal_address", "email", "alert_email", "phone", "about", "headline", "subhead", "faq", "signer_name", "signer_title", "agreement_ending", "agreement_other"] as const;
const NUM = { price: [1, 1e6], deposit: [1, 1e6], target_clients: [1, 1000], target_days: [1, 1000] } as const;
export async function saveSettings(_: Result | null, f: FormData): Promise<Result> {
  const { db, owner } = await staff();
  if (!owner) return bad("Only the owner can change settings.");
  const { data: cur } = await db.from("settings").select("data").eq("id", 1).single();
  const next: Record<string, unknown> = { ...(cur?.data ?? {}) };
  for (const k of TEXT) if (f.has(k)) next[k] = str(f.get(k));
  if (f.has("agency_name") && !next.agency_name) return bad("The agency needs a name.");
  if (next.alert_email && !/^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(String(next.alert_email))) return bad("Check the alert email address. Use one address.");
  if (f.has("headline") && !next.headline) return bad("The home page needs a headline.");
  if (f.has("booking_url")) { const raw = str(f.get("booking_url")); next.booking_url = safeUrl(raw); if (raw && !next.booking_url) return bad("The booking link isn’t a valid web address."); }
  for (const [k, [min, max]] of Object.entries(NUM)) if (f.has(k)) { const n = Number(f.get(k)); if (!(n >= min && n <= max)) return bad("Check the numbers and try again."); next[k] = n; }
  if (f.has("target_start")) next.target_start = isDate(f.get("target_start")) ? f.get("target_start") : "";
  if (f.has("signature")) { const d = str(f.get("signature"), 20001); if (d && !isSignature(d)) return bad("That signature didn’t save. Clear it and draw it again."); if (d && !next.signer_name) return bad("Add the name of the person signing."); next.signature = d; }
  const full = mergeSettings(next);
  if ((f.has("agreement_ending") || f.has("agreement_other")) && splitTalk(`${next.agreement_ending}\n${next.agreement_other}`, full)) return bad("The split first month can’t be written here. It shows by itself, once you switch it on for that lead.");
  if (full.deposit >= full.price) return bad("The first payment must be smaller than the monthly price.");
  if (f.has("t_subject_email1")) {
    next.templates = full.templates.map((t) => ({ ...t, subject: str(f.get(`t_subject_${t.key}`), 200), body: str(f.get(`t_body_${t.key}`), 5000) }));
    for (const t of next.templates as { name: string; subject: string; body: string }[]) {
      if (!t.subject || !t.body) return bad(`${t.name} needs a subject and a message.`);
      if (/[\r\n]/.test(t.subject)) return bad(`${t.name}: keep the subject on one line.`);
      const odd = [...(t.subject + t.body).matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]).find((k) => !KNOWN.includes(k));
      if (odd) return bad(`${t.name} uses {{${odd}}}, which doesn’t exist.`);
      if (!t.body.includes("{{address}}") || !t.body.includes("{{opt_out}}")) return bad(`${t.name} must keep {{address}} and {{opt_out}}.`);
    }
  }
  const { data, error } = await db.from("settings").update({ data: next, updated_at: new Date().toISOString() }).eq("id", 1).select("id");
  if (error || !data?.length) return bad("That didn’t save. Please try again.");
  revalidatePath("/", "layout");
  return { ok: true, message: "Saved." };
}

/** Sends one test email to the owner, so they know new requests will reach them. */
export async function testAlert(): Promise<Result> {
  const { db, owner } = await staff();
  if (!owner) return bad("Only the owner can do this.");
  const { data } = await db.from("settings").select("data").eq("id", 1).single(), s = mergeSettings(data?.data);
  return emailOwner(s.alert_email || s.email, "Onepad test: your alerts work", "This is a test from your Onepad settings. New map check requests will arrive at this address.");
}
