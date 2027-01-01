"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { staff, loadSettings } from "@/lib/auth";
import { addDays, isDate, today } from "@/lib/format";
import { sameKeys, type Row } from "@/lib/import";
import { leadFilter, type LeadFilter } from "@/lib/leadfilter";
import { sendOutreach } from "@/lib/outreach";
import { readAudit } from "@/lib/audit";
import { checkInfo, pdfFor } from "@/lib/check";
import { getFiles, loadFiles } from "@/lib/files";
import { buildMessage, needsPdf } from "@/lib/messages";
import { checkPdf } from "@/lib/pdf";
import { MONTH_ONE } from "@/lib/playbook";
import { proposalPrice } from "@/lib/settings";
import { stageName, STAGES, type Lead, type LeadInfo, type Niche, type Research, type Stage, type Template } from "@/lib/types";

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

const INFO: [keyof LeadInfo, RegExp][] = [["rating", /^\d(\.\d{1,4})?$/], ["reviews", /^\d{1,9}$/], ["photos", /^\d{1,9}$/], ["type", /^.{1,100}$/], ["map", /^https:\/\/([\w-]+\.)*google\.[a-z.]+\/.{0,500}$/i], ["address", /^.{1,300}$/], ["claimed", /^(yes|no)$/], ["email_check", /^(good|bad|unsure|other)$/]];
const clean = (v: unknown, max: number) => str(String(v ?? "").replace(/[\u0000-\u001f]+/g, " "), max);
export type Imported = { ok: true; added: number; filled: number; same: number } | { ok: false; message: string };
/** Saves one part of an uploaded list. The browser reads the file; everything is checked again here. */
export async function importRows(niche_id: string, list: Partial<Row>[]): Promise<Imported> {
  const { db } = await staff(), no = (message: string) => ({ ok: false as const, message });
  if (!niche_id) return no("Choose a niche.");
  if (!Array.isArray(list) || !list.length || list.length > 250) return no("No businesses found in the list.");
  const rows = list.map((r) => ({ business: clean(r?.business, 160), city: clean(r?.city, 160), phone: clean(r?.phone, 60), email: clean(r?.email, 200), website: clean(r?.website, 300), contact: clean(r?.contact, 160), info: Object.fromEntries(INFO.map(([k, ok]) => [k, clean(r?.info?.[k], 500)] as const).filter(([k, v]) => INFO.find(([x]) => x === k)![1].test(v))) as LeadInfo })).filter((r) => r.business);
  type Have = Pick<Lead, "id" | "business" | "city" | "phone" | "email" | "website" | "contact" | "info" | "do_not_contact" | "stage">;
  const have = new Map<string, Have>();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from("leads").select("id,business,city,phone,email,website,contact,info,do_not_contact,stage").order("id").range(from, from + 999);
    if (error) { console.error("Import, reading leads:", error.code, error.message); return no(error.code === "42703" ? "The database is missing the newest change. Run the latest SQL in Supabase first, then try again." : "Couldn’t check for duplicates. Please try again."); }
    for (const l of data as Have[]) for (const k of sameKeys(l)) have.set(k, l);
    if (data.length < 1000) break;
  }
  const fresh: typeof rows = [], fill: { id: string; patch: Record<string, unknown> }[] = []; let same = 0;
  for (const r of rows) {
    const keys = sameKeys(r), old = keys.map((k) => have.get(k)).find(Boolean);
    if (!old) { fresh.push(r); keys.forEach((k) => have.set(k, { ...r, id: "", do_not_contact: false, stage: "new" })); continue; }
    // Already saved: fill in what was empty, and never touch what someone typed.
    const patch: Record<string, unknown> = {}; for (const k of ["phone", "email", "website", "contact"] as const) if (!old[k].trim() && r[k]) patch[k] = r[k];
    const { email_check, ...rest } = r.info, mine = (patch.email ?? old.email) === r.email && email_check ? { email_check } : {}, info = { ...old.info, ...rest, ...mine };
    if (Object.entries(info).some(([k, v]) => old.info?.[k as keyof LeadInfo] !== v)) patch.info = info;
    if (!old.id || old.do_not_contact || old.stage === "won" || !Object.keys(patch).length) same++; else fill.push({ id: old.id, patch });
  }
  if (fresh.length) {
    const { error } = await db.from("leads").insert(fresh.map((r) => ({ ...r, niche_id, source: "import", next_action: "First contact" })));
    if (error) { console.error("Import, saving leads:", error.code, error.message); return no(error.code === "23503" ? "That niche no longer exists. Choose another one." : `The database didn’t accept this part of the list (code ${error.code}). Nothing in this part was saved.`); }
  }
  for (let i = 0; i < fill.length; i += 20) {
    const done = await Promise.all(fill.slice(i, i + 20).map((x) => db.from("leads").update(x.patch).eq("id", x.id)));
    if (done.some((x) => x.error)) return no("Some leads you already had weren’t updated. Upload the same file again to finish.");
  }
  revalidatePath("/admin", "layout");
  return { ok: true, added: fresh.length, filled: fill.length, same };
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
  if ("email" in out) { // an old check belongs to the old address
    const { data } = await db.from("leads").select("email,info").eq("id", id).maybeSingle();
    if (data?.info?.email_check && data.email !== out.email) { const { email_check: _, ...info } = data.info; out.info = info; }
  }
  if (!Object.keys(out).length) return { ok: true };
  const { data, error } = await db.from("leads").update(out).eq("id", id).select("id");
  if (error || !data?.length) return bad("That didn’t save. Please try again.");
  revalidatePath("/admin", "layout"); // so the Back button never brings back old answers
  return { ok: true };
}

