"use server";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { loadSettings, staff } from "@/lib/auth";
import { getReport } from "@/lib/clients";
import { fullReport, reportMissing } from "@/lib/report";
import { daysBetween, isDate, RESERVED, slugify, today } from "@/lib/format";
import { MONTHLY } from "@/lib/playbook";
import { auditMissing, fullAudit } from "@/lib/audit";
import type { ReportData } from "@/lib/types";
import type { Result } from "./leads";
const bad = (message: string): Result => ({ ok: false, message });
const FAIL = "That didn’t save. Please try again.";
const str = (v: unknown, max = 3000) => String(v ?? "").trim().slice(0, max);

// Niches
const refreshSite = () => { revalidatePath("/", "layout"); };
export async function createNiche(_: Result | null, f: FormData): Promise<Result> {
  const { db } = await staff();
  const name = str(f.get("name"), 80), service = str(f.get("service"), 120), slug = slugify(name);
  if (name.length < 2 || slug.length < 2) return bad("Give the niche a name, such as “Water well drillers”.");
  if (!service) return bad("Add the service people search for, such as “water well drilling”.");
  if (RESERVED.includes(slug)) return bad("That name is used by another page. Choose a different one.");
  const { data, error } = await db.from("niches").insert({ name, slug, published: f.get("published") === "on", content: { service } }).select("id").single();
  if (error) return bad(error.code === "23505" ? "You already have a niche with that name." : FAIL);
  refreshSite();
  redirect(`/admin/niches/${data.id}`);
}
const NICHE_KEYS = ["service", "headline", "intro", "job_value", "job_source", "services", "questions", "look_for"];
export async function saveNiche(id: string, _: Result | null, f: FormData): Promise<Result> {
  const { db } = await staff();
  const name = str(f.get("name"), 80), slug = str(f.get("slug"), 60);
  if (name.length < 2) return bad("The niche needs a name.");
  if (slug !== slugify(slug) || slug.length < 2) return bad("Use only small letters, numbers and dashes in the web address.");
  if (RESERVED.includes(slug)) return bad("That web address is used by another page.");
  if (!str(f.get("service"))) return bad("Add the service people search for.");
  const content = Object.fromEntries(NICHE_KEYS.map((k) => [k, str(f.get(k))]));
  const { data, error } = await db.from("niches").update({ name, slug, content }).eq("id", id).select("id");
  if (error || !data?.length) return bad(error?.code === "23505" ? "Another niche already uses that web address." : FAIL);
  refreshSite();
  return { ok: true, message: "Saved. The page on your website is updated." };
}
export async function setNiche(id: string, patch: { published?: boolean; archived?: boolean }): Promise<Result> {
  const { db } = await staff();
  const row = patch.archived ? { archived: true, published: false } : "archived" in patch ? { archived: false } : { published: !!patch.published };
  const { error } = await db.from("niches").update(row).eq("id", id);
  if (error) return bad(FAIL);
  refreshSite();
  return { ok: true };
}

// Clients
export async function saveClient(id: string, patch: { started_on?: string; status?: string; review_link?: string }): Promise<Result> {
  const { db } = await staff();
  const row: Record<string, unknown> = {};
  if ("started_on" in patch) row.started_on = isDate(patch.started_on) ? patch.started_on : null;
  if (patch.status && ["active", "paused", "ended"].includes(patch.status)) row.status = patch.status;
  if ("review_link" in patch) row.review_link = str(patch.review_link, 500);
  const { data, error } = await db.from("clients").update(row).eq("id", id).select("id");
  if (error || !data?.length) return bad(FAIL);
  revalidatePath("/admin", "layout");
  return { ok: true };
}
export async function saveTask(id: string, patch: { done?: boolean; sent?: boolean; note?: string }): Promise<Result> {
  const { db } = await staff();
  const row: Record<string, unknown> = {};
  if ("done" in patch) row.done_on = patch.done ? today() : null;
  if ("sent" in patch) row.sent_on = patch.sent ? today() : null;
  if ("note" in patch) row.note = str(patch.note);
  const { data, error } = await db.from("tasks").update(row).eq("id", id).select("id");
  if (error || !data?.length) return bad(FAIL);
  revalidatePath("/admin", "layout");
  return { ok: true };
}
export async function addTask(client: string, month: number, title: string): Promise<Result> {
  const { db } = await staff();
  if (!str(title)) return bad("Write the task first.");
  const { error } = await db.from("tasks").insert({ client_id: client, month, position: 100, day: 30, title: str(title, 200) });
  if (error) return bad(FAIL);
  revalidatePath("/admin", "layout");
  return { ok: true };
}
export async function deleteTask(id: string): Promise<Result> {
  const { db } = await staff();
  const { data, error } = await db.from("tasks").delete().eq("id", id).eq("key", "").select("id");
  if (error || !data?.length) return bad("Only tasks you added yourself can be removed.");
  revalidatePath("/admin", "layout");
  return { ok: true };
}
export async function startMonth(client: string, month: number): Promise<Result> {
  const { db } = await staff();
  const { data: last } = await db.from("tasks").select("month").eq("client_id", client).order("month", { ascending: false }).limit(1).maybeSingle();
  if (month !== (last?.month ?? 0) + 1) return bad("That month has already been started.");
  const { error } = await db.from("tasks").insert(MONTHLY.map((t, i) => ({ client_id: client, month, position: i + 1, needs_approval: false, ...t })));
  if (error) return bad("That month has already been started.");
  revalidatePath("/admin", "layout");
  return { ok: true };
}

