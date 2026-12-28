"use client";
import { useState } from "react";
// An invented county with made-up businesses and positions. Each dot is a place someone could be when they search.
const COLS = 11, ROWS = 6, GAP = 96, X0 = 80, Y0 = 50, YARD = { c: 4, r: 3 }, YOU = "Your business";
const OTHERS = ["Ridgeline & Sons", "Three Rivers Co.", "Oak Hill Co.", "Blue Barn Bros.", "Lakeside Crew", "Hale & Porter"];
const TOWNS = [{ n: "Harlow", x: 464, y: 338, s: 1.2 }, { n: "Eastfield", x: 850, y: 150, s: 1 }, { n: "Pine Creek", x: 170, y: 130, s: .85 }, { n: "Marlow Point", x: 900, y: 470, s: .8 }, { n: "Dunmore", x: 200, y: 470, s: .7 }];
const DOTS = Array.from({ length: COLS * ROWS }, (_, i) => {
  const c = i % COLS, r = Math.floor(i / COLS), d = Math.hypot(c - YARD.c, r - YARD.r), wobble = ((c * 7 + r * 11) % 5) - 1.5;
  const rank = d === 0 ? 1 : Math.max(2, Math.round(1 + d * d * 0.85 + d * 0.5 + (d > 1.5 ? wobble : 0)));
  const x = X0 + c * GAP, y = Y0 + r * GAP, town = [...TOWNS].sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  return { x, y, c, rank: rank > 20 ? 0 : rank, miles: Math.round(d * 4), town: town.n };
});
const START = DOTS.findIndex((d) => d.c === 6 && d.y === Y0 + GAP);
const look = (r: number) => (r > 0 && r < 4 ? ["#00603c", "#00603c", "#fff"] : r > 0 && r < 11 ? ["#cfe3d8", "#8fb9a3", "#13231b"] : ["#fff", "#a3afa8", "#4d5b54"]);

