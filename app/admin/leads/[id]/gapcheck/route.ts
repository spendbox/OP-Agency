import { revalidatePath } from "next/cache";
import { staff } from "@/lib/auth";
import { getLead } from "@/lib/data";
import { today } from "@/lib/format";
import { DAILY_LIMIT, findGaps, gapsReady, why } from "@/lib/gaps";
export const maxDuration = 300;
const no = (message: string, status = 400) => Response.json({ message }, { status });
/** Runs the gap check for one lead and saves it. Sends spaces while it works, so the connection stays open. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { db } = await staff(), { lead, niche } = await getLead((await params).id), id = lead.id;
  const from = req.headers.get("origin"), at = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!from || new URL(from).host !== at) return no("Not allowed.", 403);
  if (!gapsReady()) return no("Add ANTHROPIC_API_KEY in Vercel first.");
  if (!lead.website && !lead.city) return no("Add the website, or the city, under Overview first.");
  const since = (ms: number) => new Date(Date.now() - ms).toISOString();
  const { data: recent, error } = await db.from("activities").select("lead_id,body,created_at").eq("kind", "system").like("body", "Gap check%").gte("created_at", since(864e5));
  if (error) return no("That didn’t start. Please try again.", 500);
  if (recent.length >= DAILY_LIMIT) return no(`That’s ${DAILY_LIMIT} gap checks in a day, which is the limit that protects the Claude bill. Try again tomorrow.`, 429);
  if (recent.some((r) => r.lead_id === id && r.body.endsWith("started.") && r.created_at > since(310_000))) return no("A check is already running for this lead.", 409);
  const { data: row, error: e2 } = await db.from("activities").insert({ lead_id: id, kind: "system", body: "Gap check started." }).select("id").single();
  if (e2) return no("That didn’t start. Please try again.", 500);
  const enc = new TextEncoder(), log = (body: string) => db.from("activities").update({ body }).eq("id", row.id);
  return new Response(new ReadableStream({
    async start(out) {
      const send = (s: string) => { try { out.enqueue(enc.encode(s)); } catch {} }, beat = setInterval(() => send(" "), 10_000); send(" ");
      try {
        const r = await findGaps({ business: lead.business, website: lead.website, city: lead.city, phone: lead.phone, service: lead.facts.service || niche?.content.service || "" }), research = { ...r, at: today() };
        const { error: e3 } = await db.from("leads").update({ research }).eq("id", id);
        await log(`Gap check finished with ${r.gaps?.length ?? 0} gaps. Claude cost about $${r.cost.toFixed(2)}.`); if (e3) throw e3;
        revalidatePath("/admin", "layout"); send(JSON.stringify({ research }));
      } catch (e) {
        const spent = (e as { cost?: number }).cost; console.error("Gap check:", e instanceof Error ? `${e.name}: ${e.message.slice(0, 300)}` : "database");
        await log(`Gap check didn’t finish.${spent ? ` Claude cost about $${spent.toFixed(2)}.` : ""}`); send(JSON.stringify({ message: why(e) }));
      } finally { clearInterval(beat); try { out.close(); } catch {} }
    },
  }), { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}
