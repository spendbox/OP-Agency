import { LeadDetails, NextAction, Notes } from "@/components/LeadForms";
import { Progress } from "@/components/Progress";
import { Score } from "@/components/Score";
import { staff } from "@/lib/auth";
import { getLead, getNiches, must } from "@/lib/data";
import type { Activity } from "@/lib/types";
export default async function Overview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, { lead } = await getLead(id), { db, owner } = await staff();
  const log = must(await db.from("activities").select("*").eq("lead_id", id).order("created_at", { ascending: false }).limit(100)) as Activity[];
  const time = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });
  const row = (a: Activity) => <li key={a.id} className="py-3"><p className="break-words whitespace-pre-line">{a.kind === "call" && <strong>Call: </strong>}{a.body}</p><time className="hint">{time.format(new Date(a.created_at))}</time></li>;
  return <div className="grid gap-5 lg:grid-cols-2"><Progress lead={lead} emailed={log.filter((a) => a.kind === "email").length} /><div className="max-lg:contents lg:space-y-5"><div className="max-lg:order-3"><Score lead={lead} /></div><div className="max-lg:order-1"><NextAction key={lead.stage} lead={lead} /></div><div className="max-lg:order-4"><LeadDetails lead={lead} owner={owner} niches={(await getNiches()).map(({ id, name }) => ({ id, name }))} /></div></div>
    <section className="card h-fit max-lg:order-2"><h2 className="mb-3 text-xl">Notes and history</h2><Notes id={id} business={lead.business} />{log.length ? <><ol className="mt-4 divide-y divide-line">{log.slice(0, 6).map(row)}</ol>{log.length > 6 && <details className="border-t border-line"><summary className="link flex min-h-11 items-center">Show {log.length - 6} older</summary><ol className="divide-y divide-line">{log.slice(6).map(row)}</ol></details>}</> : <p className="hint mt-4">Nothing yet. Your notes, calls and emails will show here.</p>}</section></div>;
}
