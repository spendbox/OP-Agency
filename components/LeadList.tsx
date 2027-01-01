"use client";
import Link from "next/link";
import { useState } from "react";
import { deleteLeads, moveLeads } from "@/app/actions/leads";
import type { LeadFilter } from "@/lib/leadfilter";
import { scoreTag } from "@/lib/score";
import { Msg, useAct } from "./ui";
type Item = { id: string; business: string; stage: string; where: string; next: string; due: string; late: boolean; dnc: boolean; web: boolean; score: number; missing: string[] };
export function LeadList({ leads, total, filter, owner, niches }: { niches: { id: string; name: string }[]; leads: Item[]; total: number; filter: LeadFilter; owner: boolean }) {
  const [on, setOn] = useState<Set<string>>(new Set()), [all, setAll] = useState(false), { busy, res, run } = useAct();
  const picked = leads.filter((l) => on.has(l.id)), full = picked.length === leads.length, n = all ? total : picked.length;
  const tick = (id: string) => { const s = new Set(on); if (!s.delete(id)) s.add(id); setOn(s); setAll(false); };
  const remove = () => { if (window.confirm(`Delete ${n} lead${n === 1 ? "" : "s"} and all ${n === 1 ? "its" : "their"} notes? This can’t be undone. Clients and do-not-contact leads are kept.`)) run(() => deleteLeads(all ? { filter } : { ids: picked.map((l) => l.id) }), (r) => { if (r.ok) { setOn(new Set()); setAll(false); } }); };
  return <>{owner && <div className="mt-2 flex min-h-12 flex-wrap items-center gap-x-4 gap-y-2"><label className="flex min-h-11 items-center gap-3 pl-3 font-semibold"><input type="checkbox" className="size-5 accent-[#00603c]" checked={full && leads.length > 0} ref={(e) => { if (e) e.indeterminate = picked.length > 0 && !full; }} onChange={() => { setOn(full ? new Set() : new Set(leads.map((l) => l.id))); setAll(false); }} />Select all on this page</label>
      {full && total > leads.length && <button type="button" className="link min-h-11" onClick={() => setAll(!all)}>{all ? "Only this page" : `Select all ${total} that match`}</button>}
      {n > 0 && <button type="button" className="btn btn-quiet !text-low" disabled={busy} onClick={remove}>{busy ? "Working…" : `Delete ${n}`}</button>}{n > 0 && <select className="field !w-auto max-w-full" aria-label="Move to another niche" value="" disabled={busy} onChange={(e) => { const to = niches.find((x) => x.id === e.target.value); if (to && window.confirm(`Move ${n} lead${n === 1 ? "" : "s"} to ${to.name}?`)) run(() => moveLeads(all ? { filter } : { ids: picked.map((l) => l.id) }, to.id), (r) => { if (r.ok) { setOn(new Set()); setAll(false); } }); }}><option value="">Move {n} to…</option>{niches.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>}<Msg res={res} /></div>}
    <ul className="card mt-2 divide-y divide-line p-0">{leads.map((l) => <li key={l.id} className="flex hover:bg-paper">{owner && <label className="flex w-11 shrink-0 cursor-pointer items-center justify-center"><input type="checkbox" className="size-5 accent-[#00603c]" aria-label={`Select ${l.business}`} checked={all || on.has(l.id)} onChange={() => tick(l.id)} /></label>}
      <Link href={`/admin/leads/${l.id}`} className={`grid min-w-0 flex-1 gap-1 p-3 sm:grid-cols-[1.4fr_1fr_auto] sm:items-center sm:gap-4 ${owner ? "pl-0" : ""}`}>
        <span className="min-w-0"><strong className="block truncate">{l.business}</strong><span className="block truncate text-sm text-soft">{l.where}</span>{l.missing.length > 0 && <span className="block text-sm text-soft">Missing: {l.missing.join(", ")}</span>}</span>
        <span className="text-sm">{l.next}{l.due && <span className={l.late ? "oops" : "text-soft"}> {l.due}</span>}</span>
        <span className="flex flex-wrap gap-1.5">{l.dnc && <span className="tag tag-bad">Do not contact</span>}{l.web && <span className="tag tag-warn">From website</span>}<span className={`tag ${scoreTag(l.score)}`}>Score {l.score}</span><span className="tag tag-dim">{l.stage}</span></span></Link></li>)}</ul></>;
}
