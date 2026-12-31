import type { Audit, Report, ReportData } from "./types";
const KEYS: (keyof ReportData)[] = ["checkedOn", "url", "mapBefore", "mapNow", "mapPoints", "aiBefore", "aiNamed", "aiAsked", "newReviews", "calls", "directions", "customers", "work", "next"];
/** Anything not typed yet starts from the first audit. */
export function fullReport(r: Pick<Report, "data">, before: Audit): ReportData {
  const d = (r.data ?? {}) as Partial<ReportData> & { ranks?: unknown[] }, start: Partial<ReportData> = { mapBefore: before.map_top, mapPoints: before.map_points, aiBefore: before.ai_named, aiAsked: before.ai_asked };
  if (d.ranks?.some((x) => typeof x === "number")) start.mapNow = String(d.ranks.filter((x) => typeof x === "number" && x >= 1 && x <= 3).length); // reports from the old map
  return Object.fromEntries(KEYS.map((k) => [k, String(d[k] ?? start[k] ?? "")])) as ReportData;
}
export const reportMissing = (d: ReportData) => [!d.checkedOn && "the date you checked", !d.mapNow && "the map points now"].filter(Boolean).join(" and ");
