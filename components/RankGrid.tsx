import { rankText, rankTone } from "@/lib/audit";
import type { Rank } from "@/lib/types";
const FILL = { top: "#087f45", mid: "#f3b61f", low: "#c4351f", none: "#ffffff" };

/** The public example uses one green, fading to grey. Real audits keep green, amber and red. */
const CALM = { top: ["#0b6b47", "#fff"], mid: ["#bfdccd", "#13231b"], low: ["#fff", "#5a6a62"], none: ["#fff", "#5a6a62"] };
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
export function RankGrid({ ranks, size, label, bare, home, radius, picked, onPick, className = "" }: {
  ranks: Rank[]; size: number; label: string; bare?: boolean; home?: number; radius?: string; picked?: number | null; onPick?: (i: number) => void; className?: string;
}) {
  const at = (i: number) => 70 + (i * 560) / (size - 1), r = Math.min(38, 560 / (size - 1) / 2 - 5);
  return (
    <svg viewBox="0 0 700 700" className={`block h-auto w-full ${className}`} role={onPick ? "group" : "img"} aria-label={label}>
      {!bare && <Rings radius={radius} />}
      {ranks.slice(0, size * size).map((v, i) => {
        const tone = rankTone(v), x = at(i % size), y = at(Math.floor(i / size));
        return (
          <g key={i} {...(onPick ? { role: "button", tabIndex: 0, "aria-pressed": picked === i, "aria-label": `Row ${Math.floor(i / size) + 1}, column ${(i % size) + 1}: ${v === null ? "not checked" : v === 0 ? "not in the top 20" : "position " + v}`, onClick: () => onPick(i), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(i); } } } : {})} className={onPick ? "cursor-pointer" : ""}>
            {onPick && <rect x={x - 280 / (size - 1)} y={y - 280 / (size - 1)} width={560 / (size - 1)} height={560 / (size - 1)} fill="transparent" />}
            {picked === i && <circle cx={x} cy={y} r={r + 8} fill="#13231b" stroke="#13231b" strokeWidth="5" />}
            {home === i && <circle cx={x} cy={y} r={r + 6} fill="#fff" stroke="#0b6b47" strokeWidth="4" />}
            <circle cx={x} cy={y} r={r} fill={bare ? CALM[tone][0] : FILL[tone]} stroke={bare ? (tone === "low" ? "#c3cdc7" : "#fff") : tone === "none" ? "#9fb0a5" : "#fff"} strokeWidth={bare ? 2.5 : 4} strokeDasharray={tone === "none" ? "5 5" : undefined} style={{ transition: "fill .35s" }} />
            <text x={x} y={y} dy=".36em" textAnchor="middle" fontSize={r * (rankText(v).length > 2 ? 0.72 : 0.98)} fontWeight="800" fill={bare ? CALM[tone][1] : tone === "mid" ? "#13231b" : "#fff"} fontFamily="var(--font-sign)">{rankText(v)}</text>
          </g>
        );
      })}
    </svg>
  );
}
export function Legend({ className = "", calm }: { className?: string; calm?: boolean }) {
  return (
    <ul className={`flex flex-wrap gap-x-5 gap-y-1 text-sm ${className}`}>
      {(calm ? [["bg-[#0b6b47]", "Top three"], ["bg-[#bfdccd]", "4 to 10"], ["bg-white border border-[#9fb0a5]", "11 or lower"]] : [["bg-top", "Top three"], ["bg-mid", "4 to 10"], ["bg-low", "11 or lower"]]).map(([c, t]) => <li key={t} className="flex items-center gap-2"><span className={`size-3.5 rounded-full ${c}`} />{t}</li>)}
    </ul>
  );
}