// Reports
export async function createReport(client: string): Promise<Result> {
  const { db } = await staff();
  const { count } = await db.from("reports").select("id", { count: "exact", head: true }).eq("client_id", client);
  const { data, error } = await db.from("reports").insert({ client_id: client, title: count ? `Month ${count + 1} report` : "Day 30 report", data: { checkedOn: today() } }).select("id").single();
  if (error) return bad(FAIL);
  redirect(`/admin/clients/${client}/reports/${data.id}`);
}
export async function saveReport(id: string, title: string, d: Partial<ReportData>): Promise<Result> {
  const { db } = await staff();
  const t = (k: keyof ReportData) => String(d[k] ?? "").slice(0, 3000);
  const data = {
    ranks: (d.ranks ?? []).slice(0, 81).map((r) => (typeof r === "number" && Number.isInteger(r) && r >= 0 && r <= 100 ? r : null)),
    checkedOn: isDate(d.checkedOn) ? d.checkedOn : "", newReviews: t("newReviews"), calls: t("calls"), directions: t("directions"), aiNamed: t("aiNamed"), aiAsked: t("aiAsked"), customers: t("customers"), work: t("work"), next: t("next"),
  };
  const { data: ok, error } = await db.from("reports").update({ title: str(title, 120) || "Report", data }).eq("id", id).select("id");
  if (error || !ok?.length) return bad(FAIL);
  revalidatePath("/admin", "layout");
  return { ok: true };
}
export async function deleteReport(id: string, client: string): Promise<Result> {
  const { db } = await staff();
  const { error } = await db.from("reports").delete().eq("id", id);
  if (error) return bad(FAIL);
  redirect(`/admin/clients/${client}`);
}

// Private links
export async function createShare(kind: "audit" | "proposal" | "report", target: string, days: number): Promise<Result> {
  const { db } = await staff();
  if (![3, 7, 14, 30].includes(days)) return bad("Choose how long the link should work.");
  if (kind === "audit") {
    const { data } = await db.from("leads").select("audit").eq("id", target).single();
    const missing = auditMissing(fullAudit(data?.audit));
    if (missing.length) return bad("Finish the audit first. Still needed: " + missing.join(", ") + ".");
  }
  if (kind === "proposal") {
    const s = await loadSettings(), { data } = await db.from("leads").select("proposal").eq("id", target).single();
    if (!data || (await db.from("leads").update({ proposal: { ...data.proposal, price: s.price, deposit: s.deposit } }).eq("id", target)).error) return bad(FAIL);
  }
  if (kind === "report") {
    const { report, before } = await getReport(target), missing = reportMissing(fullReport(report, before));
    if (missing) return bad(`Finish the report first. Still needed: ${missing}.`);
  }
  const { error } = await db.from("shares").insert({
    token: randomBytes(32).toString("base64url"), kind, [kind === "report" ? "report_id" : "lead_id"]: target, expires_at: new Date(Date.now() + days * 864e5).toISOString(),
  });
  if (error) return bad(FAIL);
  revalidatePath("/admin", "layout");
  return { ok: true };
}
export async function cancelShare(id: string): Promise<Result> {
  const { db } = await staff();
  const { data, error } = await db.from("shares").update({ cancelled_at: new Date().toISOString() }).eq("id", id).select("id");
  if (error || !data?.length) return bad(FAIL);
  revalidatePath("/admin", "layout");
  return { ok: true };
}

// Payments. The database also refuses anyone who isn't the owner.
export async function markPaid(id: string, paid_on: string | null, note = ""): Promise<Result> {
  const { db, owner } = await staff();
  if (!owner) return bad("Only the owner can record payments.");
  if (paid_on !== null && (!isDate(paid_on) || daysBetween(today(), paid_on) > 0)) return bad("Choose today or an earlier date.");
  const { data, error } = await db.from("payments").update({ paid_on, note: str(note, 300) }).eq("id", id).select("id");
  if (error || !data?.length) return bad(FAIL);
  revalidatePath("/admin", "layout");
  return { ok: true };
}
export async function addPayment(client: string, month: number, amount: number, due: string): Promise<Result> {
  const { db, owner } = await staff();
  if (!owner) return bad("Only the owner can record payments.");
  if (!isDate(due) || !(amount > 0) || !(month > 1)) return bad("Check the amount and the date.");
  const { error } = await db.from("payments").insert({ client_id: client, label: `Month ${month}`, period: String(month), amount, due_on: due });
  if (error) return bad(error.code === "23505" ? "That month has already been added." : FAIL);
  revalidatePath("/admin", "layout");
  return { ok: true };
}
