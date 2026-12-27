import type { Audit, Report, ReportData } from "./types";
export function fullReport(r: Pick<Report, "data">, before: Audit): ReportData {
  const d = r.data ?? {}, n = before.size * before.size;
  return { ranks: Array.from({ length: n }, (_, i) => d.ranks?.[i] ?? null), checkedOn: d.checkedOn ?? "", newReviews: d.newReviews ?? "", calls: d.calls ?? "", directions: d.directions ?? "", aiNamed: d.aiNamed ?? "", aiAsked: d.aiAsked ?? "", customers: d.customers ?? "", work: d.work ?? "", next: d.next ?? "" };
}
export const reportMissing = (d: ReportData) => { const left = d.ranks.filter((x) => x === null).length; return [left && `${left} map points`, !d.checkedOn && "the date you checked"].filter(Boolean).join(" and "); };
