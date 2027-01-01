// Words that fill themselves in. Stored as {{profit}}, shown to people as [Profit per customer].
import { breakEven, money } from "./format";
import type { Audit, Discovery, Lead, Niche, PlayKind, PlayStage, Settings } from "./types";
export const WORDS: Record<string, string> = {
  first_name: "Their first name", business: "Their business", your_name: "Your name", agency: "Your agency", price: "Price",
  niche: "Their industry", service: "What people search for", area: "Their area", city: "Their city", competitor1: "Main competitor",
  want: "Service they want more of", profit: "Profit per customer", capacity: "How many more they can handle", cover: "New customers that cover the price", competitors: "Competitors they named", their_words: "What bothers them most",
  map_top: "Their top three points", map_points: "Points on the map", rival_top: "Competitor’s top three points", ai_asked: "AI questions asked", ai_named: "Times AI named them", ai_rival: "Times AI named the competitor", gaps: "The three gaps",
};
export const STAGE_INFO: Record<PlayStage, [string, string]> = {
  contact: ["Getting the call", "Choose the right businesses, phone them, and book 15 minutes."],
  first: ["First call", "Find out what a new customer is worth, say the price, and book the second call."],
  audit: ["The audit", "What to check in your audit tool between the two calls."],
  second: ["Second call", "Show the gap, let them name the problem, then show the plan."],
  close: ["Closing", "Ask for the yes, answer the last worries, and collect what you need to start."],
};
export const STAGE_KEYS = Object.keys(STAGE_INFO) as PlayStage[];
export const KIND_NAME: Record<PlayKind, string> = { check: "Checklist", say: "Say", ask: "Ask", answer: "Question and answer" };
export const INDUSTRY_STATUS: [string, string][] = [["active", "Selling now"], ["next", "Next"], ["reserve", "In reserve"], ["idea", "Being checked"], ["rejected", "Rejected"]];
export const INDUSTRY_TESTS: [string, string, string][] = [
  ["value", "One job is worth enough", "Search “[industry] average cost”. Pass: one job brings the client at least $1,750 in profit, so two a month cover the fee."],
  ["crowd", "It isn’t crowded with agencies", "Search “[industry] marketing agency”. Pass: no more than one agency that serves only that trade."],
  ["maps", "Google Maps is beatable", "Search the industry in two mid-size cities and write down the review counts. Pass: a typical business has under 30 reviews."],
  ["demand", "People search for it", "Use Google Keyword Planner, free in a Google Ads account, with the location set to the United States. Add up the main phrases. Pass: 1,000 searches a month or more."],
  ["supply", "There are enough to contact", "Ask Outscraper how many it finds across five states before paying. Pass: 200 businesses or more with a website or a phone number."],
];
const TOKEN = /\{\{\s*(\w+)\s*\}\}/g;
export const toHuman = (t: string) => t.replace(TOKEN, (x, k) => (WORDS[k] ? `[${WORDS[k]}]` : x));
/** Turns [Profit per customer] back into the stored form. Lists anything in brackets it doesn't know. */
export function toStored(t: string): { text: string; unknown: string[] } {
  const same = (s: string) => s.trim().toLowerCase().replace(/['’]/g, "’"), unknown: string[] = [];
  const text = t.replace(TOKEN, (x, k) => { if (!WORDS[k]) unknown.push(x); return x; }).replace(/\[([^\]\n]{1,60})\]/g, (x, w) => { const k = Object.keys(WORDS).find((y) => same(WORDS[y]) === same(w)); if (!k) unknown.push(x); return k ? `{{${k}}}` : x; });
  return { text, unknown };
}
/** The split first month may only show on a lead where it was switched on, so it can't be written into the playbook. */
export const splitTalk = (t: string, s: Pick<Settings, "price" | "deposit">) => /\bsplit(ting)?\b[^.\n]{0,25}\b(month|payment|fee|price)\b/i.test(t) || (t.includes(money(s.deposit)) && t.includes(money(s.price - s.deposit)));
export function scriptValues(lead: Lead, niche: Pick<Niche, "name" | "content"> | null, d: Discovery, a: Audit, s: Settings): Record<string, string> {
  const cover = breakEven(d.profit, s.price), p = Number(String(d.profit ?? "").replace(/[$,\s]/g, "")), svc = lead.facts.service || niche?.content.service || "", low = (x: string) => x.trim().replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase()).replace(/[.\s]+$/, "");
  return {
    first_name: lead.contact.trim().split(/\s+/)[0], business: lead.business, your_name: s.your_name, agency: s.agency_name, price: money(s.price), niche: niche?.name.toLowerCase() ?? "", service: low(svc), area: lead.facts.area || lead.city, city: lead.city,
    competitor1: a.rival || lead.facts.competitor1 || "", want: low(d.service || svc), profit: p > 0 ? money(p) : "", capacity: d.capacity ?? "", cover: cover ? String(cover) : "", competitors: d.rivals ?? "", their_words: d.pain ?? "",
    map_top: a.map_top, map_points: a.map_points, rival_top: a.rival_top, ai_asked: a.ai_asked, ai_named: a.ai_named, ai_rival: a.ai_rival,
    gaps: a.gaps.filter((g) => g.title).map((g, i) => `${["First", "Second", "Third"][i]}: ${g.title.replace(/[.\s]+$/, "")}. ${g.evidence}`.trim()).join("\n"),
    deposit: money(s.deposit), balance: money(s.price - s.deposit),
  };
}
/** Where a person's answer to a question is kept on the lead. */
export const slot = (x: { id: string; field: string }) => x.field || "q_" + x.id.replace(/-/g, "");
