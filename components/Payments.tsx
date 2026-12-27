"use client";
import { useState } from "react";
import { addPayment, markPaid } from "@/app/actions/work";
import { money, niceDate } from "@/lib/format";
import type { Payment } from "@/lib/types";
import { Act, In, Msg, useAct } from "./ui";
export function PayRow({ p, business, now }: { p: Payment; business: string; now: string }) {
  const [on, setOn] = useState(now), [open, setOpen] = useState(false), [note, setNote] = useState(""), { busy, res, run } = useAct();
  return <li className="p-3"><div className="flex flex-wrap items-center gap-x-4 gap-y-2"><span className="min-w-0 flex-1 basis-44"><strong className="block">{business}</strong><span className="text-sm text-soft">{p.label}{p.note && `. ${p.note}`}</span></span><strong>{money(p.amount)}</strong>{p.paid_on ? <span className="tag">Paid {niceDate(p.paid_on)}</span> : p.due_on ? <span className={`tag ${p.due_on < now ? "tag-bad" : "tag-warn"}`}>Due {niceDate(p.due_on)}</span> : <span className="tag tag-dim">Due when month 1 is delivered</span>}{p.paid_on ? <Act className="btn btn-quiet" confirm="Mark this as not paid?" fn={() => markPaid(p.id, null)}>Undo</Act> : <button className="btn btn-quiet" aria-expanded={open} onClick={() => setOpen(!open)}>Record payment</button>}</div>
    {open && !p.paid_on && <div className="mt-3 grid gap-3 rounded-lg bg-paper p-3 sm:grid-cols-[11rem_1fr_auto] sm:items-end"><In label="Date paid" type="date" max={now} value={on} set={setOn} /><In label="Note" value={note} set={setNote} placeholder="Payoneer reference" /><button className="btn" disabled={busy} onClick={() => run(() => markPaid(p.id, on, note), (r) => r.ok && setOpen(false))}>Mark paid</button></div>}<Msg res={res} /></li>;
}
export function NextMonth({ client, business, month, amount, due }: { client: string; business: string; month: number; amount: number; due: string }) {
  const [on, setOn] = useState(due), { busy, res, run } = useAct();
  return <li className="flex flex-wrap items-end gap-3 p-3"><span className="min-w-0 flex-1 basis-40"><strong className="block">{business}</strong><span className="text-sm text-soft">Month {month}, {money(amount)}</span></span><In label="Due" type="date" value={on} set={setOn} /><button className="btn btn-quiet" disabled={busy} onClick={() => run(() => addPayment(client, month, amount, on))}>Add</button><Msg res={res} /></li>;
}
