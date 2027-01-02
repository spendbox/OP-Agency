"use client";
import { Fragment, useRef, useState, useId } from "react";
import { addQuestion, hidePlay, savePlay, saveIndustry, tickCheck } from "@/app/actions/playbook";
import { saveLead } from "@/app/actions/leads";
import { INDUSTRY_STATUS, INDUSTRY_TESTS, toHuman, WORDS } from "@/lib/script";
import { SPLIT } from "@/lib/playbook";
import type { Industry, Lead, Play, PlayKind, PlayStage } from "@/lib/types";
import { Fold } from "./Phone";
import { Act, Form, In, Msg, Tick, useAct, useAutosave } from "./ui";
export type N = { id: string; name: string };
/** Shows a script with the words filled in. Anything we don't know yet stands out. */
export function Filled({ text, v = {} }: { text: string; v?: Record<string, string> }) {
  return <>{text.split(/(\{\{\w+\}\})/).map((x, i) => { const k = x.match(/^\{\{(\w+)\}\}$/)?.[1]; return !k ? x : v[k] ? v[k] : <mark key={i} className="blank">{WORDS[k] ?? k}</mark>; })}</>;
}
const L: Record<PlayKind, [string, string, string, string]> = {
  check: ["What to do", "How to do it", "Private note", "Add a checklist step"], say: ["Short name", "What to say", "Note to yourself", "Add something to say"],
  ask: ["Short name", "What to ask", "What to listen for", "Add a question to ask"], answer: ["What they say or ask", "What you answer", "What to do next", "Add a question they ask"],
};
function PlayForm({ x, stage, kind, niche, niches, order, done }: { x?: Play; stage: PlayStage; kind: PlayKind; niche: string; niches: N[]; order: N[]; done: () => void }) {
  const [body, setBody] = useState(toHuman(x?.body ?? "")), box = useRef<HTMLTextAreaElement>(null), t = L[kind];
  const put = (w: string) => { const e = box.current, at = e?.selectionStart ?? body.length; setBody(body.slice(0, at) + `[${w}]` + body.slice(e?.selectionEnd ?? at)); setTimeout(() => { e?.focus(); e?.setSelectionRange(at + w.length + 2, at + w.length + 2); }); };
  return <Form action={async (p, f) => { const r = await savePlay(x?.id ?? null, { stage, kind }, p, f); if (r.ok) done(); return r; }} button="Save" className="space-y-3 rounded-lg bg-paper p-3">
    <label className="block"><span className="label">{t[0]}</span><input name="title" className="field" defaultValue={x?.title} maxLength={200} required /></label>
    <label className="block"><span className="label">{t[1]}</span><textarea ref={box} name="body" className="field" rows={5} value={body} onChange={(e) => setBody(e.target.value)} />{kind === "answer" && <span className="hint">Only write what is true. Leave it empty if there’s no agreed answer yet.</span>}</label>
    {kind !== "check" && <details><summary className="link flex min-h-11 items-center text-sm">Words that fill themselves in</summary><div className="mt-2 flex flex-wrap gap-1.5">{Object.values(WORDS).map((w) => <button type="button" key={w} className="min-h-11 rounded-md border border-line bg-white px-2 text-sm" onClick={() => put(w)}>{w}</button>)}</div></details>}
    {kind !== "check" && <label className="block"><span className="label">{t[2]}</span><textarea name="tip" className="field !min-h-16" rows={2} defaultValue={toHuman(x?.tip ?? "")} /></label>}
    <div className="grid gap-3 sm:grid-cols-2"><label className="block"><span className="label">Use it for</span><select name="niche_id" className="field" defaultValue={x ? x.niche_id ?? "" : niche}><option value="">Every industry</option>{niches.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}</select></label>
      {kind === "answer" || order.length === 0 ? <input type="hidden" name="after" value={x ? "keep" : "last"} /> : <label className="block"><span className="label">Where it goes</span><select name="after" className="field" defaultValue={x ? "keep" : "last"}>{x && <option value="keep">Leave it where it is</option>}<option value="first">First</option>{order.filter((o) => o.id !== x?.id).map((o) => <option key={o.id} value={o.id}>After “{o.name}”</option>)}{!x && <option value="last">Last</option>}</select></label>}</div>
  </Form>;
}
export function PlayItem({ x, n, niches, order, where }: { x: Play; n?: number; niches: N[]; order: N[]; where?: string }) {
  const [edit, setEdit] = useState(false), name = niches.find((y) => y.id === x.niche_id)?.name;
  return <li id={x.id} className="scroll-mt-30 p-4"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="text-[1.05rem] leading-snug">{n ? `${n}. ` : ""}{x.kind === "answer" ? `“${x.title}”` : x.title}</h3><div className="flex flex-wrap gap-1.5">{where && <span className="tag tag-dim mt-1.5">{where}</span>}{name && <span className="tag tag-warn mt-1.5">{name}</span>}{x.kind === "answer" && !x.body && <span className="tag tag-bad mt-1.5">Needs an answer</span>}</div></div>
      <button className="link -my-2.5 flex min-h-11 min-w-11 shrink-0 items-center justify-end text-sm" aria-expanded={edit} aria-label={edit ? "Close" : `Edit ${x.title}`} onClick={() => setEdit(!edit)}>{edit ? "Close" : "Edit"}</button></div>
    {edit ? <div className="mt-3 space-y-3"><PlayForm x={x} stage={x.stage} kind={x.kind} niche="" niches={niches} order={order} done={() => setEdit(false)} /><Act className="btn btn-bad" confirm={x.archived ? undefined : "Take this out of the playbook? You can bring it back from “Removed”."} fn={() => hidePlay(x.id, !x.archived)}>{x.archived ? "Bring it back" : "Remove"}</Act></div>
      : <>{x.body && <p className={`mt-2 ${x.kind === "check" ? "whitespace-pre-line text-soft" : "say"}`}><Filled text={x.body} /></p>}{x.tip && <p className="hint mt-2 whitespace-pre-line"><Filled text={x.tip} /></p>}{x.key === "expensive" && <p className="hint mt-2">If paying at once is the problem, tick that on the lead. The words for it show there, and nowhere else.</p>}</>}</li>;
}
export function AddPlay(p: { stage: PlayStage; kind: PlayKind; niche: string; niches: N[]; order: N[] }) {
  const [open, setOpen] = useState(false);
  return open ? <div className="mt-3"><PlayForm {...p} done={() => setOpen(false)} /><button className="link mt-1 min-h-11 text-sm" onClick={() => setOpen(false)}>Cancel</button></div> : <button className="btn btn-quiet mt-3" onClick={() => setOpen(true)}>{L[p.kind][3]}</button>;
}
/** A checklist for one lead. */
export function LeadChecks({ lead, items, title }: { lead: Lead; items: Play[]; title: string }) {
  const done = items.filter((x) => lead.checks?.[x.id]).length;
  if (!items.length) return null;
  return <Fold open={done < items.length} title={title} side={<strong className="shrink-0 text-sm text-soft">{done} of {items.length}</strong>}><ul className="mt-2 divide-y divide-line">{items.map((x) => <li key={x.id} className="py-1"><Tick on={!!lead.checks?.[x.id]} save={(on) => tickCheck(lead.id, x.id, on)}><span className="font-semibold">{x.title}</span></Tick>{x.body && <p className="hint -mt-1.5 pb-2.5 pl-8 whitespace-pre-line">{x.body}</p>}</li>)}</ul></Fold>;
}
export function SplitToggle({ lead }: { lead: Lead }) {
  return <Tick on={lead.split_offered} save={(on) => saveLead(lead.id, { split_offered: on })}>Paying it all at once is the problem, so offer the split first month</Tick>;
}
/** Every answer, one tap away, with a search box and a place to write down a new question. */
export function Answers({ lead, items, stage, v }: { lead: Lead; items: Play[]; stage: PlayStage; v: Record<string, string> }) {
  const [o, setO] = useState<string | null>(null), [q, setQ] = useState(""), [ask, setAsk] = useState(""), [more, setMore] = useState(false), act = useAct(), nid = useId(), words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const rank = (x: Play) => (x.stage === stage ? 0 : 2) + (x.niche_id ? 0 : 1), all = [...items].sort((a, b) => rank(a) - rank(b) || a.position - b.position);
  const list = all.filter((x) => (words.length ? words.every((w) => `${x.title} ${x.body}`.toLowerCase().includes(w)) : x.stage === stage || x.id === o)), x = items.find((y) => y.id === o);
  const answer = x && <div className="w-full space-y-3 py-2 lg:order-last" aria-live="polite">{x.body ? <p className="say"><Filled text={x.body} v={v} /></p> : <p className="oops">There’s no agreed answer yet. Say you’ll check and come back to them today.</p>}{x.tip && <p className="hint"><Filled text={x.tip} v={v} /></p>}{x.key === "expensive" && <><SplitToggle lead={lead} />{lead.split_offered && <p className="say"><Filled text={SPLIT} v={v} /></p>}</>}</div>; // under the button on a phone, below them all on a computer
  return <section className="card"><h2 className="text-xl">If they say…</h2><input type="search" className="field mt-3" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search all ${items.length} answers`} aria-label="Search answers" />
    <div className="mt-3 flex flex-wrap gap-2">{list.map((b, n) => <Fragment key={b.id}><button aria-expanded={o === b.id} onClick={() => setO(o === b.id ? null : b.id)} className={`min-h-11 rounded-lg border px-3 py-1.5 text-left ${n > 7 && !more && !words.length && o !== b.id ? "max-lg:hidden" : ""} text-sm font-semibold ${o === b.id ? "border-sign bg-sign text-white" : b.niche_id ? "border-[#ecd48a] bg-[#fff1c9]" : "border-line bg-paper"}`}>{b.title}</button>{o === b.id && answer}</Fragment>)}{list.length > 8 && !more && !words.length && <button type="button" className="link min-h-11 px-2 text-sm lg:hidden" onClick={() => setMore(true)}>Show all {list.length}</button>}{!list.length && <p className="hint">Nothing found. Write it down below.</p>}</div>
    <form className="mt-5 border-t border-line pt-3" onSubmit={(e) => { e.preventDefault(); act.run(() => addQuestion(lead.id, stage, ask), (r) => r.ok && setAsk("")); }}><label className="label" htmlFor={nid}>They asked something new?</label><div className="flex gap-2"><input id={nid} className="field" value={ask} maxLength={200} onChange={(e) => setAsk(e.target.value)} placeholder="Write their question" /><button className="btn btn-quiet" disabled={act.busy || !ask.trim()}>Save</button></div><Msg res={act.res} /></form></section>;
}
export function IndustryForm({ id, name, start }: { id: string; name: string; start: Industry }) {
  const [v, setV] = useState<Industry>(start), { note } = useAutosave(v, (x) => saveIndustry(id, x)), set = (k: keyof Industry) => (x: string) => setV({ ...v, [k]: x }), passed = INDUSTRY_TESTS.filter(([k]) => v[k as keyof Industry] === "yes").length;
  return <div className="grid gap-5 lg:grid-cols-2"><section className="card h-fit"><div className="flex items-center justify-between gap-2"><h2 className="text-xl">Is it worth it?</h2><strong className="text-sm text-soft">{passed} of 5</strong></div><p className="hint mt-1">Check all five before you spend time on {name.toLowerCase()}.</p>
      <ul className="mt-2 divide-y divide-line">{INDUSTRY_TESTS.map(([k, t, how]) => <li key={k} className="py-1"><label className="flex min-h-11 items-start gap-3 py-2.5"><input type="checkbox" className="mt-0.5 size-5 accent-[#00603c]" checked={v[k as keyof Industry] === "yes"} onChange={(e) => set(k as keyof Industry)(e.target.checked ? "yes" : "")} /><span className="font-semibold">{t}</span></label><p className="hint -mt-1.5 pb-2.5 pl-8">{how}</p></li>)}</ul></section>
    <section className="card h-fit space-y-3"><div className="flex items-center justify-between gap-2"><h2 className="text-xl">What we know</h2>{note}</div><label className="block"><span className="label">Decision</span><select className="field" value={v.status ?? "idea"} onChange={(e) => set("status")(e.target.value)}>{INDUSTRY_STATUS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
      <In label="Typical job price" value={v.job ?? ""} set={set("job")} /><In label="New jobs that cover the fee" value={v.covers ?? ""} set={set("covers")} placeholder="1 to 2 a month" /><In label="Google reviews in this industry" value={v.reviews ?? ""} set={set("reviews")} placeholder="17 typical, 29 strongest" /><In label="Agencies that serve only this industry" value={v.agencies ?? ""} set={set("agencies")} /><In area label="Why, and anything to remember" value={v.note ?? ""} set={set("note")} /><In label="Link that proves the price" value={v.source ?? ""} set={set("source")} hint="Only use figures you can prove." /></section></div>;
}
