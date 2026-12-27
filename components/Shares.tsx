"use client";
import { useEffect, useState } from "react";
import { cancelShare, createShare } from "@/app/actions/work";
import { niceDate } from "@/lib/format";
import type { Share } from "@/lib/types";
import { Act, Copy, Msg, useAct } from "./ui";
export function Shares({ kind, target, shares, now }: { kind: "audit" | "proposal" | "report"; target: string; shares: Share[]; now: number }) {
  const [days, setDays] = useState(14), { busy, res, run } = useAct(), live = shares.filter((s) => !s.cancelled_at && Date.parse(s.expires_at) > now);
  return <section className="card"><h2 className="text-xl">Private link</h2><p className="hint mt-1">Anyone with the link can see this {kind}. It stops working on the date shown, or when you cancel it.</p>
    {live.map((s) => <div key={s.id} className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-paper p-3"><span className="min-w-0 flex-1 basis-40 text-sm"><strong>Works until {niceDate(s.expires_at)}</strong><span className="block text-soft">{s.last_viewed_at ? `Last opened ${niceDate(s.last_viewed_at)}` : "Not opened yet"}</span></span><CopyLink token={s.token} /><Act className="btn btn-bad" confirm="Cancel this link? It stops working right away." fn={() => cancelShare(s.id)}>Cancel</Act></div>)}
    <div className="mt-3 flex flex-wrap items-center gap-2"><label className="flex items-center gap-2 text-sm font-semibold">Works for<select className="field w-auto" value={days} onChange={(e) => setDays(Number(e.target.value))}>{[3, 7, 14, 30].map((d) => <option key={d} value={d}>{d} days</option>)}</select></label><button className="btn btn-quiet" disabled={busy} onClick={() => run(() => createShare(kind, target, days))}>{busy ? "Working…" : "Create link"}</button></div><Msg res={res} /></section>;
}
function CopyLink({ token }: { token: string }) {
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(location.origin), []);
  return <Copy text={`${origin}/r/${token}`} disabled={!origin}>Copy link</Copy>;
}
