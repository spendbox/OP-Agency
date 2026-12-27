import { rankText, rankTone } from "@/lib/audit";
import type { Rank } from "@/lib/types";
const FILL = { top: "#087f45", mid: "#f3b61f", low: "#c4351f", none: "#ffffff" };

/** An invented county, only for the example map on the public site. */
function County() {
  return (
    <g>
      <rect width="700" height="700" fill="#e9efe4" />
      <path d="M-10 505C80 470 120 560 215 520S330 395 420 420s120 95 300 40v250H-10z" fill="#dde8d3" />
      <path d="M560-10c-20 90 30 130 5 215s-120 90-130 180 60 130 40 200-60 80-55 125" fill="none" stroke="#b9dbe6" strokeWidth="30" strokeLinecap="round" />
      <path d="M70 90c60-40 130-20 135 25s-50 70-105 60-80-55-30-85z" fill="#b9dbe6" />
      <g fill="none" stroke="#fff" strokeWidth="6"><path d="M150-10v720M-10 230h720M360-10l40 330-60 390M-10 610h720M-10 40l240 190" /></g>
      <g fill="none" stroke="#cfdac8" strokeWidth="19"><path d="M-10 395C150 350 260 360 350 350s200-60 370-40" /><path d="M255 710c10-140 70-240 95-360S300 110 330-10" /></g>
      <g fill="none" stroke="#fff" strokeWidth="13"><path d="M-10 395C150 350 260 360 350 350s200-60 370-40" /><path d="M255 710c10-140 70-240 95-360S300 110 330-10" /></g>
    </g>
  );
}
/** Real audits get distance rings, not drawn roads, so nothing on the map is made up. */
function Rings({ radius }: { radius?: string }) {
  const r = Number(radius);
  return (
    <g>
      <rect width="700" height="700" fill="#eff3ec" />
      {[280, 186, 93].map((x) => <circle key={x} cx="350" cy="350" r={x} fill="none" stroke="#cbd8cd" strokeWidth="2" strokeDasharray="6 7" />)}
      <path d="M350 20v660M20 350h660" stroke="#d9e3da" strokeWidth="2" />
      {r > 0 && <text x="350" y="694" textAnchor="middle" fontSize="17" fill="#51635a" fontFamily="var(--font-sans)">{r} miles from the centre to each side</text>}
      <text x="350" y="18" textAnchor="middle" fontSize="17" fontWeight="700" fill="#51635a" fontFamily="var(--font-sans)">N</text>
    </g>
  );
}
export function RankGrid({ ranks, size, label, county, radius, picked, onPick, className = "" }: {
  ranks: Rank[]; size: number; label: string; county?: boolean; radius?: string; picked?: number | null; onPick?: (i: number) => void; className?: string;
}) {
  const at = (i: number) => 70 + (i * 560) / (size - 1), r = Math.min(38, 560 / (size - 1) / 2 - 5);
  return (
    <svg viewBox="0 0 700 700" className={`block h-auto w-full ${className}`} role={onPick ? "group" : "img"} aria-label={label}>
      {county ? <County /> : <Rings radius={radius} />}
      {ranks.slice(0, size * size).map((v, i) => {
        const tone = rankTone(v), x = at(i % size), y = at(Math.floor(i / size));
        return (
          <g key={i} {...(onPick ? { role: "button", tabIndex: 0, "aria-pressed": picked === i, "aria-label": `Row ${Math.floor(i / size) + 1}, column ${(i % size) + 1}: ${v === null ? "not checked" : v === 0 ? "not in the top 20" : "position " + v}`, onClick: () => onPick(i), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(i); } } } : {})} className={onPick ? "cursor-pointer" : ""}>
            {onPick && <rect x={x - 280 / (size - 1)} y={y - 280 / (size - 1)} width={560 / (size - 1)} height={560 / (size - 1)} fill="transparent" />}
            {picked === i && <circle cx={x} cy={y} r={r + 8} fill="none" stroke="#13231b" strokeWidth="5" />}
            <circle cx={x} cy={y} r={r} fill={FILL[tone]} stroke={tone === "none" ? "#9fb0a5" : "#fff"} strokeWidth="4" strokeDasharray={tone === "none" ? "5 5" : undefined} style={{ transition: "fill .35s" }} />
            <text x={x} y={y} dy=".36em" textAnchor="middle" fontSize={r * (rankText(v).length > 2 ? 0.72 : 0.98)} fontWeight="800" fill={tone === "mid" ? "#13231b" : "#fff"} fontFamily="var(--font-sign)">{rankText(v)}</text>
          </g>
        );
      })}
    </svg>
  );
}
export function Legend({ className = "" }: { className?: string }) {
  return (
    <ul className={`flex flex-wrap gap-x-5 gap-y-1 text-sm ${className}`}>
      {[["bg-top", "Top three"], ["bg-mid", "4 to 10"], ["bg-low", "11 or lower"]].map(([c, t]) => <li key={t} className="flex items-center gap-2"><span className={`size-3.5 rounded-full ${c}`} />{t}</li>)}
    </ul>
  );
}
