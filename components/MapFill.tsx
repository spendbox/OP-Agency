"use client";
import { useRef, useState } from "react";
import { checked, mapsSearchUrl } from "@/lib/audit";
import type { Audit, Rank } from "@/lib/types";
import { RankGrid } from "./RankGrid";
/** Tap a point, open Google Maps at that exact spot, type where each business shows up. */
export function MapFill({ audit, names, ranks, onChange }: { audit: Audit; names: string[]; ranks: Rank[][]; onChange: (r: Rank[][]) => void }) {
  const n = audit.size * audit.size, next = (from: number) => { for (let k = 1; k <= n; k++) { const i = (from + k) % n; if (names.some((_, b) => ranks[b][i] === null)) return i; } return from; };
  const [at, setAt] = useState(() => next(n - 1)), [who, setWho] = useState(0), [paste, setPaste] = useState(""), [msg, setMsg] = useState(""), box = useRef<HTMLDivElement>(null);
  const url = mapsSearchUrl(audit, at), w = Math.min(who, names.length - 1), i = Math.min(at, n - 1);
  const put = (b: number, v: Rank) => onChange(ranks.map((r, x) => (x === b ? r.map((old, y) => (y === i ? v : old)) : r)));
  const go = (k: number) => { setAt(k); box.current?.querySelector("input")?.focus(); };
  return <div className="grid gap-5 md:grid-cols-[1.15fr_1fr]">
    <div><div className="mb-2 flex gap-1 overflow-x-auto" role="group" aria-label="Show the map for">{names.map((x, b) => <button type="button" key={b} aria-pressed={w === b} onClick={() => setWho(b)} className={`min-h-11 shrink-0 rounded-lg px-3 text-sm font-semibold ${w === b ? "bg-sign text-white" : "bg-paper"}`}>{x} <span className="opacity-80">{checked(ranks[b])}/{n}</span></button>)}</div>
      <div className="overflow-hidden rounded-xl border border-line"><RankGrid ranks={ranks[w]} size={audit.size} radius={audit.radius} picked={i} onPick={go} label={`Map for ${names[w]}`} /></div></div>
    <div ref={box}><h3 className="text-lg">Point {i + 1} of {n}</h3>
      {url ? <a className="btn btn-go mt-2 w-full" href={url} target="_blank" rel="noopener noreferrer">Open Google Maps at this point</a> : <p className="hint mt-1">Add the search words and location above to open Google Maps at each point.</p>}
      <p className="hint mt-2">Skip results marked “Sponsored”. Type each business’s position in the list.</p>
      <div className="mt-3 space-y-3">{names.map((x, b) => <div key={b}><label className="label" htmlFor={`rk-${b}`}>{x}</label><div className="flex gap-2"><input id={`rk-${b}`} className="field" inputMode="numeric" value={ranks[b][i] ? String(ranks[b][i]) : ""} placeholder={ranks[b][i] === 0 ? "Not in the top 20" : "Position"} onChange={(e) => { const v = e.target.value.replace(/\D/g, ""); put(b, v === "" ? null : Math.min(100, Number(v))); }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); const all = box.current?.querySelectorAll<HTMLInputElement>("input[id^=rk-]"); if (b + 1 < names.length) all?.[b + 1].focus(); else go(next(i)); } }} /><button type="button" aria-pressed={ranks[b][i] === 0} className={`btn shrink-0 px-3 ${ranks[b][i] === 0 ? "" : "btn-quiet"}`} onClick={() => put(b, ranks[b][i] === 0 ? null : 0)}>Not there</button></div></div>)}</div>
      <button type="button" className="btn mt-3 w-full" onClick={() => go(next(i))}>Next empty point</button>
      <details className="mt-4"><summary className="link min-h-10 text-sm">Already have the numbers?</summary><p className="hint mt-1">Paste {n} positions for <strong>{names[w]}</strong>, left to right from the top row. Use 0 for not found.</p><textarea className="field mt-2" value={paste} onChange={(e) => setPaste(e.target.value)} aria-label="Pasted positions" />
        <button type="button" className="btn btn-quiet mt-2" onClick={() => { const v = paste.replace(/20\+/g, "0").split(/[^\d]+/).filter(Boolean).map(Number); if (v.length !== n) return setMsg(`That was ${v.length} numbers. It needs ${n}.`); if (v.some((x) => x > 100)) return setMsg("Positions go up to 100."); onChange(ranks.map((r, b) => (b === w ? v : r))); setPaste(""); setMsg("Filled in."); }}>Fill the map</button>{msg && <p className="mt-1 text-sm" role="status">{msg}</p>}</details></div>
  </div>;
}
