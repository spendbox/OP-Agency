"use server";
import { revalidatePath } from "next/cache";
import { loadSettings, staff } from "@/lib/auth";
import { uuid } from "@/lib/data";
import { fileType, MAX_FILE, MAX_SCANS } from "@/lib/files";
import { addDays, isDate, today } from "@/lib/format";
import { readDraft } from "@/lib/written";
import type { Facts, FileKind, Lead, Research, Written } from "@/lib/types";
import type { Result } from "./leads";
const bad = (message: string): Result => ({ ok: false, message }), FAIL = "That didn’t save. Please try again.";
/** Saves one file for a lead. A new online check or team list replaces the old one. */
export async function uploadFile(id: string, kind: FileKind, form: FormData): Promise<Result> {
  const { db } = await staff(), f = form.get("file"); uuid(id); if (!["check", "team", "scan"].includes(kind)) return bad("Unknown kind of file.");
  if (!(f instanceof File) || !f.size) return bad("Choose a file first."); if (f.size > MAX_FILE) return bad(`${f.name} is too big. Keep each file under 3.5 MB.`);
  if (kind === "check" && /team.?only/i.test(f.name)) return bad("That’s the team’s own list. Choose the PDF made for the owner.");
  const b = Buffer.from(await f.arrayBuffer()), type = fileType(f.name, b); if (!type || (kind !== "scan" && type !== "application/pdf")) return bad(kind === "scan" ? `${f.name} isn’t a PDF, a picture or a CSV file.` : `${f.name} isn’t a PDF.`);
  const { data: old, error } = await db.from("lead_files").select("id").eq("lead_id", id).eq("kind", kind); if (error) return bad(FAIL);
  if (kind === "scan" && old.length >= MAX_SCANS) return bad(`Keep to ${MAX_SCANS} reports. Take one off first.`);
  const name = f.name.replace(/[\u0000-\u001f/\\]+/g, " ").trim().slice(0, 200) || "file", { error: e2 } = await db.from("lead_files").insert({ lead_id: id, kind, name, type, size: f.size, data: b.toString("base64") }); if (e2) { console.error("File not saved:", e2.code); return bad(FAIL); }
  if (kind !== "scan" && old.length) await db.from("lead_files").delete().in("id", old.map((x) => x.id));
  if (kind === "check") { const { data: l } = await db.from("leads").select("research").eq("id", id).single(); if (l?.research?.ok) await db.from("leads").update({ research: { ...l.research, ok: "" } }).eq("id", id); } // new file, so the facts must be read and checked again
  // A check older than a week can't be sent, so old files only take up room. What was read from them stays on the lead.
  await Promise.all([db.from("lead_files").delete().in("kind", ["check", "team"]).lt("created_at", addDays(today(), -14)), db.from("lead_files").delete().eq("kind", "scan").lt("created_at", addDays(today(), -60))]);
  revalidatePath("/admin", "layout"); return { ok: true };
}
export async function removeFile(id: string, file: string): Promise<Result> {
  const { db } = await staff(), { error } = await db.from("lead_files").delete().eq("id", uuid(file)).eq("lead_id", uuid(id)); if (error) return bad(FAIL);
  revalidatePath("/admin", "layout"); return { ok: true };
}
const KEYS: (keyof Facts)[] = ["service", "area", "competitor1", "competitor2", "gap", "map_checked_on", "ai_competitor1", "ai_competitor2", "ai_answer", "ai_checked_on", "reviews90", "competitor_reviews90", "reviews_checked_on"];
/** A person says the facts are right. Emails and calls written before a change must be looked at again. */
export async function confirmFacts(id: string, facts: Facts, at: string): Promise<Result> {
  const { db } = await staff(), { data: l } = await db.from("leads").select("facts,research").eq("id", uuid(id)).maybeSingle(); if (!l) return bad("Lead not found.");
  const next: Facts = { ...l.facts }; for (const k of KEYS) next[k] = String(facts?.[k] ?? "").trim().slice(0, 5000); next.gap = next.gap!.replace(/[.\s]+$/, "");
  if (next.competitor1 && !isDate(next.map_checked_on)) return bad("Add the date you checked Google Maps."); if (!next.gap) return bad("Add the one gap. It is what the first email is about.");
  for (const [d, what] of [[next.map_checked_on, "the map"], [next.ai_checked_on, "ChatGPT"], [next.reviews_checked_on, "reviews"], [at, "the gap check"]]) if (d && (!isDate(d) || d > today())) return bad(`The date for ${what} isn’t right.`);
  next.map_result = next.competitor1 ? "yes" : "";
  const r = (l.research ?? {}) as Research, research: Research = { ...r, at: isDate(at) ? at : r.at || next.map_checked_on || undefined }, same = r.ok && research.at === r.at && KEYS.every((k) => (l.facts?.[k] ?? "") === (next[k] ?? "")); if (!same) research.ok = new Date().toISOString();
  const { error } = await db.from("leads").update({ facts: next, research }).eq("id", id); if (error) return bad(FAIL);
  revalidatePath("/admin", "layout"); return { ok: true, message: "Saved. Now write the emails." };
}
/** Changes one written email by hand. The person saving it has read it against the facts. */
export async function saveDraft(id: string, key: string, subject: string, body: string): Promise<Result> {
  const { db } = await staff(), s = await loadSettings(), { data } = await db.from("leads").select("written,research").eq("id", uuid(id)).maybeSingle(), l = data as Pick<Lead, "written" | "research"> | null; if (!l?.written?.emails?.some((e) => e.key === key)) return bad("Write the emails first.");
  const d = readDraft({ key, subject, body }, l.research?.ok ?? "", s); if (!d?.subject || !d.body) return bad("Add a subject and a message.");
  return put(id, { ...l.written, emails: l.written.emails.map((e) => (e.key === key ? { ...d, edited: true } : e)) }, "Saved.");
}
/** Goes back to the standard emails, or to the playbook's own words for a call. */
export async function dropWritten(id: string, what: "emails" | "first" | "second"): Promise<Result> {
  const { db } = await staff(), { data } = await db.from("leads").select("written").eq("id", uuid(id)).maybeSingle(), w = { ...(data?.written as Written | undefined) };
  if (what === "emails") { delete w.emails; delete w.emailsAt; delete w.emailsCost; } else if (what === "first" || what === "second") delete w[what]; else return bad("Unknown.");
  return put(id, w, "Back to the standard words.");
}
async function put(id: string, written: Written, message: string): Promise<Result> {
  const { db } = await staff(), { error } = await db.from("leads").update({ written }).eq("id", id); if (error) return bad(FAIL);
  revalidatePath("/admin", "layout"); return { ok: true, message };
}
