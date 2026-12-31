"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { staff, loadSettings } from "@/lib/auth";
import { addDays, isDate, today } from "@/lib/format";
import { parseCsv, rowsToLeads } from "@/lib/csv";
import { readAudit } from "@/lib/audit";
import { buildMessage } from "@/lib/messages";
import { MONTH_ONE } from "@/lib/playbook";
import { proposalPrice } from "@/lib/settings";
import { stageName, STAGES, type Lead, type Niche, type Stage } from "@/lib/types";

export type Result = { ok: true; message?: string } | { ok: false; message: string };
const bad = (message: string): Result => ({ ok: false, message });
const str = (v: unknown, max = 2000) => String(v ?? "").trim().slice(0, max);
const strings = (o: unknown, max = 5000) => Object.fromEntries(Object.entries((o ?? {}) as object).slice(0, 200).filter(([k]) => /^\w{1,40}$/.test(k)).map(([k, v]) => [k, String(v ?? "").slice(0, max)]));

export async function createLead(_: Result | null, f: FormData): Promise<Result> {
  const { db } = await staff();
  const business = str(f.get("business"), 160), niche_id = str(f.get("niche_id"));
  if (!business) return bad("Add the business name.");
  if (!niche_id) return bad("Choose a niche.");
  const city = str(f.get("city"), 160);
  const { data: same } = await db.from("leads").select("id,city").ilike("business", business.replace(/[\\%_]/g, "\\$&"));
  if (same?.some((l) => l.city.toLowerCase() === city.toLowerCase())) return bad("That business is already in your leads for this city.");
  const { data, error } = await db.from("leads").insert({
    business, niche_id, city, contact: str(f.get("contact"), 160), email: str(f.get("email"), 200), phone: str(f.get("phone"), 60), website: str(f.get("website"), 300),
    facts: { gap: str(f.get("gap"), 500) }, next_action: "First contact", next_action_on: today(),
  }).select("id").single();
  if (error) return bad("That didn’t save. Please try again.");
  redirect(`/admin/leads/${data.id}`);
}

export async function importLeads(_: Result | null, f: FormData): Promise<Result> {
  const { db } = await staff();
  const niche_id = str(f.get("niche_id")), file = f.get("file");
  if (!niche_id) return bad("Choose a niche.");
  const text = file instanceof File && file.size ? (file.size > 900_000 ? "" : await file.text()) : String(f.get("text") ?? "");
  if (!text.trim()) return bad("Paste your list or choose a CSV file under 900 KB.");
  const rows = rowsToLeads(parseCsv(text)).slice(0, 2000);
  if (!rows.length) return bad("No businesses found. Put one business on each line.");
  const have = new Set<string>(), key = (b: string, c: string) => `${b.toLowerCase()}|${c.toLowerCase()}`;
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from("leads").select("business,city").order("id").range(from, from + 999);
    if (error) return bad("Couldn’t check for duplicates. Please try again.");
    data.forEach((l) => have.add(key(l.business, l.city)));
    if (data.length < 1000) break;
  }
  const fresh = rows.filter((r) => { const k = key(r.business, r.city); return !have.has(k) && have.add(k); });
  if (fresh.length) {
    const { error } = await db.from("leads").insert(fresh.map((r) => ({ ...r, niche_id, source: "import", next_action: "First contact" })));
    if (error) return bad("The list didn’t save. Please try again.");
  }
  revalidatePath("/admin", "layout");
  return { ok: true, message: `${fresh.length} added. ${rows.length - fresh.length} skipped because they were already there.` };
}

const TEXT = ["business", "contact", "email", "phone", "website", "city", "next_action", "video_call_at"] as const;
export async function saveLead(id: string, patch: Partial<Record<string, unknown>>): Promise<Result> {
  const { db } = await staff();
  const out: Record<string, unknown> = {};
  for (const k of TEXT) if (k in patch) out[k] = str(patch[k], 300);
  if ("business" in out && !out.business) return bad("The business needs a name.");
  if ("niche_id" in patch) out.niche_id = str(patch.niche_id) || null;
  if ("next_action_on" in patch) out.next_action_on = isDate(patch.next_action_on) ? patch.next_action_on : null;
  if ("do_not_contact" in patch) { out.do_not_contact = !!patch.do_not_contact; if (patch.do_not_contact) { out.next_action = ""; out.next_action_on = null; } }
  if ("split_offered" in patch) out.split_offered = !!patch.split_offered;
  if ("facts" in patch) out.facts = strings(patch.facts);
  if ("discovery" in patch) out.discovery = strings(patch.discovery);
  if ("audit" in patch) { const { data } = await db.from("leads").select("audit").eq("id", id).single(); out.audit = { ...(data?.audit ?? {}), ...readAudit(patch.audit) }; }
  if ("proposal" in patch) {
    // Keep the client's own acceptance. Staff can't write it here.
    const { data } = await db.from("leads").select("proposal").eq("id", id).single();
    const p = strings(patch.proposal);
    out.proposal = { ...(data?.proposal ?? {}), goal: p.goal ?? "", plan: p.plan ?? "" };
  }
  if (!Object.keys(out).length) return { ok: true };
  const { data, error } = await db.from("leads").update(out).eq("id", id).select("id");
  if (error || !data?.length) return bad("That didn’t save. Please try again.");
  revalidatePath("/admin", "layout"); // so the Back button never brings back old answers
  return { ok: true };
}

