"use client";
import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { saveLead, setStage, winLead } from "@/app/actions/leads";
import { acceptProposal } from "@/app/actions/public";
import type { Lead } from "@/lib/types";
import { SplitToggle } from "./Playbook";
import { In, Msg, useAct, useAutosave } from "./ui";
export function ProposalEditor({ lead, start }: { lead: Lead; start: { goal: string; plan: string } }) {
  const [v, setV] = useState({ goal: lead.proposal.goal ?? start.goal, plan: lead.proposal.plan ?? start.plan }), r = useRouter(), { note } = useAutosave(v, async (x) => { const y = await saveLead(lead.id, { proposal: x }); return y; }), act = useAct(), first = useAct();
  return <section className="card"><div className="flex items-center justify-between gap-2"><h2 className="text-xl">Your words</h2>{note}</div><div className="mt-3 space-y-3"><In area label="Their goal" value={v.goal} set={(goal) => setV({ ...v, goal })} /><In area label="Where you’ll start" value={v.plan} set={(plan) => setV({ ...v, plan })} hint="Use their own words from the second call." /></div>
    {!lead.proposal.goal && !lead.proposal.plan && (v.goal || v.plan) && <button className="btn btn-quiet mt-3" disabled={first.busy} onClick={() => first.run(() => saveLead(lead.id, { proposal: v }), () => r.refresh())}>Use this wording</button>}<div className="mt-3 border-t border-line pt-2"><SplitToggle lead={lead} /></div>
    <div className="mt-3 flex flex-wrap gap-2"><a className="btn btn-quiet" href={`/admin/leads/${lead.id}/pdf/proposal`}>Download PDF</a>{!["proposal_sent", "won", "lost"].includes(lead.stage) && <button className="btn btn-quiet" disabled={act.busy} onClick={() => act.run(() => setStage(lead.id, "proposal_sent"))}>Mark as sent</button>}</div><Msg res={act.res} /></section>;
}
export function WinBox({ lead }: { lead: Lead }) {
  const [split, setSplit] = useState(false), { busy, res, run } = useAct(), use = split && lead.split_offered;
  return <section className="rounded-xl bg-sign p-5 text-white"><h2 className="text-xl">They said yes</h2><p className="mt-1 text-sm">This creates the client, their 30-day checklist and the first payment to collect.</p>{lead.split_offered && <label className="mt-3 flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5" checked={split} onChange={(e) => setSplit(e.target.checked)} />They’re splitting the first month</label>}<button className="btn btn-go mt-3" disabled={busy} onClick={() => { if (window.confirm(`Turn ${lead.business} into a client${use ? " with a split first month" : ""}?`)) run(() => winLead(lead.id, use)); }}>{busy ? "Working…" : "Make them a client"}</button>{res && !res.ok && <p role="alert" className="mt-2 font-semibold">{res.message}</p>}</section>;
}
export function AcceptBox({ token, done }: { token: string; done: boolean }) {
  const [res, act, busy] = useActionState(acceptProposal.bind(null, token), null);
  if (done || res?.ok) return <div className="mt-8 rounded-xl bg-sign p-5 text-white" role="status"><h2 className="text-xl">Thank you. We’re ready when you are.</h2><p className="mt-1">We’ll send the agreement and the payment request next.</p></div>;
  return <form action={act} className="mt-8 rounded-xl bg-sign p-5 text-white print:hidden"><h2 className="text-xl">Ready to go ahead?</h2><p className="mt-1">This tells us to send the agreement and payment request. You’re not charged here.</p><label className="mt-4 block font-semibold" htmlFor="who">Your full name</label><div className="mt-1 flex flex-wrap gap-2"><input id="who" name="name" required minLength={3} maxLength={120} autoComplete="name" className="field max-w-xs text-ink" /><button className="btn btn-go" disabled={busy}>{busy ? "Sending…" : "Yes, let’s start"}</button></div>{res && !res.ok && <p role="alert" className="mt-2 font-semibold">{res.message}</p>}</form>;
}
