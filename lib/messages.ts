import type { Lead, Niche, Settings, Template } from "./types";
import { daysBetween, isDate, longDate } from "./format";
import { draftBlocks, draftOf, emailFor } from "./written";
export const OPT_OUT = "If you don’t want to hear from us again, kindly reply “no” and we will not write.";
export const FRESH_DAYS = 7;
export function messageValues(lead: Lead, niche: Niche | null, s: Settings): Record<string, string> {
  const f = lead.facts ?? {};
  return {
    first_name: lead.contact.trim().split(/\s+/)[0] ?? "", business: lead.business, city: lead.city,
    service: f.service || niche?.content.service || "", niche: (niche?.name ?? "").toLowerCase(), area: f.area || lead.city,
    competitor1: f.competitor1 ?? "", competitor2: f.competitor2 ?? "", gap: f.gap ?? "",
    map_date: isDate(f.map_checked_on) ? longDate(f.map_checked_on) : "", ai_date: isDate(f.ai_checked_on) ? longDate(f.ai_checked_on) : "",
    ai_competitor1: f.ai_competitor1 ?? "", ai_competitor2: f.ai_competitor2 ?? "",
    reviews90: f.reviews90 ?? "", competitor_reviews90: f.competitor_reviews90 ?? "",
    reviews_date: isDate(f.reviews_checked_on) ? longDate(f.reviews_checked_on) : "",
    your_name: s.your_name, agency: s.agency_name, address: s.postal_address, opt_out: OPT_OUT,
  };
}
const LABELS: Record<string, string> = {
  first_name: "contact’s first name", business: "business name", service: "service", niche: "niche", area: "area", city: "city",
  competitor1: "map competitor", competitor2: "second map competitor", gap: "the one gap", map_date: "date you checked the map", ai_date: "date you asked ChatGPT",
  ai_competitor1: "first business ChatGPT named", ai_competitor2: "second business ChatGPT named", reviews90: "their reviews in 90 days",
  competitor_reviews90: "competitor’s reviews in 90 days", reviews_date: "date you checked reviews", your_name: "your name (Settings)", agency: "agency name (Settings)",
  address: "your postal address (Settings)", opt_out: "opt-out line",
};
/** True when the email goes with a PDF, so it can’t go out without one. */
export const needsPdf = (t: Template, lead?: Pick<Lead, "written" | "contact">) => { const x = lead ? emailFor(t, lead) : t; return /\battach(ed|ment)\b/i.test(x.body) || (x !== t && t.key === "email1"); };
export const KNOWN = Object.keys(LABELS);
/** Fills a template. Anything in `blocks` means the message must not be sent. */
export function buildMessage(standard: Template, lead: Lead, niche: Niche | null, s: Settings, now: string) {
  const t = emailFor(standard, lead), own = draftOf(lead, standard.key);
  const v = messageValues(lead, niche, s), blocks: string[] = own ? draftBlocks(own, lead, s, now) : [], missing = new Set<string>();
  const used = new Set([...`${t.subject} ${t.body}`.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]));
  const fill = (x: string) => x.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k: string) => { if (!v[k]?.trim()) { missing.add(k); return `[${LABELS[k] ?? k}]`; } return v[k].trim(); });
  const subject = fill(t.subject), body = fill(t.body);
  if (lead.do_not_contact) blocks.push("This business is marked do not contact.");
  if (["won", "lost"].includes(lead.stage)) blocks.push("This lead is closed.");
  if (lead.research?.source === "pdf" && !lead.research.ok) blocks.push("Check the facts on the Gap check tab first.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email)) blocks.push("Missing: a valid email address.");
  if (missing.size) blocks.push("Missing: " + [...missing].map((k) => LABELS[k] ?? k).join(", ") + ".");
  if (/\[[^\]]*\]/.test(t.subject + t.body)) blocks.push("The template still has a [bracket] in it.");
  if (!used.has("address")) blocks.push("The template has no postal address line.");
  if (!used.has("opt_out")) blocks.push("The template has no opt-out line.");
  const f = lead.facts ?? {};
  const fresh = (d: string | undefined, what: string) => {
    if (!isDate(d)) return; const age = daysBetween(d, now);
    if (age > FRESH_DAYS) blocks.push(`You checked ${what} ${age} days ago. Check again first.`); else if (age < 0) blocks.push(`The date you checked ${what} is in the future.`);
  };
  if (used.has("competitor1") && used.has("map_date")) {
    fresh(f.map_checked_on, "the map");
    if (f.map_result !== "yes") blocks.push("Confirm the facts on the Gap check tab: the competitor must have come up before this business.");
  }
  if (used.has("ai_competitor1")) {
    fresh(f.ai_checked_on, "ChatGPT");
    if (!f.ai_answer?.trim()) blocks.push("Paste the answer ChatGPT gave, so you can send it if they ask.");
    else if (f.ai_answer.toLowerCase().includes(lead.business.trim().toLowerCase())) blocks.push("ChatGPT’s answer does name this business, so this email would be untrue.");
  }
  if (used.has("reviews90")) {
    fresh(f.reviews_checked_on, "reviews");
    if (f.reviews90 && f.competitor_reviews90 && !(Number(f.competitor_reviews90) > Number(f.reviews90))) blocks.push("The competitor doesn’t have more new reviews, so this email would be untrue.");
  }
  return { subject, body, blocks };
}
