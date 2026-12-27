"use client";
import { useState } from "react";
// Made-up businesses. Each one is strongest near its own yard, which is how the map behaves.
const BIZ: [string, number, number][] = [["Your business", 0, 10], ["Ridgeline & Sons", 7, 9.2], ["Three Rivers Co.", 12, 9.6], ["Countywide Pros", 18, 10.4], ["Oak Hill Co.", 23, 9.4], ["Blue Barn Bros.", 27, 10], ["Lakeside Crew", 30, 9.7]];
const MAX = 30, ROW = 62;
const order = (m: number) => BIZ.map(([n, home, s]) => [n, s - Math.abs(m - home) * 0.42] as const).sort((a, b) => b[1] - a[1]).map(([n]) => n);
export function Drive({ service }: { service?: string }) {
  const [m, setM] = useState(4), list = order(m), you = list.indexOf(BIZ[0][0]) + 1;
  return <div className="grid items-center gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
    <div>
      <h2 className="text-[2.3rem] sm:text-[3.4rem]">Drive away from your yard and watch what happens.</h2>
      <p className="mt-5 max-w-[34rem] text-[1.1rem] text-white/85">Google shows each person the businesses that look best from where they’re standing. Next door, that’s you. A few towns over, it’s someone else, and you never hear the phone that didn’t ring.</p>
      <div className="mt-9">
        <div className="flex items-end justify-between gap-4"><label htmlFor="miles" className="font-sign text-xl font-extrabold">Drag the truck</label><output htmlFor="miles" className="mile">MILE<b>{m}</b></output></div>
        <div className="drive mt-3" style={{ "--at": m / MAX } as React.CSSProperties}>
          <svg viewBox="0 0 92 48" className="truck" aria-hidden="true"><path d="M4 12h46v24H4z" fill="#fff" /><path d="M4 28h46v8H4z" fill="#d8e0da" /><path d="M52 18h18l12 11v7H52z" fill="#ffc72c" /><path d="M57 22h11l7 7H57z" fill="#0b2a1e" /><path d="M2 36h84v4H2z" fill="#0b1712" />{[20, 68].map((x) => <g key={x}><circle cx={x} cy="40" r="7.5" fill="#0b1712" /><circle cx={x} cy="40" r="3" fill="#cfd8d2" /></g>)}</svg>
          <input id="miles" type="range" min={0} max={MAX} value={m} onChange={(e) => setM(Number(e.target.value))} aria-valuetext={`${m} miles from your yard. You are number ${you} of ${BIZ.length}.`} />
        </div>
        <div className="mt-2 flex justify-between text-sm font-semibold text-white/75"><span>Your yard</span><span>30 miles out</span></div>
      </div>
    </div>
    <figure className="phone mx-auto w-full max-w-[21.5rem]">
      <div className="overflow-hidden rounded-[1.9rem] bg-white text-ink">
        <div className="bg-land px-4 pt-5 pb-4"><div className="flex min-h-11 items-center gap-2 rounded-full bg-white px-4 text-[.95rem] font-semibold shadow"><svg viewBox="0 0 20 20" className="size-4 shrink-0" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="#51635a" strokeWidth="2.4" /><path d="M13 13l5 5" stroke="#51635a" strokeWidth="2.4" /></svg><span className="truncate">{service || "builder near me"}</span></div></div>
        <div className="relative overflow-hidden" style={{ height: ROW * 5 + 30 }}>
          <ol>{BIZ.map(([n]) => { const i = list.indexOf(n), me = n === BIZ[0][0]; return <li key={n} className={`absolute inset-x-0 flex items-center gap-3 px-4 transition-transform duration-500 ${me ? "z-10 bg-caution" : "bg-white"}`} style={{ height: ROW, transform: `translateY(${i * ROW + (i > 2 ? 30 : 0)}px)` }}><span className={`font-sign grid size-9 shrink-0 place-items-center rounded-full text-lg font-extrabold ${i < 3 ? "bg-sign text-white" : "bg-[#e6ebe7] text-soft"}`}>{i + 1}</span><span className="min-w-0"><span className="block truncate font-bold">{n}</span><span className={`block text-[.8rem] ${me ? "" : "text-soft"}`}>{Math.abs(m - BIZ.find((b) => b[0] === n)![1])} miles away</span></span></li>; })}</ol>
          <p className="absolute inset-x-0 flex items-center justify-center bg-[#eef2ee] text-[.8rem] font-semibold text-soft" style={{ top: ROW * 3, height: 30 }}>Below the top three</p>
        </div>
        <p className={`px-4 py-4 text-center font-bold ${you < 4 ? "bg-sign text-white" : "bg-low text-white"}`} aria-live="polite">{you < 4 ? `You’re number ${you} here.` : you < 6 ? `You’re number ${you}. Three others come first.` : `You’re number ${you}. Off this screen.`}</p>
      </div>
      <figcaption className="mt-3 text-center text-sm text-white/80"><span className="tag tag-warn mr-2">Example</span>Made-up businesses and distances</figcaption>
    </figure>
  </div>;
}
