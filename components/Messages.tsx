"use client";
import { useState } from "react";
import { markSent, saveLead, sendEmail, unmarkSent } from "@/app/actions/leads";
import { buildMessage, messageValues } from "@/lib/messages";
import { toCsv } from "@/lib/csv";
import type { Facts, Lead, Niche, Play, Settings } from "@/lib/types";
import { PhoneOpener } from "./Call";
import { Copy, In, Msg, useAct, useAutosave } from "./ui";
export function LeadMessages({ lead, niche, s, now, sent, plays, canSend }: { canSend: boolean; lead: Lead; niche: Niche | null; s: Settings; now: string; sent: string[]; plays: Play[] }) {
  const [f, setF] = useState<Facts>({ service: niche?.content.service ?? "", area: lead.city, ...lead.facts }), { note, flush } = useAutosave(f, (x) => saveLead(lead.id, { facts: x }));
  const first = s.templates.findIndex((t) => !sent.includes(`${t.name} sent`)), [at, setAt] = useState(first < 0 ? 3 : first), act = useAct();
  const live = { ...lead, facts: f }, t = s.templates[at], m = buildMessage(t, live, niche, s, now), v = messageValues(live, niche, s), was = sent.includes(`${t.name} sent`);
  const i = (k: keyof Facts, label: string, p: Record<string, unknown> = {}) => <In key={k} label={label} value={f[k] ?? ""} set={(x) => setF({ ...f, [k]: x })} {...p} />;
  const q = encodeURIComponent(`${f.service} near ${f.area}`);
  return <div className="grid gap-5 lg:grid-cols-2">
    <section className="card h-fit"><div className="flex items-center justify-between gap-2"><h2 className="text-xl">What you found</h2>{note}</div>{niche?.content.look_for && <p className="hint mt-1">Look for: {niche.content.look_for}</p>}
      <div className="mt-3 grid gap-3 sm:grid-cols-2">{i("service", "Service")}{i("area", "Area")}</div>
      <h3 className="mt-5 text-lg">On Google Maps</h3><a className="link inline-flex min-h-10 items-center text-sm" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/${q}`}>Search for {f.service || "it"} near {f.area || "them"}</a>
      <div className="grid gap-3 sm:grid-cols-2">{i("competitor1", "Competitor in the top three")}{i("map_checked_on", "Date you checked", { type: "date" })}</div>
      <label className="mt-2 flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5 accent-[#00603c]" checked={f.map_result === "yes"} onChange={(e) => setF({ ...f, map_result: e.target.checked ? "yes" : "" })} />They were in the top three and {lead.business} was not</label>
      {i("gap", "The one gap", { placeholder: "your website has no page for seawall repair", hint: "Finishes the sentence “I also noticed that…”" })}
      <h3 className="mt-5 text-lg">In ChatGPT</h3><p className="hint">Ask: “Who is the best {f.service || "[service]"} in {lead.city || "[city]"}?”</p>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">{i("ai_competitor1", "First business it named")}{i("ai_competitor2", "Second business it named")}{i("ai_checked_on", "Date you asked", { type: "date" })}</div><div className="mt-3">{i("ai_answer", "Paste the answer", { area: true })}</div>
      <h3 className="mt-5 text-lg">Reviews in the last 90 days</h3><div className="mt-2 grid gap-3 sm:grid-cols-3">{i("reviews90", "Theirs", { type: "number", min: 0 })}{i("competitor_reviews90", "Competitor’s", { type: "number", min: 0 })}{i("reviews_checked_on", "Date you checked", { type: "date" })}</div></section>
    <div className="space-y-5"><section className="card"><div className="flex gap-1 overflow-x-auto" role="group" aria-label="Choose an email">{s.templates.map((x, n) => <button key={x.key} aria-pressed={n === at} onClick={() => setAt(n)} className={`min-h-11 shrink-0 rounded-lg px-3 text-sm font-semibold ${n === at ? "bg-sign text-white" : "bg-paper"}`}>{x.name}{sent.includes(`${x.name} sent`) ? ", sent" : ""}</button>)}</div>
      <p className="hint mt-2">{t.day ? `Send on day ${t.day}` : "Send first"}</p>
      {m.blocks.length > 0 && <div className="mt-3 rounded-lg bg-[#fbe3de] p-3" role="status"><strong>Not ready to send</strong><ul className="mt-1 list-disc pl-5 text-sm">{m.blocks.map((b) => <li key={b}>{b}</li>)}</ul></div>}
      <p className="mt-3 font-bold">{m.subject}</p><p className="mt-2 text-[.96rem] break-words whitespace-pre-line">{m.body}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2"><Copy text={m.subject} disabled={!!m.blocks.length}>Copy subject</Copy><Copy text={m.body} disabled={!!m.blocks.length} >Copy message</Copy></div>
      {was ? <div className="mt-3 flex flex-wrap items-center gap-3"><strong className="good">Sent</strong><button className="link min-h-11" disabled={act.busy} onClick={() => act.run(() => unmarkSent(lead.id, t.key))}>It wasn’t sent</button></div>
        : <div className="mt-3 border-t border-line pt-3"><div className="flex flex-wrap items-center gap-2">{canSend && <button className="btn" disabled={!!m.blocks.length || act.busy} onClick={() => { if (window.confirm(`Send this email to ${lead.email} now?`)) act.run(async () => { await flush(); return sendEmail(lead.id, t.key); }); }}>{act.busy ? "Working…" : "Send now"}</button>}
          <button className={canSend ? "btn btn-quiet" : "btn"} disabled={!!m.blocks.length || act.busy} onClick={() => { window.open(`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(lead.email)}&su=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(m.body)}`, "_blank", "noopener"); act.run(async () => { await flush(); return markSent([lead.id], t.key); }); }}>Open in Gmail</button>
          <button className="btn btn-quiet" disabled={!!m.blocks.length || act.busy} onClick={() => act.run(async () => { await flush(); return markSent([lead.id], t.key); })}>Mark as sent</button></div>
          <p className="hint mt-2">{canSend ? `Send now sends it from ${s.email}. ` : ""}Any of these moves the lead to Contacted at once and sets the next email. Open in Gmail fills the email in; press Send there.</p></div>}<Msg res={act.res} /></section>
      <PhoneOpener lead={live} s={s} niche={niche} items={plays} /></div>
  </div>;
}
export function BulkMessages({ leads, niches, s, now, sent }: { leads: Lead[]; niches: Niche[]; s: Settings; now: string; sent: Record<string, string[]> }) {
  const [key, setKey] = useState("email1"), [niche, setNiche] = useState(""), [open, setOpen] = useState(false), act = useAct(), t = s.templates.find((x) => x.key === key)!, n = s.templates.indexOf(t), prev = s.templates[n - 1];
  const rows = leads.filter((l) => (!niche || l.niche_id === niche) && !sent[l.id]?.includes(`${t.name} sent`) && (!prev || sent[l.id]?.includes(`${prev.name} sent`))).map((l) => ({ l, m: buildMessage(t, l, niches.find((x) => x.id === l.niche_id) ?? null, s, now) }));
  const ready = rows.filter((r) => !r.m.blocks.length), blocked = rows.filter((r) => r.m.blocks.length);
  const batch = ready.slice(0, 500);
  function download() {
    const csv = toCsv([["email", "first_name", "company_name", "phone", "website", "city", "subject", "message"], ...batch.map(({ l, m }) => [l.email, l.contact.split(/\s+/)[0], l.business, l.phone, l.website, l.city, m.subject, m.body])]);
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = `onepad-${key}-${now}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  return <><div className="mt-4 grid gap-3 sm:grid-cols-2"><label><span className="label">Email</span><select className="field" value={key} onChange={(e) => setKey(e.target.value)}>{s.templates.map((x) => <option key={x.key} value={x.key}>{x.name}, {x.day ? `day ${x.day}` : "first message"}</option>)}</select></label><label><span className="label">Niche</span><select className="field" value={niche} onChange={(e) => setNiche(e.target.value)}><option value="">All niches</option>{niches.filter((x) => !x.archived).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label></div>
    <section className="card mt-5"><h2 className="text-xl">{ready.length} ready to send</h2><p className="hint mt-1">Download the file, add it to Instantly, then mark them as sent. In Instantly, use {"{{subject}}"} and {"{{message}}"}. Send yourself one test first.</p>
      <div className="mt-3 flex flex-wrap items-center gap-2"><button className="btn" disabled={!ready.length} onClick={download}>Download CSV{ready.length > 500 ? " (first 500)" : ""}</button><button className="btn btn-quiet" disabled={!ready.length || act.busy} onClick={() => { if (window.confirm(`Mark ${batch.length} as sent?`)) act.run(() => markSent(batch.map((r) => r.l.id), key)); }}>Mark as sent</button><Msg res={act.res} /></div>
      {ready.length > 0 && <ul className="mt-3 divide-y divide-line">{ready.slice(0, 100).map(({ l }) => <li key={l.id}><a className="block py-2.5 font-semibold" href={`/admin/leads/${l.id}/messages`}>{l.business}</a></li>)}</ul>}</section>
    <section className="card mt-5"><h2 className="text-xl">{blocked.length} blocked</h2>{blocked.length ? <><ul className="mt-2 divide-y divide-line">{blocked.slice(0, open ? 500 : 8).map(({ l, m }) => <li key={l.id} className="py-2.5"><a className="font-semibold" href={`/admin/leads/${l.id}/messages`}>{l.business}</a><span className="block text-sm text-soft">{m.blocks.join(" ")}</span></li>)}</ul>{blocked.length > 8 && !open && <button className="btn btn-quiet mt-3" onClick={() => setOpen(true)}>Show all {blocked.length}</button>}</> : <p className="hint mt-1">Every message for this step has what it needs.</p>}</section></>;
}
