/** A short results list where "Your business" moves up past three made-up rivals. */
export function Climb({ you, rivals, me = "Your business" }: { you: number; rivals: string[]; me?: string }) {
  const rows = [...rivals]; rows.splice(Math.min(you, 4) - 1, 0, me);
  return <ol className="relative h-[13.75rem] border-t border-line">{[...rivals, me].map((n) => { const i = rows.indexOf(n), mine = n === me; return <li key={n} className={`absolute inset-x-0 flex h-12 items-center gap-4 border-b border-line bg-white transition-transform duration-700 ${mine ? "z-10 font-bold text-sign" : ""}`} style={{ transform: `translateY(${i * 48 + (i === 3 ? 28 : 0)}px)` }}><span className="w-5 tabular-nums">{mine ? you : i + 1}</span>{n}</li>; })}</ol>;
}
