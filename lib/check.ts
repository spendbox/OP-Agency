// What the gap check PDF may say, and when it is ready to go out.
import { daysBetween, isDate, longDate } from "./format";
import type { Lead, LeadFile, Niche, Research, Settings } from "./types";
export type CheckInfo = { lead: Lead; r: Research; s: Settings; service: string; job: string; jobSource: string; now: string };
const DAYS = 7;
export const checkInfo = (lead: Lead, niche: Niche | null, s: Settings, now: string): CheckInfo => ({ lead, r: lead.research ?? {}, s, service: lead.facts?.service || niche?.content.service || "", job: niche?.content.job_value ?? "", jobSource: niche?.content.job_source ?? "", now });
/** Why the PDF can't be made yet, or nothing when it can. */
export function checkBlocked(r: Research, now: string) {
  if (!r.at || !r.gaps?.length) return "There’s no gap check to attach yet.";
  return daysBetween(r.at, now) > DAYS ? `The gap check is ${daysBetween(r.at, now)} days old. Run it again first.` : "";
}
/** Which PDF goes with Email 1: the one uploaded for this lead, or the one made here. `bad` says why there is none. */
export function pdfFor(r: Research, file: Pick<LeadFile, "name" | "created_at" | "id"> | undefined, now: string): { file?: string; id?: string; bad: string } {
  if (!file) return { bad: r.source === "pdf" ? "The PDF is no longer saved here. Upload it again." : checkBlocked(r, now) };
  const at = r.source === "pdf" && r.at ? r.at : file.created_at.slice(0, 10), age = daysBetween(at, now);
  return { file: file.name, id: file.id, bad: age > DAYS ? `The gap check is ${age} days old. Make a new one first.` : "" };
}
/** Things a person looked up by hand and saved on the Messages tab. Old or untrue ones are left out. */
export function checkFacts({ lead, service, now }: Pick<CheckInfo, "lead" | "service" | "now">): string[] {
  const f = lead.facts ?? {}, ok = (d?: string) => isDate(d) && daysBetween(d, now) >= 0 && daysBetween(d, now) <= DAYS, out: string[] = [];
  if (ok(f.map_checked_on) && f.map_result === "yes" && f.competitor1 && service) out.push(`On ${longDate(f.map_checked_on!)} we searched Google Maps for ${service} near ${f.area || lead.city}. ${f.competitor1} came up before you.`);
  if (ok(f.ai_checked_on) && f.ai_answer?.trim() && f.ai_competitor1 && f.ai_competitor2 && service && !f.ai_answer.toLowerCase().includes(lead.business.trim().toLowerCase())) out.push(`On ${longDate(f.ai_checked_on!)} we asked ChatGPT for the best ${service} in ${lead.city}. It named ${f.ai_competitor1} and ${f.ai_competitor2}. You weren’t on the list.`);
  if (ok(f.reviews_checked_on) && f.competitor1 && f.reviews90 && Number(f.competitor_reviews90) > Number(f.reviews90)) out.push(`In the 90 days before ${longDate(f.reviews_checked_on!)}, ${f.competitor1} got ${f.competitor_reviews90} new Google reviews. You got ${f.reviews90}.`);
  return out;
}
