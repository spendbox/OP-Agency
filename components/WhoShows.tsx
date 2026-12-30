"use client";
import { useEffect, useRef, useState } from "react";
// An invented county that shows what we work towards: rankings spreading out from the yard. It is a goal, never a client's result.
const COLS = 11, ROWS = 6, GAP = 96, X0 = 80, Y0 = 50, YARD = { c: 4, r: 3 }, YOU = "Your business", RIVALS = ["Hale & Porter", "Ridgeline & Sons", "Three Rivers Co."];
const TOWNS = [{ n: "Harlow", x: 464, y: 338, s: 1.2 }, { n: "Eastfield", x: 850, y: 150, s: 1 }, { n: "Pine Creek", x: 170, y: 130, s: .85 }, { n: "Marlow Point", x: 900, y: 470, s: .8 }, { n: "Dunmore", x: 200, y: 470, s: .7 }];
const DOTS = Array.from({ length: COLS * ROWS }, (_, i) => {
  const c = i % COLS, r = Math.floor(i / COLS), d = Math.hypot(c - YARD.c, r - YARD.r), w = ((c * 7 + r * 11) % 5) - 1.5;
  const from = d === 0 ? 1 : Math.max(2, Math.round(1 + d * d * 0.85 + d * 0.5 + (d > 1.5 ? w : 0)));
  return { x: X0 + c * GAP, y: Y0 + r * GAP, c, r, d, from: Math.min(from, 26), to: d < 1.5 ? 1 : Math.max(1, Math.round(0.4 + d * 0.6 + w * 0.4 + Math.max(0, d - 3.8) * 1.6)) };
});
const FOCUS = DOTS.find((p) => p.c === 6 && p.r === 1)!;
/** Position of one dot at time t (0 today, 1 the goal). Places near the yard improve first. */
const rankAt = (p: (typeof DOTS)[number], t: number) => { const k = Math.min(1, Math.max(0, t * 1.7 - (p.d / 6.8) * 0.7)), e = k * k * (3 - 2 * k); return Math.round(p.from + (p.to - p.from) * e); };
const look = (r: number) => (r < 4 ? ["#00603c", "#00603c", "#fff"] : r < 11 ? ["#cfe3d8", "#8fb9a3", "#13231b"] : ["#fff", "#a3afa8", "#4d5b54"]);
// One loop, in seconds: hold on today, spread, hold on the goal, go back
const HOLD = 2, RISE = 5.5, STAY = 5, BACK = 0.9, LOOP = HOLD + RISE + STAY + BACK;
const timeline = (s: number) => (s < HOLD ? 0 : s < HOLD + RISE ? (s - HOLD) / RISE : s < HOLD + RISE + STAY ? 1 : 1 - (s - HOLD - RISE - STAY) / BACK);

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
/** The picture on the landing page: the map filling in, and one search further out changing with it. */
export function WhoShows({ service }: { service?: string }) {
  const [t, setT] = useState(0), [play, setPlay] = useState(false), clock = useRef(0), box = useRef<HTMLElement>(null);
  useEffect(() => { if (matchMedia("(prefers-reduced-motion: reduce)").matches) setT(1); else setPlay(true); }, []);
  useEffect(() => {
    if (!play) return;
    let seen = true; const io = new IntersectionObserver(([e]) => (seen = e.isIntersecting)); if (box.current) io.observe(box.current);
    const id = setInterval(() => { if (!seen || document.hidden) return; clock.current = (clock.current + 0.1) % LOOP; setT(timeline(clock.current)); }, 100);
    return () => { clearInterval(id); io.disconnect(); };
  }, [play]);
  const go = (goal: boolean) => { setPlay(false); clock.current = goal ? HOLD + RISE : 0; setT(goal ? 1 : 0); };
  const you = rankAt(FOCUS, t), rows = [...RIVALS]; rows.splice(Math.min(you, 4) - 1, 0, YOU);
  return <figure className="report" ref={box}>
    <figcaption className="report-key"><span className="flex items-center gap-1" role="group" aria-label="Map view">{([["Today", false], ["The goal", true]] as const).map(([n, g]) => <button key={n} type="button" onClick={() => go(g)} aria-pressed={t > 0.5 === g} className={`min-h-11 border-b-2 px-2 font-semibold ${t > 0.5 === g ? "border-sign text-ink" : "border-transparent"}`}>{n}</button>)}
      <button type="button" onClick={() => setPlay(!play)} className="ml-2 grid size-11 place-items-center" aria-label={play ? "Pause the map" : "Play the map"}><svg viewBox="0 0 16 16" className="size-4" aria-hidden="true"><path d={play ? "M4 2h3v12H4zM9 2h3v12H9z" : "M4 2l10 6-10 6z"} fill="currentColor" /></svg></button></span>
      <span className="flex flex-wrap items-center gap-x-5 gap-y-1">{[["Top three", "#00603c", "#00603c"], ["4 to 10", "#cfe3d8", "#8fb9a3"], ["11 or lower", "#fff", "#a3afa8"]].map(([n, f, l]) => <span key={n} className="flex items-center gap-2"><i className="size-3 rounded-full" style={{ background: f, boxShadow: `inset 0 0 0 1px ${l}` }} />{n}</span>)}</span></figcaption>
    <div className="report-map"><svg viewBox="0 0 1120 580" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A map of the towns around your yard. Today you are in the top three only close to the yard. The goal is the top three in the towns further out too.">
      <Land />
      {TOWNS.map((w) => <text key={w.n} x={w.x + 24} y={Y0 + GAP * (Math.floor((w.y - Y0 + 30) / GAP) + .5) + 5} fontSize="15" fontWeight="600" fill="#5a665f" stroke="#f1f2f0" strokeWidth="4" paintOrder="stroke">{w.n}</text>)}
      {DOTS.map((p) => { const r = rankAt(p, t), [fill, line, ink] = look(r); return <g key={`${p.c}-${p.r}`} className={p.c < 3 || p.c > 7 ? "edge" : ""}>
        {p === FOCUS && <circle cx={p.x} cy={p.y} r="26" fill="none" stroke="#13231b" strokeWidth="2.5" />}
        <circle cx={p.x} cy={p.y} r="19" strokeWidth="1.5" style={{ fill, stroke: line, transition: "fill .45s, stroke .45s" }} /><text x={p.x} y={p.y} dy=".36em" textAnchor="middle" fontSize={r > 20 ? 13.5 : 16} fontWeight="600" style={{ fill: ink, transition: "fill .45s" }}>{r > 20 ? "20+" : r}</text></g>; })}
      <path d={`M${X0 + YARD.c * GAP} ${Y0 + YARD.r * GAP - 21}v-16`} stroke="#13231b" strokeWidth="1.5" /><rect x={X0 + YARD.c * GAP - 42} y={Y0 + YARD.r * GAP - 62} width="84" height="26" rx="3" fill="#13231b" /><text x={X0 + YARD.c * GAP} y={Y0 + YARD.r * GAP - 44} textAnchor="middle" fontSize="14" fontWeight="600" fill="#fff">Your yard</text>
    </svg></div>
    <div className="report-side" aria-hidden="true">
      <p className="text-sm text-soft">Searching near Eastfield, {Math.round(FOCUS.d * 4)} miles away</p>
      <p className="mt-1 text-[1.05rem] font-semibold">“{service ?? "builder"} near me”</p>
      <ol className="relative mt-4 h-[13.75rem] border-t border-line">{[...RIVALS, YOU].map((n) => { const i = rows.indexOf(n), me = n === YOU, no = me ? you : i + 1; return <li key={n} className={`absolute inset-x-0 flex h-12 items-center gap-4 border-b border-line bg-white transition-transform duration-500 ${me ? "z-10 font-bold text-sign" : ""}`} style={{ transform: `translateY(${i * 48 + (i === 3 ? 28 : 0)}px)` }}><span className="w-5 tabular-nums">{no}</span>{n}</li>; })}</ol>
      <p className="mt-4 text-[.95rem]">{you < 4 ? "You’re one of the first three names they see." : "Three other names come up before yours."}</p>
    </div>
  </figure>;
}
