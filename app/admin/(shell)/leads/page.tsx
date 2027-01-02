import Link from "next/link";
import { staff } from "@/lib/auth";
import { Strip } from "@/components/Phone";
import { LeadList } from "@/components/LeadList";
import { cleanText, leadFilter } from "@/lib/leadfilter";
import { leadScore } from "@/lib/score";
import { getNiches, must } from "@/lib/data";
import { niceDate, today } from "@/lib/format";
import { STAGES, stageName, type Lead } from "@/lib/types";
const PER = 50;
export default async function Leads({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams, { db, owner } = await staff(), niches = await getNiches(), page = Math.max(1, Number(q.page) || 1), now = today();
  const text = cleanText(q.q), niche = niches.find((n) => n.id === q.niche), stage = STAGES.find(([k]) => k === q.stage)?.[0];
  const counts = Object.fromEntries(await Promise.all(STAGES.map(async ([k]) => { let c = db.from("leads").select("id", { count: "exact", head: true }).eq("stage", k); if (niche) c = c.eq("niche_id", niche.id); const r = await c; if (r.error) throw new Error(r.error.message); return [k, r.count ?? 0]; })));
  const sort = q.sort === "due" ? "due" : "score", filter = { niche: niche?.id, stage, text };
  let list = leadFilter(db.from("leads").select("id,business,city,contact,email,phone,website,stage,next_action,next_action_on,do_not_contact,niche_id,source,info,score", { count: "exact" }), filter);
  list = sort === "score" ? list.order("score", { ascending: false }) : list.order("next_action_on", { ascending: true, nullsFirst: false });
  const r = await list.order("created_at", { ascending: false }).order("id").range((page - 1) * PER, page * PER - 1);
  const leads = (r.error?.message.includes("range") ? [] : must(r)) as Lead[], total = r.count ?? 0;
  const href = (o: Record<string, string | undefined>) => "/admin/leads?" + new URLSearchParams(Object.entries({ niche: niche?.id, stage, q: text, sort: q.sort === "due" ? "due" : undefined, ...o }).filter(([, v]) => v) as [string, string][]);
  return <>
    <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl">Leads</h1><Link href={`/admin/leads/new${niche ? `?niche=${niche.id}` : ""}`} className="btn">Add leads</Link></div>
    <form className="mt-4 grid grid-cols-[1fr_auto] gap-2 sm:grid-cols-[1fr_15rem_auto]"><input className="field max-sm:col-span-2" type="search" name="q" defaultValue={text} placeholder="Search name, city or email" aria-label="Search leads" /><select name="niche" className="field" defaultValue={niche?.id ?? ""} aria-label="Niche"><option value="">All niches</option>{niches.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}</select>{stage && <input type="hidden" name="stage" value={stage} />}<button className="btn btn-quiet">Show</button></form>
    <Strip aria-label="Stage" className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-2 lg:mx-0 lg:flex-wrap lg:px-0">{[["", "All open"] as const, ...STAGES].map(([k, t]) => { const on = (stage ?? "") === k; return <Link key={k} href={href({ stage: k || undefined, page: undefined })} aria-current={on ? "true" : undefined} className={`flex min-h-11 shrink-0 items-center gap-2 rounded-lg border px-3 text-sm font-semibold ${on ? "border-sign bg-sign text-white" : "border-line bg-white"}`}>{t}<span className={on ? "text-white/85" : "text-soft"}>{k ? counts[k] : STAGES.filter(([x]) => x !== "won" && x !== "lost").reduce((a, [x]) => a + counts[x], 0)}</span></Link>; })}</Strip>
    {leads.length > 0 && <p className="mt-3 flex flex-wrap items-center gap-x-4 text-sm"><span className="text-soft">Show first:</span>{([["score", "Best score"], ["due", "Next to do"]] as const).map(([k, t]) => <Link key={k} className={`inline-flex min-h-11 items-center ${sort === k ? "font-bold" : "link"}`} aria-current={sort === k ? "true" : undefined} href={href({ sort: k === "due" ? k : undefined, page: undefined })}>{t}</Link>)}</p>}
    {leads.length ? <LeadList niches={niches.filter((n) => !n.archived).map(({ id, name }) => ({ id, name }))} key={JSON.stringify([filter, page, sort])} owner={owner} total={total} filter={filter} leads={leads.map((l) => ({ id: l.id, business: l.business, stage: stageName(l.stage), where: [l.city, niches.find((n) => n.id === l.niche_id)?.name ?? "No niche"].filter(Boolean).join(", "), next: l.next_action, due: l.next_action_on ? niceDate(l.next_action_on) : "", late: !!l.next_action_on && l.next_action_on < now, dnc: l.do_not_contact, phone: l.phone.replace(/[^+\d]/g, ""), web: l.source === "website", ...leadScore(l) }))} />
      : <div className="card mt-3 py-8 text-center"><p>{text ? `No leads match “${text}”.` : "No leads here yet."}</p>{!text && <Link href="/admin/leads/new" className="btn mt-3">Add leads</Link>}</div>}
    {total > PER && <div className="mt-4 flex items-center justify-between"><span className="hint">{(page - 1) * PER + 1} to {Math.min(page * PER, total)} of {total}</span><span className="flex gap-2">{page > 1 && <Link className="btn btn-quiet" href={href({ page: String(page - 1) })}>Back</Link>}{page * PER < total && <Link className="btn btn-quiet" href={href({ page: String(page + 1) })}>Next</Link>}</span></div>}
  </>;
}
