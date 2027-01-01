import { readAudit } from "@/lib/audit";
import { loadSettings, staff } from "@/lib/auth";
import type { Part } from "@/lib/claude";
import { getLead, getPlays, must } from "@/lib/data";
import { loadFiles } from "@/lib/files";
import { today } from "@/lib/format";
import { claudeJob, sameSite } from "@/lib/job";
import { slot } from "@/lib/script";
import type { Lead, Written } from "@/lib/types";
import { readCheckFiles, writeEmails, writeFirst, writeSecond } from "@/lib/write";
export const maxDuration = 300;
const LIMIT = 60, no = (message: string) => Response.json({ message }, { status: 400 });
/** The four Claude buttons on a lead. Each one runs only when a person presses it. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string; what: string }> }) {
  if (!sameSite(req)) return Response.json({ message: "Not allowed." }, { status: 403 });
  const { id, what } = await params, { db } = await staff(), { lead, niche } = await getLead(id), s = await loadSettings(), now = today();
  if (lead.do_not_contact) return no("This business is marked do not contact.");
  const save = async (patch: Record<string, unknown>) => { const { error } = await db.from("leads").update(patch).eq("id", id); if (error) throw error; };
  // Another button may have saved something while Claude was working, so the newest copy is read before adding to it.
  const latest = async () => must(await db.from("leads").select("written,audit,facts,research,discovery").eq("id", id).single()) as Pick<Lead, "written" | "audit" | "facts" | "research" | "discovery">;
  const part = (f: { name: string; type: string; data: string }): Part => ({ type: "file", name: f.name, mime: f.type, data: f.data });
  const notes = async () => must(await db.from("activities").select("kind,body").eq("lead_id", id).in("kind", ["note", "call"]).order("created_at", { ascending: false }).limit(10)).map((x) => `- ${x.kind === "call" ? "Call: " : ""}${String(x.body).slice(0, 600)}`);

  if (what === "read") {
    const files = await loadFiles(id, ["check", "team"]); if (!files.some((f) => f.kind === "check")) return no("Upload the online check PDF first.");
    return claudeJob(req, id, "Reading the gap check", LIMIT, async () => {
      const r = await readCheckFiles(lead, lead.facts.service || niche?.content.service || "", files.map((f) => ({ ...part(f), name: f.kind === "team" ? `TEAM ONLY, ${f.name}` : f.name } as Part)), now), was = await latest(), facts = { ...was.facts, ...r.facts }, research = { ...r.research, cost: r.cost };
      await save({ research, facts }); return { done: `finished with ${r.research.gaps?.length ?? 0} gaps.`, cost: r.cost, send: { research, facts } };
    });
  }
  const ok = lead.research?.ok;
  if (what === "emails") {
    if (!ok) return no("Check the facts on the Gap check tab first, and press Save, these are right.");
    return claudeJob(req, id, "Writing the emails", LIMIT, async () => {
      const r = await writeEmails(lead, niche, s, now), was = await latest(), sent = new Set(must(await db.from("activities").select("body").eq("lead_id", id).eq("kind", "email")).map((x) => x.body as string)), name = (k: string) => `${s.templates.find((t) => t.key === k)?.name} sent`;
      // An email that already went out keeps the words that were sent.
      const emails = r.emails.map((e) => (sent.has(name(e.key)) ? was.written?.emails?.find((x) => x.key === e.key) : e)).filter((e) => !!e), written: Written = { ...was.written, emails, emailsAt: now, emailsCost: r.cost };
      await save({ written }); return { done: "finished.", cost: r.cost, send: { written } };
    });
  }
  const items = await getPlays(lead.niche_id);
  if (what === "first") {
    if (!ok) return no("Check the facts on the Gap check tab first, and press Save, these are right.");
    return claudeJob(req, id, "Writing the first call", LIMIT, async () => {
      const call = await writeFirst(lead, niche, s, items, await notes(), now), was = await latest();
      const answeredExtra = (was.written?.first?.extra ?? []).filter((x) => was.discovery?.[slot({ id: x.id, field: "" })]?.trim()); // a question they already answered stays with its answer
      const first = { ...call, extra: [...answeredExtra, ...call.extra] }; await save({ written: { ...was.written, first } }); return { done: "finished.", cost: call.cost, send: { ok: true } };
    });
  }
  if (what === "second") {
    const files = await loadFiles(id, ["scan"]), audit = readAudit(lead.audit); if (!files.length && !(audit.map_points && audit.map_top)) return no("Add the Local Falcon report first, or type the map numbers.");
    const first = (lead.written?.first?.extra ?? []).map((x) => ({ id: x.id, niche_id: null, stage: "first" as const, kind: "ask" as const, title: x.title, body: x.body, tip: "", field: "", key: "", position: 0, archived: false }));
    return claudeJob(req, id, "Writing the second call", LIMIT, async () => {
      const r = await writeSecond(lead, niche, s, [...items, ...first], await notes(), audit, files.map(part), now), was = await latest(), kept = (was.written?.second?.extra ?? []).filter((x) => was.discovery?.[slot({ id: x.id, field: "" })]?.trim());
      const next = { ...(was.audit as object | null), ...readAudit({ ...(was.audit as object | null), ...r.audit }) }, second = { ...r.call, extra: [...kept, ...r.call.extra] };
      await save({ audit: next, written: { ...was.written, second } }); return { done: "finished.", cost: r.call.cost, send: { audit: readAudit(next) } };
    });
  }
  return Response.json({ message: "Not found" }, { status: 404 });
}
