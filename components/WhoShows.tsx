"use client";
import { useEffect, useState } from "react";
import { rankText } from "@/lib/audit";
import { Legend, RankGrid } from "./RankGrid";
// Made-up positions and names. Each dot is a place someone could be standing when they search.
const RANKS = [0,18,14,12,15,0,0, 17,11,8,7,9,14,0, 13,7,3,2,4,10,16, 11,5,2,1,2,8,13, 12,6,3,2,3,9,15, 16,10,7,5,8,12,0, 0,15,12,11,13,17,0];
const OTHERS = ["Ridgeline & Sons", "Three Rivers Co.", "Oak Hill Co.", "Blue Barn Bros.", "Lakeside Crew"], YOU = "Your business", YARD = 24, TOUR = [24, 19, 13];
const miles = (i: number) => Math.round(Math.hypot((i % 7) - 3, Math.floor(i / 7) - 3) * 5);

/** The hero picture: pick a place on the map and see which three businesses Google shows there. */
export function WhoShows({ service }: { service?: string }) {
  const [at, setAt] = useState(12), [touched, setTouched] = useState(false);
  // Shows three more places by itself, once, then stops. Stops at once when someone picks a place.
  useEffect(() => {
    if (touched || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = TOUR.map((x, i) => setTimeout(() => setAt(x), 3500 * (i + 1)));
    return () => t.forEach(clearTimeout);
  }, [touched]);
  const r = RANKS[at], top = r > 0 && r < 4, rest = [0, 1, 2].map((k) => OTHERS[(at + k) % OTHERS.length]);
  const three = top ? [...rest.slice(0, r - 1), YOU, ...rest.slice(r - 1, 2)] : rest;
  return <figure className="who">
    <svg className="who-land" viewBox="0 0 900 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="900" height="700" fill="#eef1ef" /><path d="M0 500c120-50 190 30 300 0s150-110 260-90 180 90 340 40v250H0z" fill="#e6ebe8" />
      <path d="M640 0c-30 100 50 140 10 230s-140 90-150 190 70 130 40 280" fill="none" stroke="#dae3e6" strokeWidth="38" /><path d="M60 70c70-50 160-20 165 35s-70 75-130 65-85-65-35-100z" fill="#dae3e6" />
      <g fill="none" stroke="#fff" strokeWidth="7"><path d="M170 0v700M0 210h900M430 0l60 330-90 370M0 600h900M0 30l300 220M720 0v700" /></g>
      <g fill="none" stroke="#fff" strokeWidth="16"><path d="M0 400c170-60 300-40 430-50s250-60 470-20M300 700c20-140 90-230 110-350S370 120 400 0" /></g>
    </svg>
    <div className="who-grid"><RankGrid bare ranks={RANKS} size={7} picked={at} home={YARD} onPick={(i) => { setTouched(true); setAt(i); }} label="Example map. Pick a place to see which businesses Google shows there." /></div>
    <div className="who-card" aria-live={touched ? "polite" : "off"}>
      <p className="text-[.95rem] text-soft">{at === YARD ? "Someone searches next to your yard" : `Someone searches ${miles(at)} miles from your yard`}</p>
      <p className="mt-2 flex min-h-11 items-center gap-2 rounded-full border border-line px-4 font-semibold"><svg viewBox="0 0 20 20" className="size-4 shrink-0" aria-hidden="true"><path d="M13 13l5 5M14 8.5a5.5 5.5 0 11-11 0 5.5 5.5 0 0111 0z" fill="none" stroke="#51635a" strokeWidth="2.4" /></svg><span className="truncate">{service ? `${service} near me` : "builder near me"}</span></p>
      <p className="mt-4 text-sm font-bold">Google shows them three names</p>
      <ol className="mt-1.5 space-y-1.5">{three.map((n, i) => <li key={i} className={`flex min-h-11 items-center gap-3 rounded-lg px-3 font-bold ${n === YOU ? "bg-sign text-white" : "bg-paper"}`}><span className="font-sign text-lg">{i + 1}</span>{n}</li>)}</ol>
      <p className={`mt-3 rounded-lg px-3 py-3 font-bold ${top ? "bg-sign-pale text-sign-deep" : "bg-ink text-white"}`}>{top ? "You’re here. You can get this call." : r === 0 ? "You’re not in the first 20." : `You’re number ${rankText(r)}. They’d have to go looking.`}</p>
    </div>
    <figcaption className="who-key"><Legend calm /><span className="flex items-center gap-2 text-sm"><span className="size-3.5 rounded-full border-2 border-white bg-[#0b6b47] outline-2 outline-[#0b6b47]" />Your yard</span><span className="text-sm"><b>Example.</b> Made-up businesses and numbers. Tap any dot.</span></figcaption>
  </figure>;
}
