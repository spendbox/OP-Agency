// How ready a lead is to contact, out of 100, and what is missing. The database works out the same number to sort by
// (see 0004_leads_and_industries.sql), so change both together. A test checks they agree.
import type { Lead } from "./types";
type L = Pick<Lead, "contact" | "email" | "phone" | "website" | "city"> & { info?: Lead["info"] };
export function leadScore(l: L) {
  const i = l.info ?? {}, n = (v?: string) => (v && /^\d+(\.\d+)?$/.test(v) ? Number(v) : null), rev = n(i.reviews), rate = n(i.rating), missing: string[] = []; let score = 0;
  const has = (ok: boolean, points: number, what: string) => { if (ok) score += points; else missing.push(what); };
  const shape = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(l.email);
  has(shape && !["bad", "other"].includes(i.email_check ?? ""), 30, !shape ? "email" : i.email_check === "other" ? "the business’s own email (this one is from another company)" : "working email (the check failed)");
  has(l.contact.trim() !== "", 15, "contact name"); has(l.phone.replace(/\D/g, "").length >= 7, 15, "phone"); has(l.website.trim() !== "", 10, "website"); has(l.city.trim() !== "", 5, "city");
  if (rev === null) missing.push("review count"); else score += rev === 0 ? 5 : rev <= 50 ? 15 : rev <= 150 ? 8 : 3;
  if (rate !== null && rate >= 4) score += 10;
  return { score, missing };
}
export const scoreTag = (n: number) => (n >= 75 ? "" : n >= 50 ? "tag-warn" : "tag-bad");