/** Changes the words of a gap check, or takes a gap out. The links stay as they were found, and no gap can be added. */
export async function saveCheck(id: string, x: Pick<Research, "headline" | "pages" | "towns"> & { good: string[]; gaps: { i: number; title: string; seen: string; why: string; fix: string; line: string }[]; around?: number[]; ai?: number[]; compare?: number[] }): Promise<Result> {
  const { db } = await staff(), { data: l } = await db.from("leads").select("research").eq("id", id).maybeSingle(), r = (l?.research ?? {}) as Research; if (!r.at) return bad("Run the gap check first.");
  const list = (v: unknown, n: number) => (Array.isArray(v) ? v : []).map((y) => str(y, 60)).filter(Boolean).slice(0, n);
  const gaps = (Array.isArray(x.gaps) ? x.gaps : []).flatMap((g) => { const was = r.gaps?.[g.i], title = str(g.title, 120), seen = str(g.seen, 500); return was && title && seen ? [{ ...was, title, seen, why: str(g.why, 400), fix: str(g.fix, 400), line: str(g.line, 300) }] : []; }).slice(0, 3);
  if (!gaps.length) return bad("Keep at least one gap, with what was seen.");
  const research: Research = { ...r, headline: str(x.headline, 240), pages: list(x.pages, 3), towns: list(x.towns, 6), good: (r.good ?? []).map((g, i) => ({ ...g, point: str(x.good?.[i], 300) })).filter((g) => g.point), gaps, ...Object.fromEntries((["around", "ai", "compare"] as const).filter((k) => r[k] && Array.isArray(x[k])).map((k) => [k, (r[k] as unknown[]).filter((_, i) => x[k]!.includes(i))])), ...(r.ok && { ok: new Date().toISOString() }) };
  const { error } = await db.from("leads").update({ research }).eq("id", id); if (error) return bad("That didn’t save. Please try again.");
  revalidatePath("/admin", "layout"); return { ok: true, message: r.source === "pdf" ? "Saved. The PDF itself hasn’t changed." : "Saved. The PDF uses these words." };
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
type Db = Awaited<ReturnType<typeof staff>>["db"];
/** Notes the email and moves the lead on at once: to Contacted, with the next email as its next step. Never does it twice. */
async function recordSent(db: Db, l: Lead, t: Template): Promise<string | null> {
  const body = `${t.name} sent`, { data: row, error } = await db.from("activities").insert({ lead_id: l.id, kind: "email", body }).select("id").single();
  if (error) return null;
  const { data: all } = await db.from("activities").select("id").eq("lead_id", l.id).eq("kind", "email").eq("body", body).order("created_at").order("id");
  if (all && all[0]?.id !== row.id) { await db.from("activities").delete().eq("id", row.id); return null; }
  return row.id;
}
async function moveOn(db: Db, l: Lead, t: Template) {
  const w = WAIT[t.key]; if (!["new", "contacted"].includes(l.stage)) return;
  await db.from("leads").update({ stage: "contacted", next_action: w?.[0] ?? "", next_action_on: w ? addDays(today(), w[1]) : null }).eq("id", l.id);
  if (l.stage === "new") await db.from("activities").insert({ lead_id: l.id, kind: "stage", body: "Moved to Contacted" });
}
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
    if (!(await recordSent(db, l, t))) continue;
    await moveOn(db, l, t); n++;
  }
  revalidatePath("/admin", "layout");
  return n ? { ok: true, message: ids.length === 1 ? "Marked as sent. This lead is now in Contacted." : `${n} marked as sent.` } : bad("Nothing to mark. These were already sent or are blocked.");
}
/** For when Gmail was opened but the email was never sent. */
export async function unmarkSent(id: string, template: string): Promise<Result> {
  const { db } = await staff(), s = await loadSettings(), t = s.templates.find((x) => x.key === template); if (!t) return bad("Unknown email.");
  const { data: mails, error } = await db.from("activities").select("id,body").eq("lead_id", id).in("kind", ["email", "call"]); if (error) return bad("That didn’t save. Please try again.");
  const mine = mails.filter((x) => x.body === `${t.name} sent`); if (!mine.length) return bad("That email isn’t marked as sent.");
  const gone = await db.from("activities").delete().in("id", mine.map((x) => x.id)); if (gone.error) return bad("That didn’t save. Please try again.");
  const first = mails.length === mine.length;
  await db.from("leads").update({ ...(first ? { stage: "new" } : {}), next_action: first ? "First contact" : `Send ${t.name.toLowerCase()}`, next_action_on: today() }).eq("id", id).eq("stage", "contacted");
  await db.from("activities").insert({ lead_id: id, kind: "system", body: `${t.name} was not sent after all.` });
  revalidatePath("/admin", "layout"); return { ok: true, message: "Put back as not sent." };
}
const DAILY_EMAILS = 40, MAX_PDF = 3.5 * 1024 * 1024;
/** Sends one email to one business from the agency's own Google mailbox, then records it and moves the lead on. */
export async function sendEmail(id: string, template: string, form?: FormData): Promise<Result> {
  const { db, me } = await staff(), s = await loadSettings(), t = s.templates.find((x) => x.key === template); if (!t) return bad("Unknown email.");
  const { data: l } = await db.from("leads").select("*").eq("id", id).maybeSingle(); if (!l) return bad("Lead not found.");
  const { data: niche } = l.niche_id ? await db.from("niches").select("*").eq("id", l.niche_id).maybeSingle() : { data: null };
  const m = buildMessage(t, l as Lead, niche as Niche | null, s, today()); if (m.blocks.length) return bad(m.blocks.join(" "));
  let pdf: { name: string; data: Buffer } | undefined;
  if (needsPdf(t, l as Lead)) {
    const own = form?.get("pdf"), name = `${l.business.normalize("NFKD").replace(/[^\w &'-]/g, "").trim().slice(0, 80) || "Your"} online check.pdf`;
    if (own instanceof File && own.size) {
      if (own.size > MAX_PDF) return bad("This PDF is too big. Keep it under 3.5 MB.");
      if (/team.?only/i.test(own.name)) return bad("That’s the team’s own list. Choose the PDF made for the owner.");
      const data = Buffer.from(await own.arrayBuffer()); if (data.subarray(0, 5).toString() !== "%PDF-") return bad("That file isn’t a PDF.");
      pdf = { name, data };
    } else {
      const at = pdfFor(l.research ?? {}, (await getFiles(id, ["check"])).at(-1), today()); if (at.bad) return bad(`This email goes with a PDF. ${at.bad} Or choose a PDF of your own.`);
      const saved = at.id ? (await loadFiles(id, ["check"])).find((x) => x.id === at.id) : undefined; if (at.id && !saved) return bad("The PDF has just changed. Refresh the page and try again.");
      pdf = { name, data: saved ? Buffer.from(saved.data, "base64") : await checkPdf(checkInfo(l as Lead, niche as Niche | null, s, today())) };
    }
  }
  const { count, error } = await db.from("activities").select("id", { count: "exact", head: true }).eq("kind", "system").like("body", "Emailed %").gte("created_at", new Date(Date.now() - 864e5).toISOString());
  if (error) return bad("That didn’t send. Please try again.");
  if ((count ?? 0) >= DAILY_EMAILS) return bad(`That’s ${DAILY_EMAILS} emails in a day, which is the limit that keeps the mailbox out of spam. Carry on tomorrow.`);
  const row = await recordSent(db, l as Lead, t); if (!row) return bad("This email was already sent.");
  const r = await sendOutreach(s, l.email, m.subject, m.body, pdf);
  if (!r.ok) { if (!r.maybe) await db.from("activities").delete().eq("id", row); revalidatePath("/admin", "layout"); return bad(r.message); }
  await db.from("activities").insert({ lead_id: id, kind: "system", body: `Emailed ${l.email} from ${s.email}${me.name ? ` by ${me.name}` : ""}: ${m.subject}${pdf ? ", with the PDF" : ""}` });
  await moveOn(db, l as Lead, t); revalidatePath("/admin", "layout");
  return { ok: true, message: `Sent to ${l.email}. This lead is now in Contacted.` };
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

/** Moves the chosen leads to another niche. */
export async function moveLeads(what: { ids: string[] } | { filter: LeadFilter }, niche_id: string): Promise<Result> {
  const { db } = await staff(), { data: niche } = await db.from("niches").select("id,name").eq("id", niche_id).maybeSingle(); if (!niche) return bad("Choose the niche.");
  const ids = await chosen(db, what); if (!ids?.length) return bad(ids ? "Choose at least one lead." : "Nothing was moved. Please try again.");
  let n = 0;
  for (let i = 0; i < ids.length; i += 100) { const { data, error } = await db.from("leads").update({ niche_id: niche.id }).in("id", ids.slice(i, i + 100)).neq("stage", "won").select("id"); if (error) return bad(`${n} moved, then it stopped. Please try again.`); n += data.length; }
  revalidatePath("/admin", "layout"); return { ok: true, message: `${n} moved to ${niche.name}.` };
}
/** The leads ticked on the page, or every lead that matches the filter. */
async function chosen(db: Db, what: { ids: string[] } | { filter: LeadFilter }): Promise<string[] | null> {
  if ("ids" in what) return (Array.isArray(what.ids) ? what.ids : []).filter((x) => /^[0-9a-f-]{36}$/i.test(x)).slice(0, 500);
  const ids: string[] = [];
  for (let from = 0; ; from += 1000) { const { data, error } = await leadFilter(db.from("leads").select("id"), what.filter).order("id").range(from, from + 999); if (error) return null; ids.push(...data.map((x: { id: string }) => x.id)); if (data.length < 1000) return ids; }
}
/** Deletes many leads at once: the ones ticked, or every one that matches what is on screen. Keeps clients, and keeps
 *  do-not-contact leads, because deleting those would let the next upload bring them back. */
export async function deleteLeads(what: { ids: string[] } | { filter: LeadFilter }): Promise<Result> {
  const { db, owner } = await staff(); if (!owner) return bad("Only the owner can delete leads.");
  const ids = await chosen(db, what); if (!ids) return bad("Nothing was deleted. Please try again.");
  if (!ids.length) return bad("Choose at least one lead.");
  let n = 0;
  for (let i = 0; i < ids.length; i += 100) {
    const part = ids.slice(i, i + 100), { data: clients } = await db.from("clients").select("lead_id").in("lead_id", part), keep = new Set(clients?.map((x) => x.lead_id));
    const { data, error } = await db.from("leads").delete().in("id", part.filter((x) => !keep.has(x))).eq("do_not_contact", false).select("id");
    if (error) { revalidatePath("/admin", "layout"); return bad(`${n} deleted, then it stopped. Please try again.`); }
    n += data.length;
  }
  revalidatePath("/admin", "layout"); const kept = ids.length - n;
  return { ok: true, message: `${n} deleted.${kept ? ` ${kept} kept, because they are clients or marked do not contact.` : ""}` };
}
