// Dates are plain YYYY-MM-DD in the agency's own time zone, so "today" is right for the team.
const TZ = "Africa/Lagos";
export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
export const isDate = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + "T00:00:00Z"));
export const addDays = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 864e5);
export const niceDate = (d?: string | null) => d && !isNaN(Date.parse(d))
  ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: d.length === 10 ? "UTC" : TZ }).format(new Date(d.length === 10 ? d + "T00:00:00Z" : d)) : "";
export const longDate = (d: string) => new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(d + "T00:00:00Z"));
export const money = (n: number) => "$" + Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
/** Weekend days don't count as working days. */
export function addWorkingDays(d: string, n: number) {
  let out = d;
  while (n > 0) { out = addDays(out, 1); const w = new Date(out + "T00:00:00Z").getUTCDay(); if (w && w !== 6) n--; }
  return out;
}
export const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");
export const RESERVED = ["about", "contact", "privacy", "terms", "admin", "login", "welcome", "auth", "api", "r", "sitemap", "robots", "favicon", "icon", "www", "how-it-works"];
/** Only http(s) links are ever turned into a clickable link. */
export function safeUrl(s: string) {
  const v = s.trim(); if (!v) return "";
  try { const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(v) ? v : "https://" + v); return ["http:", "https:"].includes(u.protocol) ? u.toString() : ""; } catch { return ""; }
}
export const lines = (s?: string) => (s ?? "").split("\n").map((x) => x.trim()).filter(Boolean);
/** New customers needed to cover the monthly fee. */
export function breakEven(profit: string | undefined, price: number) {
  const p = Number(String(profit ?? "").replace(/[$,\s]/g, ""));
  return p > 0 && isFinite(p) ? Math.ceil(price / p) : null;
}
/** The countries the agency works in. The first one is the default and is not written after a town. */
export const COUNTRIES = ["United States", "Canada", "United Kingdom", "Australia"];
/** Which country a place like "Leeds, UK" is in. Anything without a country at the end counts as the United States. */
export function countryOf(place: string): { code: string; name: string } {
  const last = place.split(",").at(-1)!.trim().toLowerCase().replace(/\./g, "");
  if (["united kingdom", "uk", "england", "scotland", "wales", "northern ireland", "great britain"].includes(last)) return { code: "GB", name: COUNTRIES[2] };
  if (last === "canada") return { code: "CA", name: COUNTRIES[1] };
  if (last === "australia") return { code: "AU", name: COUNTRIES[3] };
  return { code: "US", name: COUNTRIES[0] };
}
