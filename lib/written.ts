// The rules for anything Claude writes for a lead. They run when it is written, when it is shown, and again on the server before sending.
import { daysBetween, isDate, longDate } from "./format";
import { splitTalk, WORDS } from "./script";
import type { CallDraft, Draft, Lead, Play, Settings, Template } from "./types";
/** Email 1 needs a check from this week. The later ones name the date, so two weeks is still honest. */
export const DRAFT_DAYS: Record<string, number> = { email1: 7, email2: 14, email3: 14 };
const SIGN = "{{your_name}}\n{{agency}}, {{address}}\n\n{{opt_out}}";
export const draftOf = (lead: Pick<Lead, "written">, key: string): Draft | undefined => lead.written?.emails?.find((e) => e.key === key);
/** The email for this lead: the one written for them, or the standard one. The greeting and sign-off can't be changed here. */
export function emailFor(t: Template, lead: Pick<Lead, "written" | "contact">): Template {
  const d = draftOf(lead, t.key); if (!d) return t;
  return { ...t, subject: d.subject, body: `Hello${lead.contact.trim() ? " {{first_name}}" : ""},\n\n${d.body}\n\n${SIGN}` };
}
const unquoted = (t: string) => t.replace(/“[^”]*”|"[^"\n]*"/g, " ");
const digits = (t: string) => [...t.replace(/\{\{\w+\}\}/g, " ").matchAll(/\d+(?:[.,]\d+)*/g)].map((m) => m[0].replace(/,/g, "").replace(/\.0+$/, ""));
/** Numbers in `text` that appear nowhere in `known`. Those would be invented. */
export const newNumbers = (text: string, known: string) => { const ok = new Set(digits(known)); return [...new Set(digits(text))].filter((n) => !ok.has(n)); };
export const PROMISE = /\b(guarantee[ds]?|number one|no\. ?1|top spot|page one|first page of google)\b|#1|\b(double|triple) your\b|\b(you(’|')ll|you will|we(’|')ll|we will) (get|put|rank) you?\s?(at the top|first|higher)/i;
const has = (t: string, n: number) => new RegExp(`(^|[^\\d])${String(n).replace(/(\d)(?=(\d{3})+$)/g, "$1,?")}([^\\d]|$)`).test(t);
/** What is wrong with the words themselves, in plain language. */
export function wordFaults(text: string, s: Pick<Settings, "price" | "deposit">, names: string[] = []): string[] {
  let t = unquoted(text); for (const n of names) if (n.trim()) t = t.split(n.trim()).join(" ");
  return [
    (has(t, s.price) || splitTalk(t, s) || /\b(our|the) (price|fee|cost) is\b/i.test(t)) && "It mentions our price.",
    PROMISE.test(t) && "It promises a result.",
    (/\bI\b|\bI(’|')/.test(t) || /\b(me|mine|[mM]y(?! name))\b/.test(t)) && "It says “I”. We speak as “we”.",
  ].filter(Boolean) as string[];
}
/** The dates a written email may point to, oldest first. */
export const factDates = (lead: Pick<Lead, "research" | "facts">) => [lead.research?.at, lead.facts?.map_checked_on, lead.facts?.ai_checked_on, lead.facts?.reviews_checked_on, ...(lead.research?.ai ?? []).map((a) => a.date)].filter((d): d is string => isDate(d)).sort();
/** Extra reasons a written email must not go out. The usual rules in lib/messages.ts still run on it. */
export function draftBlocks(d: Draft, lead: Lead, s: Settings, now: string): string[] {
  const out = wordFaults(`${d.subject}\n${d.body}`, s, [lead.business, lead.contact, lead.facts?.competitor1 ?? "", lead.facts?.ai_competitor1 ?? "", lead.facts?.ai_competitor2 ?? ""]), max = DRAFT_DAYS[d.key], dates = factDates(lead), at = lead.research?.at ?? dates[0];
  if (!d.subject.trim() || !d.body.trim()) out.push("The email is empty.");
  if (!lead.research?.ok || d.ok !== lead.research.ok) out.push("The facts changed after this was written. Write it again, or open it, check it and save it.");
  if (max && at) {
    const age = daysBetween(at, now); if (age > max) out.push(`The gap check is ${age} days old, and this email allows ${max}. Make a new one first.`); if (age < 0) out.push("The gap check has a date in the future.");
    if (!dates.some((x) => d.body.includes(longDate(x)))) out.push(`It doesn’t say when we looked. Add the date, such as ${longDate(at)}.`);
  }
  if (!d.edited) { const odd = newNumbers(`${d.subject} ${d.body}`, factText(lead)); if (odd.length) out.push(`${odd.join(", ")} isn’t in the facts you checked. Correct it, then save the email.`); }
  if (/https?:|www\./i.test(d.body)) out.push("Take the link out. Links in a first email often land it in spam.");
  return out;
}
/** Everything known and checked about a lead, as one piece of text. */
export const factText = (lead: Lead) => JSON.stringify([lead.business, lead.city, lead.facts, { ...lead.research, check: [], problems: [], questions: [], careful: [], cost: 0 }, lead.info?.rating, lead.info?.reviews, factDates(lead).map(longDate), "15 minutes"]);
const tidy = (v: unknown, n: number) => (typeof v === "string" ? v : "").replace(/\r/g, "").replace(/\s*—\s*/g, ", ").replace(/\n{3,}/g, "\n\n").trim().slice(0, n);
/** Cleans what Claude gave back. The site adds the greeting and sign-off itself, so those are cut if Claude wrote them too. */
export function readDraft(x: { key?: unknown; subject?: unknown; body?: unknown }, ok: string, s: Pick<Settings, "your_name" | "agency_name">): Draft | null {
  const key = String(x?.key ?? ""); if (!/^email[1-4]$/.test(key)) return null;
  const lines = tidy(x.body, 2500).replace(/\{\{[^}]*\}\}/g, "").replace(/^(hi|hello|dear|good (morning|afternoon))\b[^\n]{0,60}\n+/i, "").split("\n"), last = () => lines.at(-1)!.trim().toLowerCase().replace(/[,.]$/, "");
  while (lines.length > 1 && (!last() || [s.your_name, s.agency_name, `the ${s.agency_name} team`, "kind regards", "best regards", "regards", "best", "thanks", "sincerely"].some((w) => w && last() === w.trim().toLowerCase()))) lines.pop();
  return { key, subject: tidy(x.subject, 120).replace(/\s+/g, " ").replace(/\{\{[^}]*\}\}/g, "").replace(/^(re|fwd?):\s*/i, ""), body: lines.join("\n").trim(), ok };
}
// Calls
/** Words that carry an answer or a number. A rewritten step must keep each one it had, so the page can still fill it in. */
const KEEP = ["profit", "capacity", "want", "their_words", "map_top", "map_points", "rival_top", "ai_asked", "ai_named", "ai_rival", "gaps", "competitors"];
const words = (t: string) => [...t.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]);
/** Price steps stay exactly as the playbook has them. */
export const locked = (x: Pick<Play, "body" | "key">) => x.key === "price" || /\{\{(price|cover|deposit|balance)\}\}/.test(x.body);
export type RawCall = { brief?: unknown; steps?: unknown; extra?: unknown; answers?: unknown };
/** Keeps only lines that pass every rule. Anything else falls back to the playbook's own words. */
export function readCall(raw: RawCall, items: Play[], lead: Lead, s: Settings, known: string, stamp: string): Omit<CallDraft, "at" | "cost"> {
  const rows = (v: unknown) => (Array.isArray(v) ? v : []) as Record<string, unknown>[], names = [lead.business, lead.contact, lead.facts?.competitor1 ?? ""]; let kept = 0;
  const fine = (t: string, more = "") => !!t && !wordFaults(t, s, names).length && !/\{\{(price|cover|deposit|balance)\}\}|\[[^\]]*\]/.test(t) && words(t).every((w) => WORDS[w]) && !newNumbers(t, known + more).length;
  const say = items.filter((x) => (x.kind === "say" || x.kind === "ask") && !locked(x)), steps: CallDraft["steps"] = [];
  for (const r of rows(raw.steps)) {
    const was = say.find((x) => x.id === r?.id), body = tidy(r?.body, 1500); if (!was || steps.some((x) => x.id === was.id)) continue;
    if (!fine(body, was.body) || KEEP.some((w) => words(was.body).includes(w) && !words(body).includes(w))) { kept++; continue; }
    const tip = tidy(r?.tip, 400); steps.push({ id: was.id, body, tip: fine(tip, was.tip) ? tip : was.tip });
  }
  const extra = rows(raw.extra).map((r) => ({ after: String(r?.after ?? ""), title: tidy(r?.title, 80), body: tidy(r?.question, 400), tip: tidy(r?.tip, 300) })).filter((r) => { const ok = !!r.title && /\?/.test(r.body) && fine(r.body); if (!ok && r.body) kept++; return ok; }).slice(0, 4)
    .map((r, i) => ({ ...r, id: `x${stamp}${i}`, after: say.some((x) => x.id === r.after) ? r.after : say.findLast((x) => x.kind === "ask")?.id ?? "", tip: fine(r.tip) ? r.tip : "" }));
  const answers = rows(raw.answers).map((r, i) => ({ id: `a${stamp}${i}`, title: tidy(r?.they_say, 120), body: tidy(r?.answer, 900) })).filter((r) => { const ok = !!r.title && fine(r.body); if (!ok && r.body) kept++; return ok; }).slice(0, 5);
  return { brief: (Array.isArray(raw.brief) ? raw.brief : []).map((x) => tidy(x, 300)).filter((x) => x && !newNumbers(x, known).length).slice(0, 5), steps, extra, answers, kept };
}
/** The playbook for this lead, with the words written for it. Anything not rewritten stays as it was. */
export function fitted(items: Play[], d: CallDraft | undefined, stage: "first" | "second"): Play[] {
  if (!d) return items;
  const made = (id: string, kind: Play["kind"], x: { title: string; body: string; tip?: string }, at: Play): Play => ({ ...at, id, kind, title: x.title, body: x.body, tip: x.tip ?? "", field: "", key: "", niche_id: null });
  const out = items.flatMap((x) => { const r = d.steps.find((y) => y.id === x.id), me = r ? { ...x, body: r.body, tip: r.tip } : x; return [me, ...d.extra.filter((e) => e.after === x.id).map((e) => made(e.id, "ask", e, x))]; });
  const base = items.find((x) => x.stage === stage); if (!base) return out;
  return [...out, ...d.answers.map((a, i) => ({ ...made(a.id, "answer", a, base), position: i - 100 }))];
}
/** Share of points, such as 18.37 percent of 49, as whole points. */
export const pointsOf = (share: string, points: string) => { const a = Number(share), b = Number(points); return share !== "" && b > 0 && a >= 0 && a <= 100 ? String(Math.round((a * b) / 100)) : ""; };
