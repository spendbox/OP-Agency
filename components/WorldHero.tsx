"use client";
import { useEffect, useRef, useState } from "react";
import { WORLD } from "@/lib/world";
import { Climb } from "./Climb";
// The searches and business names are made up. The list shows the goal, never a client's result.
const TOUR = [
  { k: "us", short: "US", name: "United States", city: "Nashville", q: "deck builder near me", rivals: ["Hale & Porter", "Cedar Row Decks", "Three Rivers Co."] },
  { k: "ca", short: "Canada", name: "Canada", city: "Calgary", q: "garage builder near me", rivals: ["Foothill Garages", "Bow & Sons", "Northline Co."] },
  { k: "uk", short: "UK", name: "United Kingdom", city: "Leeds", q: "loft conversion near me", rivals: ["Aire Lofts", "Hyde & Webb", "Pennine Build"] },
  { k: "au", short: "Australia", name: "Australia", city: "Brisbane", q: "pergola builder near me", rivals: ["Bayside Outdoor", "Moreton & Co.", "Red Gum Build"] },
];
const ANY = ["Hale & Porter", "Ridgeline & Sons", "Three Rivers Co."];
const W = 800, H = 600, FIRST = 2200, STOP = 6400;
const zoom = (k: string | null) => { if (!k) return { s: 0.55, x: 44, y: 120 }; const [x0, y0, x1, y1] = WORLD[k].box, s = Math.min(540 / (x1 - x0), 350 / (y1 - y0), 8.6); return { s, x: W * (k === "uk" ? 0.36 : 0.43) - ((x0 + x1) / 2) * s, y: H * 0.37 - ((y0 + y1) / 2) * s }; };

export function WorldHero({ children, service }: { children: React.ReactNode; service?: string }) {
  const [at, setAt] = useState(-1), [play, setPlay] = useState(false), [you, setYou] = useState(9), box = useRef<HTMLElement>(null), seen = useRef(true);
  const now = at < 0 ? null : TOUR[at], show = now ?? TOUR[0], rivals = service ? ANY : show.rivals, z = zoom(now?.k ?? null);
  useEffect(() => { if (!matchMedia("(prefers-reduced-motion: reduce)").matches) setPlay(true); const io = new IntersectionObserver(([e]) => (seen.current = e.isIntersecting)); if (box.current) io.observe(box.current); return () => io.disconnect(); }, []);
  // Fly to the next country, and stay on this one while the page is hidden or scrolled away
  useEffect(() => {
    if (!play) return; let id: ReturnType<typeof setTimeout>;
    const next = () => { if (!seen.current || document.hidden) { id = setTimeout(next, 800); return; } setAt((a) => (a + 1) % TOUR.length); };
    id = setTimeout(next, at < 0 ? FIRST : STOP); return () => clearTimeout(id);
  }, [play, at]);
  useEffect(() => {
    if (at < 0) return; if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setYou(2); return; }
    setYou(9); const t = [[1900, 7], [2300, 5], [2800, 3], [3500, 2]].map(([ms, n]) => setTimeout(() => setYou(n), ms)); return () => t.forEach(clearTimeout);
  }, [at]);
  return <section className="world" ref={box}>
    <div className="wrap world-in">
      <div className="world-text">{children}
        <div className="mt-7 flex flex-wrap lg:mt-9 items-center gap-x-1 gap-y-1" role="group" aria-label="Countries we work in">
          {TOUR.map((c, i) => <button key={c.k} type="button" aria-pressed={i === at} onClick={() => { setPlay(false); setAt(i); }} aria-label={c.name} className="world-tab"><span className="sm:hidden">{c.short}</span><span className="hidden sm:inline">{c.name}</span>{i === at && play && <i style={{ animationDuration: `${STOP}ms` }} />}</button>)}
          <button type="button" onClick={() => setPlay(!play)} aria-label={play ? "Pause the map" : "Play the map"} className="-ml-2 grid size-11 place-items-center text-white/80 hover:text-white"><svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true"><path d={play ? "M4 2h3v12H4zM9 2h3v12H9z" : "M4 2l10 6-10 6z"} fill="currentColor" /></svg></button>
        </div>
      </div>
      <div className="world-map" aria-hidden="true">
        <svg viewBox={`0 0 ${W} ${H}`}>
          <g className="world-move" style={{ transform: `translate(${z.x}px, ${z.y}px) scale(${z.s})` }}>
            <use href="/world.svg#land" fill="#114231" />
            {TOUR.map((c) => <use key={c.k} href={`/world.svg#${c.k}`} className="world-land" fill={!now ? "#4fae7f" : now.k === c.k ? "#1d7a54" : "#17523c"} stroke="#06281c" strokeWidth={0.8} vectorEffect="non-scaling-stroke" />)}
            {TOUR.map((c) => { const s = zoom(c.k).s, [cx, cy] = WORLD[c.k].city, on = now?.k === c.k; return <g key={c.k} className="world-dots" data-on={on}>
              {WORLD[c.k].dots.map(([x, y]) => { const far = Math.hypot(x - cx, y - cy) * s; return <circle key={`${x},${y}`} cx={x} cy={y} r={6.5 / s} style={{ transitionDelay: on ? `${1500 + far * 5.5}ms` : "0ms" }} />; })}
              <circle className="world-ring" cx={cx} cy={cy} r={15 / s} fill="none" stroke="#ff7d4d" strokeWidth={2.5 / s} /><circle className="world-city" cx={cx} cy={cy} r={8 / s} />
            </g>; })}
          </g>
          {TOUR.map((c) => { const [x0, y0, x1, y1] = WORLD[c.k].box, w = zoom(null); return <text key={c.k} className="world-name" data-on={!now} x={((x0 + x1) / 2) * w.s + w.x} y={(c.k === "uk" ? y0 - 6 : (y0 + y1) / 2 + 8) * w.s + w.y} textAnchor="middle">{c.name}</text>; })}
        </svg>
      </div>
      <div className="world-card" data-on={!!now} aria-hidden="true">
        <p className="flex justify-between gap-3 text-sm text-soft"><span>Searching in {service ? show.name.replace("United", "the United") : show.city}</span><span className="font-semibold whitespace-nowrap text-you">The goal</span></p>
        <p className="mt-1 mb-4 font-semibold">“{service ? `${service} near me` : show.q}”</p>
        <Climb key={at} you={you} rivals={rivals} />
      </div>
    </div>
  </section>;
}
