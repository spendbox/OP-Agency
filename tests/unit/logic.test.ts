import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import { strFromU8, unzipSync } from "fflate";
register("./resolve.mjs", import.meta.url);
const A = await import("../../lib/audit.ts"), M = await import("../../lib/messages.ts"), C = await import("../../lib/csv.ts"), F = await import("../../lib/format.ts"), S = await import("../../lib/settings.ts"), P = await import("../../lib/playbook.ts"), X = await import("../../lib/script.ts"), R = await import("../../lib/report.ts"), G = await import("../../lib/agreement.ts"), { xlsx } = await import("../../lib/xlsx.ts");
const I = await import("../../lib/import.ts"), B = await import("../../lib/readsheet.ts"), K = await import("../../lib/score.ts"), PR = await import("../../lib/prompts.ts"), CH = await import("../../lib/check.ts"), XL = await import("../../lib/xlsx.ts");
const lead: any = { business: "Cedar Barns", contact: "Sam Hill", email: "sam@x.com", city: "Ocala", stage: "new", do_not_contact: false, facts: { competitor1: "Oak Co", gap: "there is no page", map_checked_on: "2026-12-26", map_result: "yes", service: "pole barns", area: "Ocala" } };
const niche: any = { name: "Pole barn builders", content: {} }, s = { ...S.DEFAULTS, your_name: "Ada", postal_address: "1 Main St" }, now = "2026-12-27", t = (k: string) => P.TEMPLATES.find((x) => x.key === k)!;
const blocks = (k: string, l = lead, st = s) => M.buildMessage(t(k), l, niche, st, now).blocks;
test("a complete email is ready and has the address and opt-out", () => { const m = M.buildMessage(t("email1"), lead, niche, s, now); assert.deepEqual(m.blocks, []); assert.match(m.body, /1 Main St/); assert.match(m.body, /reply “no”/); assert.match(m.body, /December 26/); assert.doesNotMatch(m.body, /[{}[\]]/); });
test("emails are blocked when anything is missing, old or untrue", () => {
  assert.ok(blocks("email1", lead, { ...s, postal_address: "" }).length); assert.ok(blocks("email1", { ...lead, do_not_contact: true }).length); assert.ok(blocks("email1", { ...lead, email: "" }).length);
  assert.ok(blocks("email1", { ...lead, facts: { ...lead.facts, gap: "" } }).length); assert.ok(blocks("email1", { ...lead, facts: { ...lead.facts, map_checked_on: "2026-12-10" } }).length); assert.ok(blocks("email1", { ...lead, facts: { ...lead.facts, map_result: "" } }).length);
  const ai = { ai_competitor1: "A", ai_competitor2: "B", ai_checked_on: now }; assert.ok(blocks("email2", { ...lead, facts: { ...ai, ai_answer: "" , service: "x"} }).length); assert.ok(blocks("email2", { ...lead, facts: { ...ai, service: "x", ai_answer: "I suggest Cedar Barns" } }).some((b: string) => b.includes("untrue"))); assert.deepEqual(blocks("email2", { ...lead, facts: { ...ai, service: "x", ai_answer: "A and B" } }), []);
  const rv = { competitor1: "A", reviews_checked_on: now }; assert.ok(blocks("email3", { ...lead, facts: { ...rv, reviews90: "5", competitor_reviews90: "5" } }).length); assert.deepEqual(blocks("email3", { ...lead, facts: { ...rv, reviews90: "0", competitor_reviews90: "5" } }), []);
  assert.ok(M.buildMessage({ ...t("email4"), body: "Hi {{first_name}}" }, lead, niche, s, now).blocks.length >= 2);
});
test("break-even rounds up", () => { assert.equal(F.breakEven("1200", 3500), 3); assert.equal(F.breakEven("$3,500", 3500), 1); assert.equal(F.breakEven("0", 3500), null); assert.equal(F.breakEven("lots", 3500), null); });
test("audit numbers are read safely, and old audits still give theirs", () => { const e = A.readAudit(null); assert.equal(e.map_top, ""); assert.equal(e.gaps.length, 3); const o = A.readAudit({ size: 3, biz: [{ name: "Me", ranks: [1, 3, 4, 0, null, 9, 9, 9, 9] }, { name: "Rival", ranks: Array(9).fill(2) }], ai: [{ question: "a", named: [false, true, false] }], gaps: [{ title: "T", evidence: "E" }] }); assert.deepEqual([o.map_top, o.map_points, o.rival_top, o.rival, o.ai_asked, o.ai_named, o.ai_rival, o.gaps[0].title], ["2", "9", "9", "Rival", "1", "0", "1", "T"]); assert.equal(A.readAudit({ map_top: "1<b>2" }).map_top, "12"); });
test("a report starts from the audit, and keeps what was typed", () => { const b = A.readAudit({ map_top: "3", map_points: "49", ai_named: "0", ai_asked: "10" }), r = R.fullReport({ data: { mapNow: "9", mapBefore: "4" } } as any, b); assert.equal(r.mapBefore, "4"); assert.equal(r.mapPoints, "49"); assert.equal(R.reportMissing(r), "the date you checked"); });
test("script words fill in, and unknown ones are caught", () => {
  assert.deepEqual(X.toStored("Hi [Their first name], it is [Price]."), { text: "Hi {{first_name}}, it is {{price}}.", unknown: [] }); assert.equal(X.toHuman("{{map_top}} of {{map_points}}"), "[Their top three points] of [Points on the map]"); assert.deepEqual(X.toStored("[Day] {{secret}}").unknown.sort(), ["[Day]", "{{secret}}"]);
  for (const k of Object.keys(X.WORDS)) assert.equal(X.toStored(X.toHuman(`{{${k}}}`)).text, `{{${k}}}`);
  const v = X.scriptValues({ ...lead, discovery: {} }, niche, { profit: "$1,200", service: "Horse barns." }, A.readAudit({ gaps: [{ title: "Few reviews", evidence: "You got 1." }] }), s as any); assert.equal(v.cover, "3"); assert.equal(v.want, "horse barns"); assert.equal(v.gaps, "First: Few reviews. You got 1."); assert.equal(v.competitor1, "Oak Co");
});
test("the split can’t be written into the playbook", () => { const p = { price: 3500, deposit: 1000 }; assert.ok(X.splitTalk("We can split the first month", p)); assert.ok(X.splitTalk("$1,000 now and $2,500 later", p)); assert.ok(!X.splitTalk("How is your work split between new wells and repairs?", p)); assert.ok(!X.splitTalk("A $1,000 repair", p)); });
test("the starting playbook is complete and safe", () => {
  const sql = readFileSync(new URL("../../db/migrations/0002_playbook.sql", import.meta.url), "utf8"), rows = JSON.parse(sql.split("$book$")[1]) as string[][], keys = new Set(rows.map((r) => r.slice(0, 4).join("|"))); assert.equal(keys.size, rows.length);
  for (const [stage, kind, , title, body, tip = ""] of rows) { assert.ok(X.STAGE_KEYS.includes(stage as any) && X.KIND_NAME[kind as "say"] && title); assert.ok(body || kind === "answer" && tip, title); assert.deepEqual(X.toStored(X.toHuman(body + tip)).unknown, [], title); assert.ok(!X.splitTalk(title + body + tip, { price: 3500, deposit: 1000 } as any), title); assert.doesNotMatch(body + tip, /3,500|deposit/, title); }
});
test("the spreadsheet can’t run formulas", () => { const f = unzipSync(xlsx([{ name: "A & B", widths: [10, 10], rows: [["x", "y"], ["=1+1", "<b>\u0001"]] }])), t = strFromU8(f["xl/worksheets/sheet1.xml"]); assert.match(t, /t="inlineStr"><is><t xml:space="preserve">=1\+1</); assert.doesNotMatch(t, /<f>|<b>|\u0001/); });
test("a place tells us its country", () => { assert.equal(F.countryOf("Leeds, UK").code, "GB"); assert.equal(F.countryOf("Calgary, Alberta, Canada").code, "CA"); assert.equal(F.countryOf("Sydney, New South Wales, Australia").code, "AU"); assert.equal(F.countryOf("Ocala, Florida").code, "US"); assert.equal(F.countryOf("Newcastle, New South Wales").code, "US"); });
test("CSV files read and write safely", () => { assert.equal(C.csvCell('=1+1"'), '"\'=1+1"""'); const l = I.readLeads(C.parseCsv('Company Name,Phone,City\n"Barns, Inc.",555,Ocala\n\n')).rows; assert.equal(l.length, 1); assert.equal(l[0].business, "Barns, Inc."); assert.equal(l[0].phone, "555"); assert.equal(I.readLeads(C.parseCsv("A Co\tOcala")).rows[0].city, "Ocala"); });
test("dates, web addresses and links", () => { assert.equal(F.addWorkingDays("2026-12-25", 3), "2026-12-30"); assert.equal(F.slugify("Docks & Seawalls!"), "docks-and-seawalls"); assert.equal(F.safeUrl("javascript:alert(1)"), ""); assert.equal(F.safeUrl("x.com"), "https://x.com/"); });
test("the offer never shows a price", () => assert.doesNotMatch(P.DELIVERABLES.join(), /\$/));
test("an agreement is only ready when nothing is missing", () => {
  const s = { ...S.DEFAULTS, accounts: [{ id: "a", name: "USD", details: "Bank: Test" }], signer_name: "Ada Test", signature: "M10 20L30 40 50 60" }, lead = { business: "Hill Barns", contact: "Sam Hill" }, pay = { price: 3500, deposit: 1000, split: false };
  const a = G.readAgreement(undefined, lead, s), miss = (o = {}, p = pay, st = s) => G.agreementMissing({ a: { ...a, ending: "30 days", ...o }, s: st, pay: p });
  assert.deepEqual(miss(), []); assert.deepEqual(miss({}, pay, { ...s, postal_address: "12 Test St\r\nLagos" }), []); assert.match(miss({ ending: " " })[0], /how the agreement ends/); assert.match(miss({ account: "gone" })[0], /account/); assert.equal(miss({ business: "", person: "", date: "x" }).length, 3); assert.match(miss({ person: "Tọlá" })[0], /ọ/);
  assert.match(miss({ other: "We can split the first month." })[0], /split/); assert.deepEqual(miss({ other: "We can split the first month." }, { ...pay, split: true }), []);
  const parts = G.agreementParts({ a, s, pay }); for (const t of P.TERMS) assert.ok(parts.terms.includes(t)); assert.doesNotMatch(JSON.stringify(parts), /1,000|2,500/); assert.ok(parts.ours.path); assert.equal(G.agreementParts({ a: { ...a, sign: "no" }, s, pay }).ours.path, "");
  assert.equal(G.isSignature('M1 2L3 4 5 6 7 8"/><script>'), false); assert.equal(G.isSignature(""), false);
});

