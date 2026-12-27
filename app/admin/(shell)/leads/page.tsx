import Link from "next/link";
import { staff } from "@/lib/auth";
import { getNiches, must } from "@/lib/data";
import { niceDate, today } from "@/lib/format";
import { STAGES, stageName, type Lead } from "@/lib/types";
const PER = 50;
export default async function Leads({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams, { db } = await staff(), niches = await getNiches(), page = Math.max(1, Number(q.page) || 1), now = today();
  const text = (q.q ?? "").replace(/[^\p{L}\p{N}\s@.'&-]/gu, "").trim().slice(0, 60), niche = niches.find((n) => n.id === q.niche), stage = STAGES.find(([k]) => k === q.stage)?.[0];
  const counts = Object.fromEntries(await Promise.all(STAGES.map(async ([k]) => { let c = db.from("leads").select("id", { count: "exact", head: true }).eq("stage", k); if (niche) c = c.eq("niche_id", niche.id); const r = await c; if (r.error) throw new Error(r.error.message); return [k, r.count ?? 0]; })));
  let list = db.from("leads").select("id,business,city,contact,phone,stage,next_action,next_action_on,do_not_contact,niche_id,source", { count: "exact" });
  if (niche) list = list.eq("niche_id", niche.id);
  if (stage) list = list.eq("stage", stage); else if (!text) list = list.not("stage", "in", "(won,lost)");
  if (text) { const p = `"%${text}%"`; list = list.or(`business.ilike.${p},city.ilike.${p},contact.ilike.${p},email.ilike.${p}`); }
  const r = await list.order("next_action_on", { ascending: true, nullsFirst: false }).order("created_at", { ascending: false }).order("id").range((page - 1) * PER, page * PER - 1);
  const leads = (r.error?.message.includes("range") ? [] : must(r)) as Lead[], total = r.count ?? 0;
  const href = (o: Record<string, string | undefined>) => "/admin/leads?" + new URLSearchParams(Object.entries({ niche: niche?.id, stage, q: text, ...o }).filter(([, v]) => v) as [string, string][]);
  return <>
    <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl">Leads</h1><Link href={`/admin/leads/new${niche ? `?niche=${niche.id}` : ""}`} className="btn">Add leads</Link></div>
    <form className="mt-4 grid gap-2 sm:grid-cols-[1fr_15rem_auto]"><input className="field" type="search" name="q" defaultValue={text} placeholder="Search name, city or email" aria-label="Search leads" /><select name="niche" className="field" defaultValue={niche?.id ?? ""} aria-label="Niche"><option value="">All niches</option>{niches.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}</select>{stage && <input type="hidden" name="stage" value={stage} />}<button className="btn btn-quiet">Show</button></form>
    <nav aria-label="Stage" className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-2 lg:mx-0 lg:flex-wrap lg:px-0">{[["", "All open"] as const, ...STAGES].map(([k, t]) => { const on = (stage ?? "") === k; return <Link key={k} href={href({ stage: k || undefined, page: undefined })} aria-current={on ? "true" : undefined} className={`flex min-h-11 shrink-0 items-center gap-2 rounded-lg border px-3 text-sm font-semibold ${on ? "border-sign bg-sign text-white" : "border-line bg-white"}`}>{t}<span className={on ? "text-white/85" : "text-soft"}>{k ? counts[k] : STAGES.filter(([x]) => x !== "won" && x !== "lost").reduce((a, [x]) => a + counts[x], 0)}</span></Link>; })}</nav>
    {leads.length ? <ul className="card mt-3 divide-y divide-line p-0">{leads.map((l) => <li key={l.id}><Link href={`/admin/leads/${l.id}`} className="grid gap-1 p-3 hover:bg-paper sm:grid-cols-[1.4fr_1fr_auto] sm:items-center sm:gap-4">
      <span className="min-w-0"><strong className="block truncate">{l.business}</strong><span className="block truncate text-sm text-soft">{[l.city, niches.find((n) => n.id === l.niche_id)?.name ?? "No niche"].filter(Boolean).join(", ")}</span></span>
      <span className="text-sm">{l.next_action}{l.next_action_on && <span className={l.next_action_on < now ? "oops" : "text-soft"}> {niceDate(l.next_action_on)}</span>}</span>
      <span className="flex flex-wrap gap-1.5">{l.do_not_contact && <span className="tag tag-bad">Do not contact</span>}{l.source === "website" && <span className="tag tag-warn">From website</span>}<span className="tag">{stageName(l.stage)}</span></span></Link></li>)}</ul>
      : <div className="card mt-3 py-8 text-center"><p>{text ? `No leads match “${text}”.` : "No leads here yet."}</p>{!text && <Link href="/admin/leads/new" className="btn mt-3">Add leads</Link>}</div>}
    {total > PER && <div className="mt-4 flex items-center justify-between"><span className="hint">{(page - 1) * PER + 1} to {Math.min(page * PER, total)} of {total}</span><span className="flex gap-2">{page > 1 && <Link className="btn btn-quiet" href={href({ page: String(page - 1) })}>Back</Link>}{page * PER < total && <Link className="btn btn-quiet" href={href({ page: String(page + 1) })}>Next</Link>}</span></div>}
  </>;
}
