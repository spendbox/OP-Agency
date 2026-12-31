import { DELIVERABLES, TERMS } from "@/lib/playbook";
import { niceDate, safeUrl } from "@/lib/format";
import { firstPayment } from "@/lib/agreement";
import { reportNumbers, type ProposalInfo, type ReportInfo } from "@/lib/pdf";
export function ProposalView({ x }: { x: ProposalInfo }) {
  const gaps = x.gaps.filter((g) => g.title);
  return <div className="space-y-7 [&_h2]:mb-2 [&_h2]:text-[1.4rem]"><div><p className="text-soft">Proposal for {x.business}</p><h1 className="mt-1 text-[1.9rem] sm:text-[2.500rem]">Local & AI Search Growth Program</h1>{x.p.goal && <p className="mt-3 whitespace-pre-line">{x.p.goal}</p>}</div>
    {gaps.length > 0 && <section><h2>What we found</h2><ul className="space-y-2">{gaps.map((g, i) => <li key={i}><strong>{g.title}.</strong> {g.evidence}</li>)}</ul></section>}{x.p.plan && <section><h2>Where we start</h2><p className="whitespace-pre-line">{x.p.plan}</p></section>}
    <section><h2>What we deliver in the first 30 days</h2><ol className="list-decimal space-y-1.5 pl-6 marker:font-bold marker:text-sign">{DELIVERABLES.map((d) => <li key={d}>{d}</li>)}</ol></section>
    <section><h2>Price</h2><dl className="divide-y divide-line border-y border-line">{firstPayment(x).map(([t, m]) => <div key={t} className="flex justify-between gap-4 py-2.5"><dt>{t}</dt><dd className="font-bold">{m}</dd></div>)}</dl><p className="hint mt-2">Any ad spend goes from you directly to Google.</p></section>
    <section><h2>Good to know</h2>{TERMS.map((t) => <p key={t} className="mb-2">{t}</p>)}<p>The 30 days start once the payment and the access to your Google profile have both arrived. A signed agreement comes before any work.</p></section></div>;
}
export function ReportView({ x }: { x: ReportInfo }) {
  const { d } = x, url = safeUrl(d.url);
  return <><p className="text-soft">{x.title}</p><h1 className="mt-1 text-[2.1rem] sm:text-[2.8rem]">{x.business}</h1>{d.checkedOn && <p className="mt-3">Checked on {niceDate(d.checkedOn)}, from the same places on the map as before.</p>}
    <h2 className="mt-8 text-[1.7rem]">This month’s numbers</h2><dl className="mt-3 divide-y divide-line border-y border-line">{reportNumbers(x).map(([t, v, h]) => <div key={t} className="grid grid-cols-2 gap-3 py-3 sm:grid-cols-3"><dt>{t}</dt><dd className="font-bold">{v}</dd><dd className="hint col-span-2 sm:col-span-1">{h}</dd></div>)}</dl>{url && <a className="btn mt-5" href={url} target="_blank" rel="noopener noreferrer">See the map</a>}
    {d.work && <><h2 className="mt-10 text-[1.700rem]">What we did</h2><p className="mt-2 whitespace-pre-line">{d.work}</p></>}{d.next && <><h2 className="mt-10 text-[1.700rem]">What comes next</h2><p className="mt-2 whitespace-pre-line">{d.next}</p></>}</>;
}