const HEAD = ["query", "name", "type", "phone", "website", "city", "state", "state_code", "country_code", "full_name", "first_name", "title", "email", "email.emails_validator.status", "email.emails_validator.status_details", "rating", "reviews", "business_status", "verified", "location_link", "place_id"];
const out = (o: Record<string, string>) => HEAD.map((h) => o[h] ?? "");
const A1 = { query: "q", name: "Rafter P & Sons", type: "Home builder", phone: "+1 940-555-0100", website: "https://www.rafterp.com/?utm=1", city: "Azle", state: "Texas", state_code: "TX", country_code: "US", rating: "4.6", reviews: "20", business_status: "OPERATIONAL", verified: "TRUE", location_link: "https://www.google.com/maps/place/x", place_id: "p1" };
const LIST = [HEAD, out({ ...A1, email: "info@rafterp.com", "email.emails_validator.status": "RECEIVING" }), out({ ...A1, full_name: "Brad Pryor", first_name: "Brad", title: "owner", email: "BradP@rafterp.com", "email.emails_validator.status": "RECEIVING" }), out({ ...A1, full_name: "No Good", first_name: "No", title: "owner", email: "no@rafterp.com", "email.emails_validator.status": "INVALID" }),
  out({ name: "76020", type: "Postal code", place_id: "z" }), out({ name: "Gone Barns", business_status: "CLOSED_PERMANENTLY", place_id: "p2" }), out({ name: "Insured Homes", website: "http://insured.com", city: "Leeds", country_code: "GB", full_name: "Keith D", title: "owner", email: "keith@uhc.com", "email.emails_validator.status": "RECEIVING", place_id: "p3" }),
  out({ ...A1, name: "HL Homes", website: "http://hlhomes.com", phone: "", place_id: "p4", full_name: "Jimmy H", title: "business owner", email: "jimmy@hlhomes.com", "email.emails_validator.status": "UNKNOWN" }), out({ ...A1, name: "HL Homes", website: "http://hlhomes.com", phone: "", place_id: "p4", email: "hlhomes@gmail.com", "email.emails_validator.status": "RECEIVING" })];
