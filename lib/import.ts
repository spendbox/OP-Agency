// Turns a list of businesses into clean leads. Knows the columns Outscraper uses, and simple lists typed by hand.
import type { LeadInfo } from "./types";
export type Row = { business: string; city: string; phone: string; email: string; website: string; contact: string; info: LeadInfo };
export type Read = { rows: Row[]; lines: number; closed: number; notBusiness: number; repeats: number; outscraper: boolean; columns: number };
const norm = (h: string) => h.toLowerCase().replace(/[\s-]+/g, "_").trim();
// For each thing we want, the column names to try, best first.
const COLS = {
  business: ["name", "business_name", "business", "company_name", "company", "title"], contact: ["full_name", "email_1_full_name", "contact_name", "contact", "owner", "first_name", "email_1_first_name"],
  first: ["first_name", "email_1_first_name"], job: ["title", "email_1_title", "job_title"],
  email: ["email", "email_1", "e_mail", "email_address"], check: ["email.emails_validator.status", "email_1.emails_validator.status"], detail: ["email.emails_validator.status_details", "email_1.emails_validator.status_details"],
  phone: ["phone", "phone_1", "phone_number", "telephone", "tel", "company_phone", "contact_phone"], website: ["website", "site", "url", "web", "domain"],
  place: ["city", "city_and_state", "town", "area", "location"], state: ["state_code", "us_state", "state"], country: ["country_code"],
  rating: ["rating"], reviews: ["reviews"], photos: ["photos_count"], type: ["type", "category"], status: ["business_status"], map: ["location_link", "google_maps_url"], address: ["full_address", "address"], claimed: ["verified"], id: ["place_id", "google_id"],
} as const;
type Col = keyof typeof COLS;
export const EMAIL = /^[a-z0-9._%+'-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i;
const JUNK = /\.(png|jpe?g|gif|webp|svg|css|js)$|@(example|domain|email|yourdomain|sentry|wixpress)\./i, BAD_CHECK = /invalid|undeliver|not.?exist|bad|blocked|blacklist|disposable|spam/i;
const ABROAD: Record<string, string> = { GB: "United Kingdom", UK: "United Kingdom", CA: "Canada", AU: "Australia" };
const FREE = /^(gmail|googlemail|yahoo|ymail|rocketmail|hotmail|outlook|live|msn|aol|icloud|me|mac|comcast|att|sbcglobal|bellsouth|verizon|charter|cox|earthlink|windstream|embarqmail|centurylink|frontier(net)?|protonmail|proton|btinternet|bigpond|shaw|rogers|telus)\.[a-z.]+$/i;
const OWNER = /owner|founder|president|ceo|principal|partner|proprietor|general manager/i;
const digits = (s: string) => s.replace(/\D/g, "").slice(-10);
/** An address worth writing to. "Bad" failed its check, and "other" belongs to a different company. */
export const emailOk = (l: { email: string; info?: LeadInfo }) => EMAIL.test(l.email) && !["bad", "other"].includes(l.info?.email_check ?? "");
export const host = (s: string) => s.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[/?#:]/)[0];
const cut = (s: string, n: number) => s.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
const number = (s: string) => { const n = Number(s.replace(/,/g, "")); return s && Number.isFinite(n) && n >= 0 ? String(n) : ""; };
/** Ways to recognise the same business again: its name in the same town, or its phone number. */
export const sameKeys = (l: { business: string; city: string; phone: string }) => [`${l.business} | ${l.city.split(",")[0]}`.toLowerCase().trim(), ...(digits(l.phone).length === 10 ? ["tel " + digits(l.phone)] : [])];

type Line = Record<Col, string> & { rank: number };
const GOOD = /receiving|^valid|deliverable/i, at = (l: Line) => l.email.toLowerCase().split("@")[1] ?? "";
const sameSite = (l: Line) => { const w = host(l.website), e = at(l); return !!w && (w === e || w.endsWith("." + e) || e.endsWith("." + w)); };
/** Outscraper sometimes lists people from a different company, such as an insurer. Their address isn't the business's. */
const elsewhere = (l: Line) => !!l.website && !sameSite(l) && !FREE.test(at(l));
function emailRank(l: Line) {
  const e = l.email.toLowerCase(); if (!EMAIL.test(e) || JUNK.test(e)) return -1; if (BAD_CHECK.test(l.check)) return 0;
  if (elsewhere(l)) return 0.5;
  return 2 + (GOOD.test(l.check) ? 7 : 0) + (sameSite(l) ? 3 : 0) + (OWNER.test(l.job) ? 2 : 0) + (l.first || l.contact ? 1 : 0);
}
export function readLeads(all: string[][]): Read {
  const out: Read = { rows: [], lines: 0, closed: 0, notBusiness: 0, repeats: 0, outscraper: false, columns: 0 }; if (!all.length) return out;
  const heads = all[0].map(norm), at = Object.fromEntries((Object.keys(COLS) as Col[]).map((k) => [k, COLS[k].map((c) => heads.indexOf(c)).filter((i) => i >= 0)])) as Record<Col, number[]>;
  const header = at.business.length > 0; if (header) out.columns = Object.values(at).filter((x) => x.length).length; out.outscraper = heads.includes("place_id") || heads.includes("business_status") || (heads.includes("query") && heads.includes("name"));
  if (!header) { (Object.keys(at) as Col[]).forEach((k) => (at[k] = [])); (["business", "place", "phone", "email", "website", "contact"] as const).forEach((k, i) => (at[k] = [i])); }
  // In an Outscraper file "title" is a person's job. In a list typed by hand it can be the business.
  if (header && at.business.length > 1) at.business = at.business.filter((i) => heads[i] !== "title"); else if (heads[at.business[0]] === "title") at.job = [];
  const groups = new Map<string, Line[]>(), seen = new Map<string, Line[]>();
  for (const r of header ? all.slice(1) : all) {
    const l = Object.fromEntries((Object.keys(COLS) as Col[]).map((k) => [k, cut(at[k].map((i) => r[i] ?? "").find(Boolean) ?? "", 300)])) as unknown as Line; if (!l.business) continue;
    out.lines++;
    if (/^(postal code|locality|city|county|state|neighborhood|route)$/i.test(l.type)) { out.notBusiness++; continue; }
    if (/closed/i.test(l.status)) { out.closed++; continue; }
    const place = l.place.includes(",") ? l.place : [l.place, l.state, ABROAD[l.country.toUpperCase()]].filter(Boolean).join(", "), keys = [...(l.id ? ["id " + l.id] : []), ...sameKeys({ business: l.business, city: place, phone: l.phone })];
    l.place = place; l.rank = emailRank(l);
    const g = keys.map((k) => seen.get(k)).find(Boolean) ?? []; if (g.length) out.repeats++; else groups.set(keys[0], g); g.push(l); keys.forEach((k) => seen.set(k, g));
  }
  for (const g of groups.values()) {
    const a = g[0], best = g.reduce((x, y) => (y.rank > x.rank ? y : x)), any = (k: Col) => g.map((l) => l[k]).find(Boolean) ?? "";
    const boss = g.find((l) => l.contact && OWNER.test(l.job) && l.rank !== 0.5), email = best.rank >= 0 ? best.email.toLowerCase() : "";
    const web = any("website"), info: LeadInfo = { rating: number(any("rating")), reviews: number(any("reviews")), photos: number(any("photos")), type: cut(any("type"), 100), map: /^https:\/\/([\w-]+\.)*google\.[a-z.]+\//i.test(any("map")) ? any("map") : "", address: any("address"), claimed: /^true$/i.test(any("claimed")) ? "yes" : /^false$/i.test(any("claimed")) ? "no" : "", email_check: !email ? "" : best.rank === 0 ? "bad" : best.rank === 0.5 ? "other" : !best.check ? "" : GOOD.test(best.check) && !/catch/i.test(best.detail) ? "good" : "unsure" };
    out.rows.push({ business: cut(a.business, 160), city: cut(any("place"), 160), phone: cut(any("phone"), 60), email: cut(email, 200), website: cut(web, 300), contact: cut((email && best.rank !== 0.5 && best.contact) || boss?.contact || "", 160), info: Object.fromEntries(Object.entries(info).filter(([, v]) => v)) as LeadInfo });
  }
  return out;
}
/** Picks the sheet that holds the businesses: the one with the most columns we know, then the longest. */
export const readBook = (sheets: string[][][]) => sheets.map(readLeads).sort((a, b) => b.columns - a.columns || b.rows.length - a.rows.length)[0] ?? readLeads([]);
