"use client";
import { useState } from "react";
import { saveLead, setStage } from "@/app/actions/leads";
import { CALL, OBJECTIONS } from "@/lib/playbook";
import { breakEven, money } from "@/lib/format";
import type { Discovery, Lead, Settings } from "@/lib/types";
import { In, Msg, Tick, useAct, useAutosave } from "./ui";
import { useRouter } from "next/navigation";
export function scriptValues(lead: Lead, d: Discovery, s: Settings, service = ""): Record<string, string> {
  const cover = breakEven(d.profit, s.price), p = Number(String(d.profit ?? "").replace(/[$,\s]/g, ""));
  return { first_name: lead.contact.split(/\s+/)[0], want: d.service || service || "that service", profit: p > 0 ? money(p) : "", capacity: d.capacity ?? "", price: money(s.price), cover: cover ? String(cover) : "", area: lead.facts.area || lead.city, competitors: d.rivals ?? "", competitor1: lead.audit?.biz?.[1]?.name || lead.facts.competitor1 || "", deposit: money(s.deposit), balance: money(s.price - s.deposit) };
}
export const fillScript = (t: string, v: Record<string, string>) => t.replace(/\{\{(\w+)\}\}/g, (_, k) => v[k] || "[…]");
export function SplitToggle({ lead }: { lead: Lead }) {
  return <Tick on={lead.split_offered} save={(on) => saveLead(lead.id, { split_offered: on })}>Paying it all at once is the problem, so offer the split first month</Tick>;
}
export function Objections({ lead, v }: { lead: Lead; v: Record<string, string> }) {
  const [o, setO] = useState<number | null>(null), x = o === null ? null : OBJECTIONS[o];
  return <section className="card"><h2 className="text-xl">If they say…</h2><div className="mt-3 flex flex-wrap gap-2">{OBJECTIONS.map((b, i) => <button key={b.q} aria-expanded={o === i} onClick={() => setO(o === i ? null : i)} className={`min-h-11 rounded-lg border px-3 text-left text-sm font-semibold ${o === i ? "border-sign bg-sign text-white" : "border-line bg-paper"}`}>{b.q}</button>)}</div>
    {x && <div className="mt-4 space-y-3" aria-live="polite"><p className="say">{fillScript(x.a, v)}</p>{x.split && <SplitToggle lead={lead} />}{x.split && lead.split_offered && <p className="say">{fillScript(x.split, v)}</p>}</div>}</section>;
}
export function Call({ lead, s, service }: { lead: Lead; s: Settings; service: string }) {
  const [d, setD] = useState<Discovery>(lead.discovery ?? {}), { note, flush } = useAutosave(d, (x) => saveLead(lead.id, { discovery: x })), [at, setAt] = useState(0), [when, setWhen] = useState(lead.video_call_at), r = useRouter(), act = useAct();
  const step = CALL[at], v = scriptValues(lead, d, s, service), cover = breakEven(d.profit, s.price), cap = Number(d.capacity), tooMany = cover !== null && cap > 0 && cover > cap;
  if (lead.do_not_contact) return <p className="card oops">This business is marked do not contact.</p>;
  const finish = (stage: string) => act.run(async () => { await flush(); if (stage !== "lost") { const x = await saveLead(lead.id, { video_call_at: when }); if (!x.ok) return x; } return setStage(lead.id, stage); }, (x) => { if (x.ok) r.push(stage === "lost" ? "/admin/leads" : `/admin/leads/${lead.id}/audit`); });
  return <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]"><div className="space-y-5">
    <section className="card p-5"><div className="flex items-center justify-between gap-2"><span className="font-bold text-sign">{step.title}</span>{note}</div>
      <p className="mt-3 text-[1.3rem] leading-snug whitespace-pre-line">{fillScript(step.say, v)}</p>
      {step.field && <div className="mt-5"><label className="label" htmlFor="ans">Their answer</label>{step.numeric ? <input id="ans" key={step.key} autoFocus inputMode="decimal" className="field text-lg" value={d[step.field] ?? ""} placeholder={step.placeholder} onChange={(e) => setD({ ...d, [step.field!]: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") setAt(at + 1); }} /> : <textarea id="ans" key={step.key} autoFocus className="field text-lg" value={d[step.field] ?? ""} placeholder={step.placeholder} onChange={(e) => setD({ ...d, [step.field!]: e.target.value })} />}{step.key === "profit" && d.profit && !cover && <p className="oops mt-1 text-sm">Type one number, such as 1200.</p>}</div>}
      {step.key === "book" && <div className="mt-5 space-y-4"><In label="Video call day and time" value={when} set={setWhen} placeholder="Thursday 10am Eastern" /><div className="flex flex-wrap gap-2"><button className="btn" disabled={act.busy} onClick={() => finish("discovery_done")}>Done, go to the audit</button><button className="btn btn-bad" disabled={act.busy} onClick={() => { if (window.confirm("Move this lead to Lost?")) finish("lost"); }}>Not a fit</button></div><Msg res={act.res} /></div>}
      <div className="mt-6 flex justify-between gap-3"><button className="btn btn-quiet" disabled={!at} onClick={() => setAt(at - 1)}>Back</button>{at < CALL.length - 1 && <button className="btn btn-go min-w-32" onClick={() => setAt(at + 1)}>Next</button>}</div>
      <div className="mt-4 flex gap-1">{CALL.map((c, i) => <button key={c.key} aria-label={`Go to ${c.title}`} aria-current={i === at ? "step" : undefined} onClick={() => setAt(i)} className="flex h-8 flex-1 items-center"><span className={`h-2 w-full rounded-sm ${i === at ? "bg-caution-deep" : c.field ? (d[c.field] ? "bg-sign" : "bg-line") : i < at ? "bg-sign" : "bg-line"}`} /></button>)}</div></section>
    <Objections lead={lead} v={v} /></div>
    <aside className="space-y-5"><section className={`rounded-xl p-5 ${tooMany ? "bg-[#fbe3de]" : "bg-sign text-white"}`}><h2 className="text-lg">New customers to cover {money(s.price)}</h2><p className="font-sign mt-1 text-5xl font-extrabold">{cover ?? "?"}</p><p className="mt-1 text-sm">{cover ? tooMany ? `They can only handle ${cap} more a month, so this isn’t the right client.` : `a month, at ${v.profit} profit each.` : "Fills in when you type the profit per customer."}</p></section>
      <section className="card"><h2 className="text-xl">Answers so far</h2>{CALL.some((c) => c.field && d[c.field]) ? <dl className="mt-2 divide-y divide-line">{CALL.filter((c) => c.field && d[c.field]).map((c) => <div key={c.key} className="py-2"><dt className="hint">{{ service: "Wants more of", sources: "Finds customers by", volume: "New customers now", profit: "Profit per customer", capacity: "Could handle", distance: "Distance", rivals: "Competitors", marketing: "Marketing now", decider: "Also decides", price_reply: "On the price" }[c.field!]}</dt><dd className="font-semibold break-words">{d[c.field!]}</dd></div>)}</dl> : <p className="hint mt-1">Nothing yet.</p>}</section></aside></div>;
}