test("an Outscraper file becomes clean leads, as Excel and as CSV", () => {
  const widths = HEAD.map(() => 10), book = XL.xlsx([{ name: "Notes", widths: [10], rows: [["Hello"]] }, { name: "All & more", widths, rows: LIST }]);
  for (const sheets of [B.readSheet(book), B.readSheet(new TextEncoder().encode(C.toCsv(LIST)))]) {
    const r = I.readBook(sheets); assert.deepEqual([r.rows.length, r.closed, r.notBusiness, r.repeats, r.outscraper], [3, 1, 1, 3, true]); const [a, k, h] = r.rows;
    assert.equal(a.business, "Rafter P & Sons"); assert.equal(a.email, "bradp@rafterp.com"); assert.equal(a.contact, "Brad Pryor"); assert.equal(a.city, "Azle, TX"); assert.deepEqual([a.info.reviews, a.info.rating, a.info.email_check, a.info.claimed], ["20", "4.6", "good", "yes"]);
    assert.equal(k.city, "Leeds, United Kingdom"); assert.equal(k.info.email_check, "other"); assert.equal(k.contact, ""); assert.ok(!I.emailOk(k)); assert.equal(h.email, "hlhomes@gmail.com"); assert.equal(h.contact, "Jimmy H");
  }
});
test("files that aren’t lists say so, and never become leads", () => { for (const x of [[0xd0, 0xcf, 1, 1], [0x25, 0x50, 0x44], [0x50, 0x4b, 3, 4, 9, 9], [...new TextEncoder().encode("<html>")], [65, 0, 66]]) assert.throws(() => B.readSheet(new Uint8Array(x)), B.SheetError); });
test("the score says what is missing", () => { const f = { contact: "Sam", email: "a@b.co", phone: "9405550100", website: "x.com", city: "Ocala", info: { reviews: "20", rating: "4.6" } }; assert.deepEqual(K.leadScore(f), { score: 100, missing: [] }); assert.deepEqual(K.leadScore({ ...f, email: "", contact: "", info: {} }), { score: 30, missing: ["email", "contact name", "review count"] }); assert.equal(K.leadScore({ ...f, info: { ...f.info, email_check: "bad" } }).score, 70); });
test("prompts carry the lead’s details and keep the two files apart", () => {
  const p = PR.gapPrompt({ business: "Cedar Barns", website: "cedar.com", city: "Ocala, FL", service: "pole barns", job: "A 40x60 pole barn usually costs $36,000 to $96,000. Extra words.", jobSource: "https://x.com/a" }, { your_name: "Ada", email: "a@b.co" });
  for (const w of [/Cedar Barns/, /screenshot/, /TWO separate PDF files/, /TEAM ONLY Cedar Barns/, /onepad\.site/, /<svg/, /\$36,000 to \$96,000\. The plan/, /nearby town/, /AI answers/, /Ada/]) assert.match(p, w);
  assert.doesNotMatch(p, /3,?500|undefined|Extra words/); const blank = PR.gapPrompt(); assert.doesNotMatch(blank, /undefined|3,?500/); assert.equal(blank.split("[").length, blank.split("]").length); assert.match(PR.nichePrompt(["Dock builders"]), /leave these out: Dock builders/);
});
test("the gap check PDF uses only fresh facts checked by a person", () => {
  const C0 = { lead: { ...lead, facts: { ...lead.facts, map_checked_on: "2026-12-26" } }, service: "pole barns", now };
  assert.match(CH.checkFacts(C0)[0], /Oak Co came up before you/); assert.deepEqual(CH.checkFacts({ ...C0, now: "2027-01-10" }), []); assert.deepEqual(CH.checkFacts({ ...C0, lead: { ...lead, facts: { ...lead.facts, map_result: "" } } }), []);
  const g: any = [{ title: "x" }]; assert.equal(CH.checkBlocked({ at: now, gaps: g }, now), ""); assert.ok(CH.checkBlocked({ at: "2026-12-01", gaps: g }, now)); assert.ok(CH.checkBlocked({ at: now, gaps: [] }, now)); assert.ok(M.needsPdf(t("email1"))); assert.ok(!M.needsPdf(t("email2")));
});
test("emails speak as the agency", () => {
  for (const x of [...P.TEMPLATES.flatMap((e) => [e.subject, e.body]), M.OPT_OUT]) assert.doesNotMatch(x, /\b(I|me|my|My|mine)\b/);
});