function Land() {
  return <g aria-hidden="true">
    <rect width="1120" height="600" fill="#f1f2f0" />
    <path d="M0 0h330c-20 70-90 60-130 110S90 190 0 180zM700 600c10-80 90-120 170-110s150-40 250-30v140z" fill="#e4eae3" /><path d="M560 60c50-20 110-10 120 30s-30 80-80 74-90-84-40-104z" fill="#e4eae3" />
    <path d="M730-10c-26 70 34 120 6 190s-96 90-88 170 70 90 54 150-40 60-44 110" fill="none" stroke="#cbdbe3" strokeWidth="24" /><path d="M990 250c40-24 96-10 104 22s-34 62-80 54-70-50-24-76z" fill="#cbdbe3" />
    {TOWNS.map((t) => <g key={t.n} transform={`translate(${t.x} ${t.y}) rotate(${(t.x % 23) - 11}) scale(${t.s})`} stroke="#fff" strokeWidth="3.5">{[-54, -36, -18, 0, 18, 36, 54].map((k) => <path key={k} d={`M${k}-${62 - Math.abs(k) / 3}V${62 - Math.abs(k) / 3}M-${72 - Math.abs(k) / 2} ${k}H${72 - Math.abs(k) / 2}`} />)}</g>)}
    <g fill="none" stroke="#fff" strokeWidth="5"><path d="M170 130c90 60 180 110 294 208M850 150c10 120 60 200 50 320M200 470c90-20 160-70 264-132M464 338c140 60 280 120 436 132M170 130c10 130 40 220 30 340M464 338c20-120 60-230 40-348M200 470c-30 50-60 90-80 140M900 470c20 50 30 90 34 140M850 150c80-40 180-60 280-70M170 130C110 90 60 40 20-10" /></g>
    <g fill="none"><path d="M-10 372c160 10 320-20 474-34s250-90 386-188 190-120 280-160" stroke="#d3d8d3" strokeWidth="13" /><path d="M-10 372c160 10 320-20 474-34s250-90 386-188 190-120 280-160" stroke="#fff" strokeWidth="9" /></g>
  </g>;
}
/** The picture on the landing page: pick a place, see which three businesses Google shows there. */
export function WhoShows({ service }: { service?: string }) {
  const [at, setAt] = useState(START), d = DOTS[at], top = d.rank > 0 && d.rank < 4, rest = [0, 1, 2].map((k) => OTHERS[(at + k) % OTHERS.length]);
  const three = top ? [...rest.slice(0, d.rank - 1), YOU, ...rest.slice(d.rank - 1, 2)] : rest;
  return <figure className="report">
    <div className="report-map"><svg viewBox="0 0 1120 580" preserveAspectRatio="xMidYMid slice" role="group" aria-label="Example map. Pick a place to see which businesses Google shows there.">
      <Land />
      {TOWNS.map((t) => <text key={t.n} x={t.x + 24} y={Y0 + GAP * (Math.floor((t.y - Y0 + 30) / GAP) + .5) + 5} fontSize="15" fontWeight="600" fill="#5a665f" stroke="#f1f2f0" strokeWidth="4" paintOrder="stroke">{t.n}</text>)}
      {DOTS.map((p, i) => { const [fill, line, ink] = look(p.rank), on = at === i; return <g key={i} role="button" tabIndex={0} aria-pressed={on} aria-label={`${p.miles} miles out, near ${p.town}: ${p.rank ? "position " + p.rank : "not in the top 20"}`} className={`cursor-pointer ${p.c < 3 || p.c > 7 ? "edge" : ""}`} onClick={() => setAt(i)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setAt(i); } }}>
        <rect x={p.x - GAP / 2} y={p.y - GAP / 2} width={GAP} height={GAP} fill="transparent" />{on && <circle cx={p.x} cy={p.y} r="26" fill="none" stroke="#13231b" strokeWidth="2.5" />}
        <circle cx={p.x} cy={p.y} r="19" fill={fill} stroke={line} strokeWidth="1.5" /><text x={p.x} y={p.y} dy=".36em" textAnchor="middle" fontSize={p.rank ? 16 : 13.5} fontWeight="600" fill={ink}>{p.rank || "20+"}</text></g>; })}
      <g aria-hidden="true"><path d={`M${X0 + YARD.c * GAP} ${Y0 + YARD.r * GAP - 21}v-16`} stroke="#13231b" strokeWidth="1.5" /><rect x={X0 + YARD.c * GAP - 42} y={Y0 + YARD.r * GAP - 62} width="84" height="26" rx="3" fill="#13231b" /><text x={X0 + YARD.c * GAP} y={Y0 + YARD.r * GAP - 44} textAnchor="middle" fontSize="14" fontWeight="600" fill="#fff">Your yard</text></g>
    </svg></div>
    <div className="report-side" aria-live="polite">
      <p className="text-sm text-soft">{d.miles === 0 ? `Searching in ${d.town}, at your yard` : `Searching near ${d.town}, ${d.miles} miles away`}</p>
      <p className="mt-1 text-[1.05rem] font-semibold">“{service ?? "builder"} near me”</p>
      <ol className="mt-4 border-t border-line">{three.map((n, i) => <li key={i} className={`flex min-h-12 items-center gap-4 border-b border-line ${n === YOU ? "font-bold text-sign" : ""}`}><span className="w-5 tabular-nums">{i + 1}</span>{n}</li>)}</ol>
      {top ? <p className="mt-4 text-[.95rem]">You’re one of the three names Google shows here.</p> : <><p className="py-1 pl-0.5 leading-none text-soft" aria-hidden="true">⋮</p><p className="flex min-h-12 items-center gap-4 border-y border-line font-bold"><span className="w-5 tabular-nums">{d.rank || "–"}</span>{YOU}</p><p className="mt-4 text-[.95rem]">{d.rank ? "Google shows three names first. You’re further down the list." : "You’re not in the first 20 results here."}</p></>}
    </div>
    <figcaption className="report-key"><span><b>Example.</b> Made-up county, businesses and positions. Select any dot.</span><span className="flex flex-wrap gap-x-5 gap-y-1">{[["Top three", "#00603c", "#00603c"], ["4 to 10", "#cfe3d8", "#8fb9a3"], ["11 or lower", "#fff", "#a3afa8"]].map(([t, f, l]) => <span key={t} className="flex items-center gap-2"><i className="size-3 rounded-full" style={{ background: f, boxShadow: `inset 0 0 0 1px ${l}` }} />{t}</span>)}</span></figcaption>
  </figure>;
}
