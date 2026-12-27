import type { Audit, Biz, Gap, Rank } from "./types";
export const SIZES = [3, 5, 7, 9];
export const BIZ_FIELDS: [Exclude<keyof Biz, "name" | "ranks">, string, string][] = [
  ["category", "Main Google category", "Pole barn builder"], ["services", "Services listed", "8"], ["hours", "Hours complete?", "Yes"],
  ["photo", "Newest photo", "June 2026"], ["reviews", "Total reviews", "17"], ["rating", "Average rating", "4.6"],
  ["reviews90", "Reviews, last 90 days", "2"], ["replies", "Reviews with a reply", "0 of 17"],
  ["servicePages", "Page for each main service?", "No"], ["areaPages", "Page for each main area?", "No"],
  ["phoneMatch", "Same phone on Google and website?", "Yes"], ["listings", "Listing problems found", "Old address on Yelp"],
  ["lsa", "Shows in Local Services Ads?", "Not available for this trade"],
];
const emptyBiz = (size: number, name = ""): Biz => ({
  name, ranks: Array(size * size).fill(null), category: "", services: "", hours: "", photo: "", reviews: "", rating: "",
  reviews90: "", replies: "", servicePages: "", areaPages: "", phoneMatch: "", listings: "", lsa: "",
});
const cleanRank = (r: unknown): Rank => typeof r === "number" && Number.isInteger(r) && r >= 0 && r <= 100 ? r : null;
/** Fills in anything missing so every screen can rely on a complete audit. */
export function fullAudit(a: Partial<Audit> | null | undefined, names: string[] = [], keyword = "", area = ""): Audit {
  const size = SIZES.includes(Number(a?.size)) ? Number(a!.size) : 5;
  return {
    keyword: a?.keyword ?? keyword, area: a?.area ?? area, checkedOn: a?.checkedOn ?? "", lat: a?.lat ?? "", lng: a?.lng ?? "",
    radius: a?.radius ?? "10", size,
    biz: [0, 1, 2].map((i) => {
      const b = { ...emptyBiz(size, names[i] ?? ""), ...(a?.biz?.[i] ?? {}) };
      return { ...b, ranks: Array.from({ length: size * size }, (_, j) => cleanRank(b.ranks?.[j])) };
    }),
    ai: (a?.ai ?? []).map((r) => ({ question: r.question ?? "", engine: r.engine ?? "ChatGPT", named: [0, 1, 2].map((i) => !!r.named?.[i]), sources: r.sources ?? "", ...(r.on && { on: String(r.on).slice(0, 10) }), ...(r.answer && { answer: String(r.answer).slice(0, 2500) }) })),
    gaps: [0, 1, 2].map((i) => ({ title: a?.gaps?.[i]?.title ?? "", evidence: a?.gaps?.[i]?.evidence ?? "" })),
  };
}
export const checked = (ranks: Rank[]) => ranks.filter((r) => r !== null).length;
export const topThree = (ranks: Rank[]) => ranks.filter((r) => r !== null && r >= 1 && r <= 3).length;
export const rankText = (r: Rank) => (r === null ? "" : r === 0 ? "20+" : String(r));
export const rankTone = (r: Rank) => (r === null ? "none" : r >= 1 && r <= 3 ? "top" : r >= 4 && r <= 10 ? "mid" : "low");
export const aiNamed = (a: Audit, i: number) => a.ai.filter((r) => r.question && r.named[i]).length;
export const aiAsked = (a: Audit) => a.ai.filter((r) => r.question).length;
/** The day the AI questions were asked. Falls back to the day of the check for answers typed by hand. */
export const aiDate = (a: Audit) => a.ai.map((r) => r.on ?? "").sort().at(-1) || a.checkedOn;
export const engines = (a: Audit) => [...new Set(a.ai.filter((r) => r.question).map((r) => r.engine))].join(", ");

