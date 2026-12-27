// Checks the database rules directly, as a visitor, a stranger, a member and an owner. Local database only.
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
const { SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: pub, SUPABASE_SECRET_KEY: sec } = process.env;
if (!/127\.0\.0\.1|localhost/.test(url)) throw new Error("Local database only");
const o = { auth: { persistSession: false } }, admin = createClient(url, sec, o), T = ["profiles", "settings", "niches", "leads", "activities", "clients", "tasks", "reports", "payments", "shares", "form_hits"];
const as = async (email, password) => { const c = createClient(url, pub, o); const { error } = await c.auth.signInWithPassword({ email, password }); if (error) throw error; return c; };
let n = 0; const stamp = Date.now(), pw = "correct-horse-1", mk = async (role) => { const email = `${role ?? "stranger"}-${stamp}-${++n}@example.com`; const { data, error } = await admin.auth.admin.createUser({ email, password: pw, email_confirm: true }); if (error) throw error; if (role) await admin.from("profiles").update({ role, active: true }).eq("id", data.user.id); return { email, id: data.user.id }; };
const base = await mk("owner"), m = await mk("member"), w = await mk("owner"), x = await mk(null), anon = createClient(url, pub, o), stranger = await as(x.email, pw), member = await as(m.email, pw), owner = await as(w.email, pw);
const { data: L } = await admin.from("leads").insert({ business: "Rules " + stamp, niche_id: null }).select("id").single();
for (const [who, c] of [["visitor", anon], ["stranger", stranger]]) for (const t of T) { const r = await c.from(t).select("*"); const own = who === "stranger" && t === "profiles"; assert.ok(r.error || r.data.length === (own ? 1 : 0), `${who} read ${t}`); }
for (const c of [anon, stranger]) { assert.ok((await c.from("leads").insert({ business: "x" })).error); assert.ok((await c.rpc("win_lead", { p_lead: L.id, p_tasks: [], p_split: false, p_price: 1, p_deposit: 1 })).error); }
await stranger.auth.updateUser({ data: { invited_role: "owner" } }); await stranger.from("profiles").update({ active: true, role: "owner" }).eq("id", x.id); assert.equal((await admin.from("profiles").select("active,role").eq("id", x.id).single()).data.active, false);
assert.ok((await member.from("leads").update({ stage: "won" }).eq("id", L.id)).error, "won without a client");
assert.ok((await member.rpc("win_lead", { p_lead: L.id, p_tasks: [{ title: "A", day: 1 }], p_split: true, p_price: 3500, p_deposit: 1000 })).error, "split not offered");
await member.from("leads").update({ split_offered: true }).eq("id", L.id);
const win = () => member.rpc("win_lead", { p_lead: L.id, p_tasks: [{ title: "A", day: 1 }, { title: "B", day: 2 }], p_split: true, p_price: 3500, p_deposit: 1000 }), [a, b] = await Promise.all([win(), win()]); assert.equal(a.error, null); assert.equal(a.data, b.data, "double click makes one client");
const pay = async () => (await owner.from("payments").select("*").eq("client_id", a.data).order("period")).data; let p = await pay(); assert.equal(p.length, 2); assert.equal(+p[0].amount, 1000); assert.equal(+p[1].amount, 2500); assert.equal(p[1].due_on, null);
assert.equal((await member.from("payments").select("*")).data.length, 0); assert.equal((await member.from("payments").update({ paid_on: "2026-01-01" }).eq("id", p[0].id).select()).data.length, 0); assert.ok((await member.from("payments").insert({ client_id: a.data, label: "x", period: "9", amount: 1 })).error);
assert.equal((await member.from("settings").update({ data: {} }).eq("id", 1).select()).data.length, 0); await member.from("profiles").update({ role: "owner" }).eq("id", m.id); assert.equal((await admin.from("profiles").select("role").eq("id", m.id).single()).data.role, "member");
const { data: ts } = await member.from("tasks").select("id").eq("client_id", a.data); await member.from("tasks").update({ done_on: "2026-12-27" }).eq("id", ts[0].id); assert.equal((await pay())[1].due_on, null); await member.from("tasks").update({ done_on: "2026-12-27" }).eq("id", ts[1].id); assert.ok((await pay())[1].due_on, "balance due after delivery"); await member.from("tasks").update({ done_on: null }).eq("id", ts[1].id); assert.equal((await pay())[1].due_on, null);
await admin.from("profiles").update({ active: false }).eq("id", m.id); assert.equal((await member.from("leads").select("id")).data.length, 0, "switched-off member still reads");
await admin.from("payments").delete().eq("client_id", a.data); await admin.from("clients").delete().eq("id", a.data); await admin.from("leads").delete().eq("id", L.id); for (const u of [m, w, x, base]) await admin.auth.admin.deleteUser(u.id);
console.log("Database rules: all checks passed");
