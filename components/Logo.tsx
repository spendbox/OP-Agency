import { LOGO_H, LOGO_W, MARK, WORD } from "@/lib/logo";
export function Logo({ light }: { light?: boolean }) {
  return <svg role="img" aria-label="Onepad" viewBox={`0 0 ${LOGO_W} ${LOGO_H}`} className="block h-8 w-auto shrink-0"><path d={MARK} fill={light ? "#fff" : "#00603c"} /><path d={WORD} fill={light ? "#fff" : "#0d2a1e"} /></svg>;
}
