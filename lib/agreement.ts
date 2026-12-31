import { DELIVERABLES, TERMS } from "./playbook";
import { isDate, money, today } from "./format";
import { splitTalk } from "./script";
import type { Agreement, Settings } from "./types";
export const AGREEMENT_KEYS = ["business", "person", "role", "address", "date", "account", "ending", "other", "sign"] as const;
/** What the client gets every month after the first. It matches the monthly checklist. */
export const AFTER = ["New photos and one profile update every week", "A reply to every new review", "Four new or improved website pages", "Three to five new listing or link requests", "The same map points and the same 10 AI questions checked again", "A report and a 20-minute video review"];
export const OTHER = ["The client stays the owner of its Google profile, its website and every other account. We are added as a manager and never ask for a password.", "Nobody can promise a position on Google. We commit to the work, the dates and the same map check every month.", "Any ad spend goes from the client directly to Google."].join("\n");
export const ENDING = "The agreement runs for at least 90 days. After that, either side can end it with 30 days’ written notice.";
export const START = "The 30 days start once the first payment and the access to the client’s Google profile have both arrived.";
/** A drawn line only: no other markup can get in. The drawing area is 320 by 110. */
export const isSignature = (s: unknown): s is string => typeof s === "string" && /^M[MCLQ0-9 .,-]{10,20000}$/.test(s);
/** The PDF letters cover English and western European names. Anything else would vanish, so it is reported instead. */
export const NOT_PRINTABLE = /[^\u0009\u000A\u0020-\u007E\u00A0-\u00FF\u0131\u0152\u0153\u2013\u2014\u2018\u2019\u201A\u201C\u201D\u201E\u2022\u2026\u20AC]/g;
export type Priced = { price: number; deposit: number; split: boolean };
export const firstPayment = (x: Priced): [string, string][] => (x.split
  ? [["Before work starts", money(x.deposit)], ["When the first-month checklist is delivered, by day 30", money(x.price - x.deposit)], ["Every month after, in advance", money(x.price)]]
  : [["Before work starts", money(x.price)], ["Every month after, in advance", money(x.price)]]);
type S = Pick<Settings, "agency_name" | "postal_address" | "price" | "deposit" | "accounts" | "signer_name" | "signer_title" | "signature" | "agreement_ending" | "agreement_other">;
/** What was typed for this business, or the starting wording from Settings. */
export function readAgreement(raw: unknown, lead: { business: string; contact: string }, s: S): Agreement {
  const a = (raw ?? {}) as Partial<Agreement>, start: Agreement = { business: lead.business, person: lead.contact, role: "", address: "", date: today(), account: s.accounts[0]?.id ?? "", ending: s.agreement_ending, other: s.agreement_other || OTHER, sign: "yes" };
  return Object.fromEntries(AGREEMENT_KEYS.map((k) => [k, typeof a[k] === "string" ? a[k] : start[k]])) as Agreement;
}
export type AgreementInfo = { a: Agreement; s: S; pay: Priced };
export const canSign = (s: S) => !!s.signer_name.trim() && isSignature(s.signature);
export const accountText = ({ a, s }: AgreementInfo) => s.accounts.find((x) => x.id === a.account)?.details.trim() ?? "";
/** What still stops the download, in plain words. */
export function agreementMissing(x: AgreementInfo): string[] {
  const { a, s, pay } = x, out: string[] = [], text = [a.business, a.person, a.role, a.address, a.ending, a.other, accountText(x), s.agency_name, s.postal_address, s.signer_name, s.signer_title].join("\n");
  if (!a.business.trim()) out.push("Add the business name.");
  if (!a.person.trim()) out.push("Add who signs for the business.");
  if (!isDate(a.date)) out.push("Choose the date.");
  if (!accountText(x)) out.push("Add the account they pay into.");
  if (!a.ending.trim()) out.push("Say how the agreement ends.");
  if (!pay.split && splitTalk(`${a.ending}\n${a.other}`, s)) out.push("Take out the split first month. It only shows once you switch it on for this lead, on the Proposal tab.");
  const odd = [...new Set(text.normalize("NFC").replace(/\r/g, "").match(NOT_PRINTABLE) ?? [])];
  if (odd.length) out.push(`The PDF can’t print ${odd.slice(0, 5).join(" ")}. Use plain letters instead.`);
  return out;
}
/** The agreement itself. The preview and the PDF both read this, so they always match. */
export function agreementParts(x: AgreementInfo) {
  const { a, s, pay } = x, split = (t: string) => t.split("\n").map((l) => l.trim()).filter(Boolean), flat = (t: string) => split(t).join(", ");
  return {
    title: "Service agreement", program: "Local & AI Search Growth Program", date: a.date,
    sides: [["We", s.agency_name, flat(s.postal_address)], ["The client", a.business.trim(), flat(a.address)]] as [string, string, string][],
    first: DELIVERABLES, after: AFTER, payments: firstPayment(pay), account: split(accountText(x)),
    terms: [START, ...TERMS, ...split(a.other)], ending: split(a.ending),
    ours: { name: s.signer_name.trim(), title: [s.signer_title.trim(), s.agency_name].filter(Boolean).join(", "), path: a.sign === "yes" && canSign(s) ? s.signature : "" },
    theirs: { name: a.person.trim(), title: [a.role.trim(), a.business.trim()].filter(Boolean).join(", ") },
  };
}