const plain = (s: string) => ` ${s.toLowerCase().replace(/&/g, " and ").replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ").trim()} `;
/** Which of the three businesses an answer names. Only the written name counts, so nothing is guessed. */
export const whoIsNamed = (answer: string, names: string[]) => [0, 1, 2].map((i) => {
  const n = plain((names[i] ?? "").replace(/[,.]?\s+(llc|inc|co|corp|ltd|company)\.?\s*$/i, ""));
  return n.trim().length > 2 && plain(answer).includes(n);
});
/** Works the ticks out again for every saved answer, for when a competitor changes. */
export const recount = (a: Audit): Audit => ({ ...a, ai: a.ai.map((r) => (r.answer ? { ...r, named: whoIsNamed(r.answer, a.biz.map((b) => b.name)) } : r)) });
/** Fills empty gaps from what the audit shows. Never replaces words someone typed. */
export function fillGaps(a: Audit): Audit {
  const ideas = suggestGaps(a).filter((g) => !a.gaps.some((x) => x.title === g.title));
  return { ...a, gaps: a.gaps.map((g) => (g.title || g.evidence ? g : ideas.shift() ?? g)) };
}
/** Reads the centre from a full Google Maps link, or "28.1, -82.4". The pin wins over the screen centre. */
export function parseLocation(text: string): { lat: string; lng: string } | null {
  const t = decodeURIComponent(text.trim().replace(/%(?![0-9a-f]{2})/gi, "%25"));
  const pins = [...t.matchAll(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/g)];
  const m = pins.at(-1) ?? t.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/) ?? t.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (!m || Math.abs(+m[1]) > 85 || Math.abs(+m[2]) > 180) return null;
  return { lat: m[1], lng: m[2] };
}
/** Where point i of the grid sits. Row 0 is north, column 0 is west. */
export function pointAt(lat: number, lng: number, radius: number, size: number, i: number) {
  const half = (size - 1) / 2, row = Math.floor(i / size), col = i % size;
  return { lat: lat + ((half - row) / half) * (radius / 69.0), lng: lng + ((col - half) / half) * (radius / (69.17 * Math.cos((lat * Math.PI) / 180))) };
}
export function mapsSearchUrl(a: Audit, i: number) {
  if (!a.keyword || !a.lat || !a.lng || !(Number(a.radius) > 0)) return null;
  const p = pointAt(+a.lat, +a.lng, +a.radius, a.size, i);
  return `https://www.google.com/maps/search/${encodeURIComponent(a.keyword)}/@${p.lat.toFixed(6)},${p.lng.toFixed(6)},14z`;
}
const num = (s: string) => { const m = s.replace(/,/g, "").match(/\d+(\.\d+)?/); return m ? Number(m[0]) : null; };
const no = (s: string) => /^\s*no\b/i.test(s), yes = (s: string) => /^\s*yes\b/i.test(s);
/** Suggests gaps from what was written down. It never claims anything the audit doesn't show. */
export function suggestGaps(a: Audit): Gap[] {
  const [c, ...rivals] = a.biz, out: Gap[] = [];
  const you = c.name || "You", n = a.size * a.size;
  const best = rivals.filter((r) => r.name && checked(r.ranks) === n).sort((x, y) => topThree(y.ranks) - topThree(x.ranks))[0];
  if (best && checked(c.ranks) === n && topThree(best.ranks) > topThree(c.ranks))
    out.push({ title: `${best.name} shows up first in more places`, evidence: `${best.name} is in the top three at ${topThree(best.ranks)} of ${n} points. ${you}: ${topThree(c.ranks)} of ${n}.` });
  for (const r of rivals.filter((r) => r.name)) {
    if (c.category && r.category && c.category.trim().toLowerCase() !== r.category.trim().toLowerCase())
      out.push({ title: "A different main category on Google", evidence: `Your main category is “${c.category}”. ${r.name} uses “${r.category}”.` });
    const a90 = num(c.reviews90), b90 = num(r.reviews90);
    if (a90 !== null && b90 !== null && b90 > a90) out.push({ title: "Fewer new Google reviews", evidence: `${r.name} got ${b90} in the last 90 days. You got ${a90}.` });
    const at = num(c.reviews), bt = num(r.reviews);
    if (at !== null && bt !== null && bt > at) out.push({ title: "Fewer Google reviews in total", evidence: `${r.name} has ${bt}. You have ${at}.` });
    if (no(c.servicePages) && yes(r.servicePages)) out.push({ title: "No website page for each main service", evidence: `${r.name} has a page for each main service. Your website doesn’t yet.` });
    if (no(c.areaPages) && yes(r.areaPages)) out.push({ title: "No website page for your main areas", evidence: `${r.name} has pages for the areas they serve. Your website doesn’t yet.` });
  }
  const asked = aiAsked(a), mine = aiNamed(a, 0);
  const ai = [1, 2].filter((i) => a.biz[i].name).sort((x, y) => aiNamed(a, y) - aiNamed(a, x))[0];
  if (asked && ai && aiNamed(a, ai) > mine) out.push({ title: "AI tools name your competitor more often", evidence: `We asked ${asked} questions. ${a.biz[ai].name} was named in ${aiNamed(a, ai)}. You were named in ${mine}.` });
  if (no(c.phoneMatch)) out.push({ title: "Different phone numbers on Google and your website", evidence: "The number on your Google profile doesn’t match your website." });
  if (c.listings && !/^\s*(no|none|0)\b/i.test(c.listings)) out.push({ title: "Wrong details on other listings", evidence: c.listings });
  const seen = new Set<string>();
  return out.filter((g) => !seen.has(g.title) && seen.add(g.title));
}
/** What still has to be done before the audit can be shown to a client. */
export function auditMissing(a: Audit): string[] {
  const m: string[] = [], n = a.size * a.size;
  if (!a.keyword) m.push("the search words");
  if (!a.checkedOn) m.push("the date you checked");
  if (!a.biz[0].name) m.push("the business name");
  if (checked(a.biz[0].ranks) < n) m.push(`${n - checked(a.biz[0].ranks)} map points for the business`);
  if (!a.biz[1].name) m.push("competitor 1");
  else if (checked(a.biz[1].ranks) < n) m.push(`${n - checked(a.biz[1].ranks)} map points for ${a.biz[1].name}`);
  if (!aiAsked(a)) m.push("the AI questions");
  const g = a.gaps.filter((x) => x.title.trim() && x.evidence.trim()).length;
  if (g < 3) m.push(`${3 - g} of the three gaps, each with evidence`);
  return m;
}
