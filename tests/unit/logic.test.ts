import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
register("./resolve.mjs", import.meta.url);
const A = await import("../../lib/audit.ts"), M = await import("../../lib/messages.ts"), C = await import("../../lib/csv.ts"), F = await import("../../lib/format.ts"), S = await import("../../lib/settings.ts"), P = await import("../../lib/playbook.ts");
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
test("the map centre comes from the pin, and points are the right distance apart", () => {
  assert.deepEqual(A.parseLocation("https://www.google.com/maps/place/X/@29.1,-82.1,15z/data=!3m1!8m2!3d29.1872!4d-82.1401"), { lat: "29.1872", lng: "-82.1401" }); assert.deepEqual(A.parseLocation("29.5, -82.5"), { lat: "29.5", lng: "-82.5" }); assert.equal(A.parseLocation("https://maps.app.goo.gl/abc"), null);
  const c = A.pointAt(30, -82, 10, 5, 12), nw = A.pointAt(30, -82, 10, 5, 0); assert.equal(c.lat, 30); assert.equal(c.lng, -82); assert.ok(Math.abs((nw.lat - 30) * 69 - 10) < 0.01); assert.ok(nw.lng < -82); assert.ok(Math.abs((-82 - nw.lng) * 69.17 * Math.cos(Math.PI / 6) - 10) < 0.01);
});
test("ranks count correctly, and unchecked points never count", () => { assert.equal(A.topThree([1, 3, 4, 0, null]), 2); assert.equal(A.rankText(0), "20+"); assert.equal(A.rankTone(null), "none"); assert.ok(A.auditMissing(A.fullAudit({})).length > 4); });
test("suggested gaps only say what the audit shows", () => { const a = A.fullAudit({ size: 3 }, ["Me", "Rival"]); assert.deepEqual(A.suggestGaps(a), []); a.biz[0].ranks = Array(9).fill(8); a.biz[1].ranks = Array(9).fill(2); a.biz[1].reviews = "29"; a.biz[0].reviews = "17"; const g = A.suggestGaps(a); assert.equal(g.length, 2); assert.match(g[0].evidence, /9 of 9.*0 of 9/); });
test("CSV files read and write safely", () => { assert.equal(C.csvCell('=1+1"'), '"\'=1+1"""'); const l = C.rowsToLeads(C.parseCsv('Company Name,Phone,City\n"Barns, Inc.",555,Ocala\n\n')); assert.equal(l.length, 1); assert.equal(l[0].business, "Barns, Inc."); assert.equal(l[0].phone, "555"); assert.equal(C.rowsToLeads(C.parseCsv("A Co\tOcala"))[0].city, "Ocala"); });
test("dates, web addresses and links", () => { assert.equal(F.addWorkingDays("2026-12-25", 3), "2026-12-30"); assert.equal(F.slugify("Docks & Seawalls!"), "docks-and-seawalls"); assert.equal(F.safeUrl("javascript:alert(1)"), ""); assert.equal(F.safeUrl("x.com"), "https://x.com/"); });
test("the split never appears in an answer unless it was switched on", () => { for (const o of P.OBJECTIONS) assert.doesNotMatch(o.a, /deposit|balance|2,500|second payment|split/i); assert.doesNotMatch(P.DELIVERABLES.join(), /\$/); });
