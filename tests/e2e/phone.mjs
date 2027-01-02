// Opens every admin page at phone size: nothing may run off the side, be too small to tap, or make an iPhone zoom in.
// Run after run.mjs, with the app on port 3000: node --env-file=.env.local tests/e2e/phone.mjs
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
const { chromium } = createRequire("/opt/node22/lib/node_modules/")("playwright"), B = "http://localhost:3000";
if (!/127\.0\.0\.1|localhost/.test(process.env.SUPABASE_URL)) throw new Error("Local database only");
const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } }), one = async (t) => (await db.from(t).select("id").limit(1).single()).data.id;
const { data: made } = await db.from("leads").insert({ business: "Phone Test Barns", phone: "(555) 010-0199", website: "https://example.com", city: "Azle, Texas", stage: "discovery_booked" }).select("id").single(), L = `/admin/leads/${made.id}`;
const br = await chromium.launch();
try {
  const [c, r, n] = await Promise.all(["clients", "reports", "niches"].map(one));
  const pages = ["/admin", "/admin/leads", "/admin/leads/new", L, ...["gaps", "messages", "call", "second", "proposal", "agreement"].map((x) => `${L}/${x}`), "/admin/messages", "/admin/playbook", "/admin/playbook/first", `/admin/playbook/industry/${n}`, "/admin/playbook/prompts", "/admin/niches", `/admin/niches/${n}`, "/admin/clients", `/admin/clients/${c}`, `/admin/clients/${c}/reports/${r}`, "/admin/sales", "/admin/settings"];
  const x = await br.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true }), p = await x.newPage(), bad = [];
  p.on("dialog", (d) => d.accept());
  await p.goto(`${B}/login`); await p.getByLabel("Email").fill("owner@example.com"); await p.getByLabel("Password").fill("a-long-test-password"); await p.getByRole("button").click(); await p.waitForURL("**/admin");
  const inView = (y) => y.evaluate((e) => { const b = e.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight && b.right <= innerWidth; }), snap = (n) => process.env.SHOT && p.screenshot({ path: `${process.env.SHOT}-${n}.png` });
  const look = (open) => {
    if (open) document.querySelectorAll("main details").forEach((d) => { d.open = true; });
    const seen = (e) => { const b = e.getBoundingClientRect(); return b.width > 1 && b.height > 1 && getComputedStyle(e).visibility !== "hidden"; }, out = [];
    if (document.documentElement.scrollWidth > innerWidth) out.push(`page is ${document.documentElement.scrollWidth} wide`);
    for (const e of document.querySelectorAll("a, button, input, select, textarea, summary")) {
      const t = (["checkbox", "radio", "file"].includes(e.type) && e.closest("label")) || e; if (!seen(t) || (e.tagName === "A" && getComputedStyle(e).display === "inline")) continue;
      const b = t.getBoundingClientRect(), name = (e.innerText || e.getAttribute("aria-label") || e.name || e.type || "").trim().slice(0, 30);
      if (b.height < 43 || b.width < 40) out.push(`“${name}” is ${Math.round(b.width)} by ${Math.round(b.height)}`);
      if (e.matches("select, textarea, input:not([type=checkbox], [type=radio], [type=file])") && parseFloat(getComputedStyle(e).fontSize) < 16) out.push(`“${name}” has small letters`);
    }
    return [...new Set(out)];
  };
  const todo = [...pages]; await Promise.all([0, 1, 2].map(async () => { const q = await x.newPage(); for (let h; (h = todo.shift()); ) { await q.goto(B + h, { waitUntil: "networkidle" }); for (const open of [false, true]) bad.push(...(await q.evaluate(look, open)).map((y) => `${h}: ${y}`)); } }));
  assert.deepEqual([...new Set(bad)], []);
  // The menu opens from the three lines, holds every page, and closes after use.
  const lines = p.getByRole("button", { name: "Menu", exact: true }), menu = p.getByRole("dialog", { name: "Menu" }); await lines.click(); await p.waitForTimeout(300);
  for (const t of ["Today", "Leads", "Messages", "Playbook", "Niches", "Clients", "Sales", "Settings"]) assert(await inView(menu.getByRole("link", { name: t, exact: true })), `${t} is in the menu`); assert(await inView(menu.getByRole("button", { name: "Log out" }))); assert.deepEqual(await p.evaluate(look, false), []); await snap("menu");
  await menu.getByRole("button", { name: "Close menu" }).click(); await menu.waitFor({ state: "hidden" }); await lines.click(); await menu.getByRole("link", { name: "Niches", exact: true }).click(); await p.waitForURL("**/admin/niches"); await menu.waitFor({ state: "hidden" });
  await p.evaluate(() => scrollTo(0, 2000)); assert(await inView(lines), "the menu button stays on the screen");
  // On a call, Next stays on the screen, and an answer opens under the button that was tapped.
  await p.goto(`${B}${L}/call`, { waitUntil: "networkidle" }); const next = p.getByRole("button", { name: "Next", exact: true }), card = p.getByRole("region", { name: "Call script" });
  await card.evaluate((e) => e.scrollIntoView({ block: "start", behavior: "instant" })); assert(await inView(next), "Next is on the screen"); const first = await card.locator("span").first().innerText(); await next.click(); await card.getByText("Question 1 of").waitFor(); assert.notEqual(await card.locator("span").first().innerText(), first);
  assert.equal(await p.evaluate(() => document.activeElement?.id === "ans"), false, "the keyboard must not open by itself"); await p.getByLabel("Go to a step").selectOption("0"); assert.equal(await card.locator("span").first().innerText(), first);
  const say = p.locator("section", { has: p.getByRole("heading", { name: "If they say…" }) }).last().locator("button[aria-expanded]").first(); await say.click(); const gap = await say.evaluate((e) => e.nextElementSibling.getBoundingClientRect().top - e.getBoundingClientRect().bottom); assert(gap >= 0 && gap < 30, `the answer is ${gap}px below its button`);
  // Everything that waits says so: the pressed button or link, the bar at the top, and the page that is coming.
  const busy = () => p.evaluate(() => document.documentElement.hasAttribute("data-busy")), slow = async (r) => { await new Promise((z) => setTimeout(z, 900)); await r.continue(); }, rests = async (what) => { for (let k = 0; await busy(); k++) { assert(k < 60, `${what}: still says loading`); await p.waitForTimeout(100); } assert.equal(await p.locator("[data-load]").count(), 0, `${what}: a spinner was left behind`); };
  await p.goto(`${B}${L}`, { waitUntil: "networkidle" }); assert.equal(await busy(), false); await p.route("**/*", slow);
  await p.getByLabel("Note about Phone Test Barns").fill("Called them"); await p.getByRole("button", { name: "Save note" }).click(); await p.locator("button[data-load]", { hasText: "Save note" }).waitFor(); assert.equal(await p.locator("[data-load]").count(), 1, "only the pressed button spins"); assert(await busy()); await snap("saving"); await p.getByText("Called them").waitFor(); await rests("note");
  await p.getByLabel("Stage").selectOption("contacted"); await p.locator("select[data-load]").waitFor(); await rests("stage");
  const gets = p.waitForEvent("download"); await p.goto(`${B}${L}/proposal`); await p.getByRole("link", { name: "Download PDF" }).click(); await p.locator("a[data-load]", { hasText: "Download PDF" }).waitFor(); await snap("file"); assert.equal((await gets).suggestedFilename(), "Phone-Test-Barns-proposal.pdf"); await rests("file");
  await lines.click(); await menu.getByRole("link", { name: "Sales", exact: true }).click(); await Promise.any([p.getByRole("status").filter({ hasText: "Loading" }).waitFor({ timeout: 5000 }), p.waitForFunction(() => document.documentElement.hasAttribute("data-busy"), null, { timeout: 5000 })]); await snap("page"); await p.waitForURL("**/admin/sales"); await p.getByRole("heading", { name: "Sales", level: 1 }).waitFor(); await rests("page"); await p.unroute("**/*");
  for (const width of [320, 360, 390]) { await p.setViewportSize({ width, height: 740 }); await p.goto(`${B}/`); const wide = await p.evaluate(() => document.documentElement.scrollWidth); assert(wide <= width, `the home page is ${wide} wide on a ${width} phone`); await snap(`w${width}`); }
  await lines.click(); await snap("site"); await menu.getByRole("link", { name: "About" }).click(); await p.waitForURL("**/about"); await menu.waitFor({ state: "hidden" });
  console.log(`Phone checks passed on ${pages.length} pages`);
} finally { await br.close(); await db.from("leads").delete().eq("id", made.id); }