const NEXT: Partial<Record<Stage, [string, number]>> = {
  discovery_booked: ["Hold the first call", 1], discovery_done: ["Run the audit in your audit tool", 1], audit_ready: ["Hold the second call", 1],
  video_booked: ["Hold the second call", 2], proposal_sent: ["Follow up on the proposal", 2],
};
export async function setStage(id: string, stage: string): Promise<Result> {
  const { db } = await staff();
  if (!STAGES.some(([k]) => k === stage)) return bad("Unknown stage.");
  const { data: l } = await db.from("leads").select("stage,next_action_on").eq("id", id).single();
  if (!l) return bad("Lead not found.");
  if (l.stage === stage) return { ok: true };
  if (l.stage === "won") return bad("This lead is already a client.");
  if (stage === "won") return bad("Open the Proposal tab and choose “They said yes” to mark this as won.");
  const n = NEXT[stage as Stage];
  const { error } = await db.from("leads").update({ stage, ...(stage === "lost" ? { next_action: "", next_action_on: null } : n ? { next_action: n[0], next_action_on: addDays(today(), n[1]) } : {}) }).eq("id", id);
  if (error) return bad("That didn’t save. Please try again.");
  await db.from("activities").insert({ lead_id: id, kind: "stage", body: `Moved to ${stageName(stage)}` });
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function addNote(id: string, body: string, kind: "note" | "call" = "note"): Promise<Result> {
  const { db } = await staff();
  if (!str(body)) return bad("Write something first.");
  const { error } = await db.from("activities").insert({ lead_id: id, kind: kind === "call" ? "call" : "note", body: str(body, 5000) });
  if (error) return bad("That didn’t save. Please try again.");
  if (kind === "call") {
    await db.from("leads").update({ stage: "contacted", next_action: "Send an email or call again", next_action_on: addDays(today(), 3) }).eq("id", id).eq("stage", "new");
  }
  revalidatePath("/admin", "layout");
  return { ok: true };
}

const WAIT: Record<string, [string, number] | undefined> = { email1: ["Send email 2", 3], email2: ["Send email 3", 4], email3: ["Send email 4", 7] };
/** Records messages as sent. Checks every rule again here, so a blocked message can't slip through. */
export async function markSent(ids: string[], template: string): Promise<Result> {
  const { db } = await staff(); const s = await loadSettings();
  const t = s.templates.find((x) => x.key === template);
  if (!t || !ids.length || ids.length > 500) return bad("Choose between 1 and 500 messages.");
  const { data } = await db.from("leads").select("*").in("id", ids);
  const { data: niches } = await db.from("niches").select("*");
  const { data: sent } = await db.from("activities").select("lead_id").in("lead_id", ids).eq("kind", "email").eq("body", `${t.name} sent`);
  const already = new Set(sent?.map((x) => x.lead_id));
  let n = 0;
  for (const l of (data ?? []) as Lead[]) {
    if (already.has(l.id) || buildMessage(t, l, (niches as Niche[]).find((x) => x.id === l.niche_id) ?? null, s, today()).blocks.length) continue;
    const { error } = await db.from("activities").insert({ lead_id: l.id, kind: "email", body: `${t.name} sent` });
    if (error) continue;
    const w = WAIT[t.key], early = ["new", "contacted"].includes(l.stage);
    if (early) await db.from("leads").update({ stage: "contacted", next_action: w?.[0] ?? "", next_action_on: w ? addDays(today(), w[1]) : null }).eq("id", l.id);
    n++;
  }
  revalidatePath("/admin", "layout");
  return n ? { ok: true, message: `${n} marked as sent.` } : bad("Nothing to mark. These were already sent or are blocked.");
}

export async function winLead(id: string, split: boolean): Promise<Result> {
  const { db } = await staff(); const s = await loadSettings();
  const { data: l } = await db.from("leads").select("proposal").eq("id", id).single();
  const { price, deposit } = proposalPrice(l?.proposal ?? {}, s);
  const { data, error } = await db.rpc("win_lead", { p_lead: id, p_tasks: MONTH_ONE, p_split: split, p_price: price, p_deposit: deposit });
  if (error) return bad(error.message.includes("split") ? error.message : "The client wasn’t created. Please try again.");
  revalidatePath("/admin", "layout");
  redirect(`/admin/clients/${data}`);
}

export async function deleteLead(id: string): Promise<Result> {
  const { db, owner } = await staff();
  if (!owner) return bad("Only the owner can delete a lead.");
  const { error } = await db.from("leads").delete().eq("id", id);
  if (error) return bad("This lead is already a client, so it can’t be deleted.");
  revalidatePath("/admin", "layout");
  redirect("/admin/leads");
}
