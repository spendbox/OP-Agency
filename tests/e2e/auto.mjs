// The automatic check, against a stand-in for Claude on port 4010. Start the app with
// ANTHROPIC_API_KEY=test ANTHROPIC_BASE_URL=http://127.0.0.1:4010
import assert from "node:assert/strict"; import http from "node:http"; import { createRequire } from "node:module"; import { createClient } from "@supabase/supabase-js";
const { chromium, devices } = createRequire("/opt/node22/lib/node_modules/")("playwright"), { SUPABASE_URL: url, SUPABASE_SECRET_KEY: sec } = process.env, B = "http://localhost:3000";
if (!/127\.0\.0\.1|localhost/.test(url)) throw new Error("Local database only");
const db = createClient(url, sec, { auth: { persistSession: false } }), ok = (t) => console.log("ok ", t), seen = []; let mode = "good", paused = false;
const usage = { input_tokens: 10000, output_tokens: 500, server_tool_use: { web_search_requests: 2 } };
const biz = (name, s, a, x) => ({ name, website: name ? `https://${name.toLowerCase().replace(/\W/g, "")}.com` : "", service_pages: s, area_pages: a, seen: x });
const fake = http.createServer((q, r) => { let t = ""; q.on("data", (d) => (t += d)); q.on("end", () => {
  const b = JSON.parse(t); seen.push(b); const send = (code, o) => setTimeout(() => { r.writeHead(code, { "content-type": "application/json" }); r.end(JSON.stringify(o)); }, 120);
  if (mode === "badkey") return send(401, { type: "error", error: { type: "authentication_error", message: "invalid x-api-key" } });
  const msg = (content, stop_reason) => send(200, { id: "msg_1", type: "message", role: "assistant", model: b.model, content, stop_reason, stop_sequence: null, usage });
  if (b.tools.some((x) => x.name === "save_findings")) {
    if (!paused) { paused = true; return msg([{ type: "text", text: "Looking" }], "pause_turn"); }
    return msg([{ type: "tool_use", id: "t1", name: "save_findings", input: { businesses: [biz("Auto Barns LLC", "No", "Unknown", "Opened autobarns.com and saw one services page."), biz("Oak Post Frame", "Yes", "Yes", "Opened /horse-barns and /ocala."), biz("Bluegrass Barns", "Yes", "Yes", "")], listing_problems: "Old phone on Yelp", listing_source: "" } }], "tool_use");
  }
  const i = seen.filter((x) => x.tools.length === 1).length;
  if (mode === "partial" && i % 5 === 0) return msg([], "refusal");
  msg([{ type: "text", text: i % 2 ? "Try Oak Post Frame, Inc. or Bluegrass Barns." : "Oak Post-Frame is well known.", citations: [{ type: "web_search_result_location", url: "https://www.yelp.com/x", title: "x", cited_text: "x", encrypted_index: "x" }] }], "end_turn");
}); }).listen(4010);
let br; try {
  await db.from("activities").delete().like("body", "Automatic check%"); await db.from("leads").delete().eq("business", "Auto Barns");
  const niche = (await db.from("niches").select("id").eq("slug", "pole-barn-builders").single()).data.id;
  const id = (await db.from("leads").insert({ business: "Auto Barns", city: "Ocala, Florida", niche_id: niche, website: "autobarns.com" }).select("id").single()).data.id;
  const anon = await fetch(`${B}/admin/leads/${id}/auto`, { method: "POST", redirect: "manual", headers: { origin: B } }); assert.equal(anon.status, 307); assert.equal(seen.length, 0); ok("a stranger can’t start a check");
  br = await chromium.launch(); const c = await br.newContext({ viewport: { width: 1280, height: 900 } }), p = await c.newPage();
  await p.goto(B + "/login"); await p.getByLabel("Email").fill("owner@example.com"); await p.getByLabel("Password").fill("a-long-test-password"); await p.getByRole("button").click(); await p.waitForURL("**/admin");
  assert.equal((await c.request.post(`${B}/admin/leads/${id}/auto`, { headers: { origin: "https://evil.example" }, data: {} })).status(), 403); ok("another website can’t start a check");
  await p.goto(`${B}/admin/leads/${id}/audit`); await p.getByRole("button", { name: "Run the check" }).dblclick(); await p.getByText("Done. This cost about").waitFor({ timeout: 40000 }); await p.getByText("Saved", { exact: true }).waitFor();
  const qs = seen.filter((b) => b.tools.length === 1); assert.equal(qs.length, 10); assert.equal(seen.length, 12); assert.ok(qs.every((b) => !JSON.stringify(b).includes("Auto Barns"))); ok("double click runs one check, and the questions never mention the client");
  const get = async () => (await db.from("leads").select("audit").eq("id", id).single()).data.audit; let a = await get();
  assert.deepEqual(a.biz.map((x) => x.name), ["Auto Barns", "Oak Post Frame", "Bluegrass Barns"]); assert.equal(a.ai.length, 10); assert.ok(a.ai.every((r) => r.engine === "Claude" && /^\d{4}-/.test(r.on) && !r.named[0] && r.named[1] && r.sources === "yelp.com")); assert.equal(a.ai.filter((r) => r.named[2]).length, 5); ok("competitors and AI answers are filled in from what was written");
  assert.equal(a.biz[0].servicePages, "No"); assert.equal(a.biz[0].areaPages, ""); assert.equal(a.biz[2].servicePages, ""); assert.equal(a.biz[0].listings, ""); assert.ok(a.biz.every((x) => x.ranks.every((r) => r === null) && x.reviews === "")); ok("nothing without a source is kept, and map points and reviews stay empty");
  assert.deepEqual(a.gaps.map((g) => g.title).filter(Boolean), ["No website page for each main service", "AI tools name your competitor more often"]); const log = (await db.from("activities").select("body").eq("lead_id", id).like("body", "Automatic%")).data; assert.equal(log.length, 1); assert.match(log[0].body, /finished\. Claude cost about \$0\.8/); ok("gaps are picked and the cost is recorded");
  await p.screenshot({ path: "tests/e2e/shots/auto.png" }); const m = await (await br.newContext({ ...devices["iPhone 14"], storageState: await c.storageState() })).newPage(); await m.goto(`${B}/admin/leads/${id}/audit`); assert.equal(await m.evaluate(() => { scrollTo(500, 0); return scrollX; }), 0); await m.screenshot({ path: "tests/e2e/shots/m-auto.png" });
  mode = "partial"; await p.getByLabel("Competitor 2").first().fill("My Choice Barns"); await p.getByLabel("Gap 1").fill("My own words"); await p.getByRole("button", { name: "Run the check" }).click(); await p.getByText(/2 of 11 parts didn’t finish/).waitFor({ timeout: 40000 }); await p.waitForTimeout(1500); a = await get(); assert.equal(a.biz[2].name, "My Choice Barns"); assert.equal(a.gaps[0].title, "My own words"); assert.equal(a.ai.length, 10); assert.ok(a.ai.every((r) => !r.named[2])); ok("a second run keeps typed words and reports what is missing");
  mode = "badkey"; await p.getByRole("button", { name: "Run the check" }).click(); await p.getByText(/Claude refused the key/).waitFor({ timeout: 40000 }); assert.equal((await get()).ai.length, 10); ok("a wrong key is explained and nothing is lost");
  await db.from("activities").insert(Array.from({ length: 20 }, () => ({ lead_id: id, kind: "system", body: "Automatic check finished." }))); const before = seen.length; await p.getByRole("button", { name: "Run the check" }).click(); await p.getByText(/which is the limit/).waitFor(); assert.equal(seen.length, before); ok("the daily limit stops spending");
  await db.from("leads").delete().eq("id", id); console.log("\nAutomatic check: all passed");
} finally { await br?.close(); fake.close(); fake.closeAllConnections(); }
