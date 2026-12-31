// The audit itself is made in another tool. A lead keeps only its link, a few numbers for the call, and the three gaps.
import type { Audit } from "./types";
export const AUDIT_NUMBERS = ["map_top", "map_points", "rival_top", "ai_asked", "ai_named", "ai_rival"] as const;
type Old = { size?: number; biz?: { name?: string; ranks?: unknown[] }[]; ai?: { question?: string; named?: boolean[] }[] };
const count = (r?: unknown[]) => String((r ?? []).filter((x) => typeof x === "number" && x >= 1 && x <= 3).length);
/** Fills in anything missing. Audits made in the old built-in tool still give their numbers. */
export function readAudit(raw: unknown): Audit {
  const a = (raw ?? {}) as Partial<Audit> & Old, t = (v: unknown, max = 300) => String(v ?? "").slice(0, max), old: Record<string, string> = {};
  if (a.biz?.[0]?.ranks?.some((x) => typeof x === "number")) Object.assign(old, { map_top: count(a.biz[0].ranks), rival_top: count(a.biz[1]?.ranks), map_points: String((a.size ?? 5) ** 2) });
  const asked = (a.ai ?? []).filter((x) => x.question);
  if (asked.length) Object.assign(old, { ai_asked: String(asked.length), ai_named: String(asked.filter((x) => x.named?.[0]).length), ai_rival: String(asked.filter((x) => x.named?.[1]).length) });
  return {
    url: t(a.url, 1000), checkedOn: t(a.checkedOn, 10), rival: t(a.rival ?? a.biz?.[1]?.name, 160),
    ...(Object.fromEntries(AUDIT_NUMBERS.map((k) => [k, t(a[k] ?? old[k], 6).replace(/\D/g, "")])) as Pick<Audit, (typeof AUDIT_NUMBERS)[number]>),
    gaps: [0, 1, 2].map((i) => ({ title: t(a.gaps?.[i]?.title), evidence: t(a.gaps?.[i]?.evidence, 1000) })),
  };
}
