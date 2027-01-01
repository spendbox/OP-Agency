import "server-only";
import { revalidatePath } from "next/cache";
import { staff } from "./auth";
import { claudeReady, why } from "./claude";
const no = (message: string, status = 400) => Response.json({ message }, { status });
/** True only when the button was pressed on this site, so no other website can start a job. */
export const sameSite = (req: Request) => { const from = req.headers.get("origin"); return !!from && URL.canParse(from) && new URL(from).host === (req.headers.get("x-forwarded-host") ?? req.headers.get("host")); };
/** Runs one Claude job for a lead: same-site only, one at a time, with a daily limit, and its cost in the lead's history.
 *  Sends spaces while it works, so the connection stays open. */
export async function claudeJob(req: Request, id: string, title: string, limit: number, work: () => Promise<{ done: string; cost: number; send: Record<string, unknown> }>) {
  const { db } = await staff();
  if (!sameSite(req)) return no("Not allowed.", 403);
  if (!claudeReady()) return no("Add ANTHROPIC_API_KEY in Vercel first.");
  const since = (ms: number) => new Date(Date.now() - ms).toISOString(), { data: recent, error } = await db.from("activities").select("lead_id,body,created_at").eq("kind", "system").like("body", `${title}%`).gte("created_at", since(864e5));
  if (error) return no("That didn’t start. Please try again.", 500);
  if (recent.length >= limit) return no(`That’s ${limit} in a day, which is the limit that protects the Claude bill. Try again tomorrow.`, 429);
  if (recent.some((r) => r.lead_id === id && r.body.endsWith("started.") && r.created_at > since(310_000))) return no("This is already running for this lead.", 409);
  const { data: row, error: e2 } = await db.from("activities").insert({ lead_id: id, kind: "system", body: `${title} started.` }).select("id").single(); if (e2) return no("That didn’t start. Please try again.", 500);
  const enc = new TextEncoder(), log = (body: string) => db.from("activities").update({ body: `${title} ${body}` }).eq("id", row.id);
  return new Response(new ReadableStream({
    async start(out) {
      const send = (s: string) => { try { out.enqueue(enc.encode(s)); } catch {} }, beat = setInterval(() => send(" "), 10_000); send(" ");
      try { const r = await work(); await log(`${r.done} Claude cost about $${r.cost.toFixed(2)}.`); revalidatePath("/admin", "layout"); send(JSON.stringify(r.send)); }
      catch (e) { const spent = (e as { cost?: number }).cost; console.error(`${title}:`, e instanceof Error ? `${e.name}: ${e.message.slice(0, 300)}` : "database"); await log(`didn’t finish.${spent ? ` Claude cost about $${spent.toFixed(2)}.` : ""}`); send(JSON.stringify({ message: why(e) })); }
      finally { clearInterval(beat); try { out.close(); } catch {} }
    },
  }), { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}
