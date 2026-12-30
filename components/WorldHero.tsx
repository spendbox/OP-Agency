"use client";
import { useEffect, useRef, useState } from "react";
import { WORLD } from "@/lib/world";
import { Climb } from "./Climb";
// The searches and business names are made up. The list shows the goal, never a client's result.
const TOUR = [
  { k: "us", name: "United States", city: "Nashville", q: "deck builder near me", rivals: ["Hale & Porter", "Cedar Row Decks", "Three Rivers Co."] },
  { k: "ca", name: "Canada", city: "Calgary", q: "garage builder near me", rivals: ["Foothill Garages", "Bow & Sons", "Northline Co."] },
  { k: "uk", name: "United Kingdom", city: "Leeds", q: "loft conversion near me", rivals: ["Aire Lofts", "Hyde & Webb", "Pennine Build"] },
  { k: "au", name: "Australia", city: "Brisbane", q: "pergola builder near me", rivals: ["Bayside Outdoor", "Moreton & Co.", "Red Gum Build"] },
];
const ANY = ["Hale & Porter", "Ridgeline & Sons", "Three Rivers Co."];
const W = 800, H = 600, FIRST = 1800, STOP = 9000, FLY = 2600;
// The spread: it starts at START, moves outwards for SPREAD, and reaches REACH pixels
const START = 2300, SPREAD = 3200, REACH = 250;
type View = [number, number, number]; // centre x, centre y, width shown
const HOME: View = [647, 327, W / 0.55];
const view = (k: string): View => { const [x0, y0, x1, y1] = WORLD[k].box, s = Math.min(540 / (x1 - x0), 350 / (y1 - y0), 8.6); return [(x0 + x1) / 2 + (W * (k === "uk" ? 0.14 : 0.07)) / s, (y0 + y1) / 2 + (H * 0.13) / s, W / s]; };
const place = ([x, y, w]: View) => `translate(${W / 2} ${H / 2}) scale(${W / w}) translate(${-x} ${-y})`;
/** The smooth path between two views: pulls back, travels, then closes in (van Wijk and Nuij, 2003). */
function flight([x0, y0, w0]: View, [x1, y1, w1]: View): (t: number) => View {
  const R = 1.25, dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy);
  if (d < 1e-3) return (t) => [x0, y0, w0 * (w1 / w0) ** t];
  const b0 = (w1 * w1 - w0 * w0 + R ** 4 * d * d) / (2 * w0 * R * R * d), b1 = (w1 * w1 - w0 * w0 - R ** 4 * d * d) / (2 * w1 * R * R * d), r0 = Math.asinh(-b0), S = (Math.asinh(-b1) - r0) / R;
  return (t) => { const s = t * S, u = (w0 / (R * R * d)) * (Math.cosh(r0) * Math.tanh(R * s + r0) - Math.sinh(r0)); return [x0 + u * dx, y0 + u * dy, (w0 * Math.cosh(r0)) / Math.cosh(R * s + r0)]; };
}
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function WorldHero({ children, service }: { children: React.ReactNode; service?: string }) {
  const [at, setAt] = useState(-1), [play, setPlay] = useState(false), [you, setYou] = useState(9), box = useRef<HTMLElement>(null), map = useRef<SVGGElement>(null), cam = useRef<View>(HOME), seen = useRef(true);
  const now = at < 0 ? null : TOUR[at], show = now ?? TOUR[0], rivals = service ? ANY : show.rivals;
  useEffect(() => { if (!still()) setPlay(true); const io = new IntersectionObserver(([e]) => (seen.current = e.isIntersecting)); if (box.current) io.observe(box.current); return () => io.disconnect(); }, []);
  // Go to the next country, and stay on this one while the page is hidden or scrolled away
  useEffect(() => {
    if (!play) return; let id: ReturnType<typeof setTimeout>;
    const next = () => { if (!seen.current || document.hidden) { id = setTimeout(next, 800); return; } setAt((a) => (a + 1) % TOUR.length); };
    id = setTimeout(next, at < 0 ? FIRST : STOP); return () => clearTimeout(id);
  }, [play, at]);
  // Move the camera
  useEffect(() => {
    if (at < 0) return; const to = view(TOUR[at].k), draw = (v: View) => { cam.current = v; map.current?.setAttribute("transform", place(v)); };
    if (still()) { draw(to); return; }
    const path = flight(cam.current, to); let id = 0, t0 = 0;
    const step = (t: number) => { t0 ||= t; const p = Math.min(1, (t - t0) / FLY), e = p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2; draw(p < 1 ? path(e) : to); if (p < 1) id = requestAnimationFrame(step); };
    id = requestAnimationFrame(step); return () => cancelAnimationFrame(id);
  }, [at]);
  // The business climbs the list as the orange spreads
  useEffect(() => {
    if (at < 0) return; if (still()) { setYou(2); return; }
    setYou(9); const t = [7, 5, 3, 2].map((n, i) => setTimeout(() => setYou(n), START + 500 + i * 850)); return () => t.forEach(clearTimeout);
  }, [at]);
  return <section className="world" ref={box}>
    <div className="wrap world-in">
      <div className="world-text">{children}
        <div className="mt-6 flex items-center gap-1.5 lg:mt-9" role="group" aria-label="Map">
          {TOUR.map((c, i) => <button key={c.k} type="button" aria-label={`Show ${c.name}`} aria-pressed={i === at} onClick={() => { setPlay(false); setAt(i); }} className="world-step"><span>{i === at && <i className={play ? "run" : ""} style={{ animationDuration: `${STOP}ms` }} />}</span></button>)}
          <button type="button" onClick={() => setPlay(!play)} aria-label={play ? "Pause the map" : "Play the map"} className="grid size-11 place-items-center text-white/70 hover:text-white"><svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true"><path d={play ? "M4 2h3v12H4zM9 2h3v12H9z" : "M4 2l10 6-10 6z"} fill="currentColor" /></svg></button>
        </div>
      </div>
      <div className="world-map" aria-hidden="true">
        <svg viewBox={`0 0 ${W} ${H}`}>
          <g ref={map} transform={place(HOME)}>
            <use href="/world.svg#land" fill="#114231" />
            {TOUR.map((c) => <use key={c.k} href={`/world.svg#${c.k}`} className="world-land" fill={!now ? "#4fae7f" : now.k === c.k ? "#1d7a54" : "#17523c"} stroke="#06281c" strokeWidth={0.8} vectorEffect="non-scaling-stroke" />)}
            {TOUR.map((c) => { const s = W / view(c.k)[2], [cx, cy] = WORLD[c.k].city; return <g key={c.k} className="world-dots" data-on={now?.k === c.k}>
              {[0, 1].map((i) => <circle key={i} className="world-ring" cx={cx} cy={cy} r={REACH / s} strokeWidth={2 / s} style={{ "--b": `${START + i * 1700}ms` } as React.CSSProperties} />)}
              {WORLD[c.k].dots.map(([x, y]) => { const far = Math.hypot(x - cx, y - cy) * s, first = far < 1; return <circle key={`${x},${y}`} cx={x} cy={y} r={6 / s} className={`world-dot ${first ? "hot first" : far < REACH ? "hot" : ""}`} style={{ "--a": `${1500 + far * 1.2}ms`, "--b": `${START + (first ? -200 : 300 + (far / REACH) * SPREAD)}ms` } as React.CSSProperties} />; })}
            </g>; })}
          </g>
        </svg>
      </div>
      <div className="world-card" data-on={!!now} aria-hidden="true"><div key={at} className="world-swap">
        <p className="flex justify-between gap-3 text-sm text-soft"><span>{service ? show.name : `${show.city}, ${show.name}`}</span><span className="font-semibold whitespace-nowrap text-you">The goal</span></p>
        <p className="mt-1 mb-4 font-semibold">“{service ? `${service} near me` : show.q}”</p>
        <Climb you={you} rivals={rivals} />
      </div></div>
    </div>
  </section>;
}
