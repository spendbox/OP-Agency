"use client";
import { useState } from "react";
import { addNote, createLead, importLeads, saveLead, setStage, deleteLead } from "@/app/actions/leads";
import { Act, Form, In, Msg, Tick, useAct, useAutosave } from "./ui";
import { STAGES, type Lead, type Niche } from "@/lib/types";
type N = Pick<Niche, "id" | "name">;
const NichePick = ({ niches, pick }: { niches: N[]; pick?: string }) => <label className="block"><span className="label">Niche</span><select name="niche_id" className="field" defaultValue={pick ?? (niches.length === 1 ? niches[0].id : "")} required><option value="">Choose one</option>{niches.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}</select></label>;
const F = ({ name, label, ...p }: { name: string; label: string } & React.InputHTMLAttributes<HTMLInputElement>) => <label className="block"><span className="label">{label}</span><input name={name} className="field" maxLength={300} {...p} /></label>;
export function NewLead({ niches, pick }: { niches: N[]; pick?: string }) {
  return <Form action={createLead} button="Save lead" className="grid gap-4 sm:grid-cols-2 [&>div:last-child]:sm:col-span-2"><F name="business" label="Business name" required /><NichePick niches={niches} pick={pick} /><F name="city" label="City and state" placeholder="Ocala, Florida" /><F name="phone" label="Phone" type="tel" /><F name="contact" label="Contact name" /><F name="email" label="Email" type="email" /><F name="website" label="Website" /><F name="gap" label="The one gap you noticed" placeholder="your website has no page for seawall repair" /></Form>;
}
export function ImportLeads({ niches, pick }: { niches: N[]; pick?: string }) {
  return <Form action={importLeads} button="Add these leads" quiet><NichePick niches={niches} pick={pick} /><label className="block"><span className="label">Paste from Google Sheets</span><textarea name="text" className="field font-mono text-sm" rows={6} placeholder={"Business, City, Phone, Email, Website, Contact\nCedar Barns, Ocala, 555-0100"} /><span className="hint">One business on each line. A heading row is optional.</span></label><label className="block"><span className="label">Or choose a CSV file</span><input type="file" name="file" accept=".csv,text/csv,text/plain" className="field" /></label></Form>;
}
export function StagePick({ id, stage }: { id: string; stage: string }) {
  const { busy, res, run } = useAct(), [v, setV] = useState(stage), [was, setWas] = useState(stage);
  if (was !== stage) { setWas(stage); setV(stage); }
  return <div><label className="flex items-center gap-2 text-sm font-semibold"><span className="sr-only">Stage</span><select className="field w-auto font-bold" value={v} disabled={busy || stage === "won"} onChange={(e) => { const x = e.target.value; setV(x); run(() => setStage(id, x), (r) => { if (!r.ok) setV(stage); }); }}>{STAGES.filter(([k]) => k !== "won" || stage === "won").map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label><Msg res={res} /></div>;
}
export function LeadDetails({ lead, niches, owner }: { lead: Lead; niches: N[]; owner: boolean }) {
  const [v, setV] = useState({ business: lead.business, contact: lead.contact, email: lead.email, phone: lead.phone, website: lead.website, city: lead.city, niche_id: lead.niche_id ?? "" });
  const { note } = useAutosave(v, (x) => saveLead(lead.id, x)), set = (k: keyof typeof v) => (x: string) => setV({ ...v, [k]: x });
  return <section className="card"><div className="flex items-center justify-between gap-2"><h2 className="text-xl">Details</h2>{note}</div><div className="mt-3 grid gap-3 sm:grid-cols-2">
    <In label="Business name" value={v.business} set={set("business")} /><In label="Contact name" value={v.contact} set={set("contact")} /><In label="Phone" type="tel" value={v.phone} set={set("phone")} /><In label="Email" type="email" value={v.email} set={set("email")} /><In label="City and state" value={v.city} set={set("city")} /><In label="Website" value={v.website} set={set("website")} />
    <label className="block sm:col-span-2"><span className="label">Niche</span><select className="field" value={v.niche_id} onChange={(e) => set("niche_id")(e.target.value)}><option value="">Not chosen</option>{niches.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}</select></label></div>
    {owner && <div className="mt-4 border-t border-line pt-3"><Act className="link min-h-11 !text-low" confirm={`Delete ${lead.business} and all its notes? This can’t be undone.`} fn={() => deleteLead(lead.id)}>Delete this lead</Act></div>}</section>;
}
export function NextAction({ lead }: { lead: Lead }) {
  const [v, setV] = useState({ next_action: lead.next_action, next_action_on: lead.next_action_on ?? "" }), { note } = useAutosave(v, (x) => saveLead(lead.id, x));
  return <section className="card"><div className="flex items-center justify-between gap-2"><h2 className="text-xl">Next action</h2>{note}</div><div className="mt-3 grid gap-3 sm:grid-cols-[1fr_11rem]"><In label="What" value={v.next_action} set={(x) => setV({ ...v, next_action: x })} placeholder="Call back" /><In label="When" type="date" value={v.next_action_on} set={(x) => setV({ ...v, next_action_on: x })} /></div>
    <div className="mt-3"><Tick on={lead.do_not_contact} ask="Mark as do not contact? All messages to this business will be blocked." save={(on) => saveLead(lead.id, { do_not_contact: on })} after={(on) => { if (on) setV({ next_action: "", next_action_on: "" }); }}><strong>Do not contact</strong></Tick></div></section>;
}
export function Notes({ id, business }: { id: string; business: string }) {
  const [t, setT] = useState(""), { busy, res, run } = useAct(), save = (k: "note" | "call") => run(() => addNote(id, t, k), (r) => { if (r.ok) setT(""); });
  return <><label className="sr-only" htmlFor="note">Note about {business}</label><textarea id="note" className="field" value={t} onChange={(e) => setT(e.target.value)} placeholder="What happened?" /><div className="mt-2 flex flex-wrap items-center gap-2"><button className="btn" disabled={busy || !t.trim()} onClick={() => save("note")}>Save note</button><button className="btn btn-quiet" disabled={busy || !t.trim()} onClick={() => save("call")}>Save as a call</button><Msg res={res} /></div></>;
}
