import { staff } from "@/lib/auth";
import { uuid } from "@/lib/data";
import { askQuestion, autoReady, DAILY_LIMIT, research, why } from "@/lib/auto";
export const maxDuration = 300;
const no = (message: string, status = 400) => Response.json({ message }, { status });
/** Runs the automatic check and sends each finding back as soon as it is ready, one JSON object per line. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { db } = await staff(), id = uuid((await params).id);
  const from = req.headers.get("origin"), host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!from || new URL(from).host !== host) return no("Not allowed.", 403);
  if (!autoReady()) return no("Add ANTHROPIC_API_KEY in Vercel first.");
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>, s = (v: unknown, n = 160) => (typeof v === "string" ? v.trim().slice(0, n) : "");
  const { data: lead } = await db.from("leads").select("business,website,city").eq("id", id).maybeSingle();
  if (!lead) return no("That lead no longer exists.", 404);
  const keyword = s(b.keyword), city = lead.city || s(b.area), rivals = [0, 1].map((i) => s((b.rivals as unknown[] | undefined)?.[i]));
  const questions = (Array.isArray(b.questions) ? b.questions : []).map((q) => s(q, 300)).filter(Boolean).slice(0, 10);
  if (!keyword || !city) return no("Add the search words and the lead’s city first.");

  const since = (ms: number) => new Date(Date.now() - ms).toISOString(), log = () => db.from("activities");
  const { data: recent, error } = await log().select("lead_id,body,created_at").eq("kind", "system").like("body", "Automatic check%").gte("created_at", since(864e5));
  if (error) return no("That didn’t start. Please try again.", 500);
  if (recent.length >= DAILY_LIMIT) return no(`That’s ${DAILY_LIMIT} automatic checks in a day, which is the limit that protects your Claude bill. Try again tomorrow.`, 429);
  if (recent.some((r) => r.lead_id === id && r.body.endsWith("started.") && r.created_at > since(330_000))) return no("A check is already running for this lead.", 409);
  const { data: row, error: e2 } = await log().insert({ lead_id: id, kind: "system", body: "Automatic check started." }).select("id").single();
  if (e2) return no("That didn’t start. Please try again.", 500);

  const enc = new TextEncoder(), stop = AbortSignal.any([req.signal, AbortSignal.timeout(280_000)]);
  return new Response(new ReadableStream({
    async start(out) {
      let cost = 0, failed = 0, problem = ""; const send = (o: object) => { try { out.enqueue(enc.encode(JSON.stringify(o) + "\n")); } catch {} };
      const oops = (e: unknown, what: string) => { failed++; problem = why(e); console.error("Automatic check:", what, e instanceof Error ? `${e.name}: ${e.message.slice(0, 300)}` : ""); };
      const site = research({ business: lead.business, website: lead.website, city, keyword, rivals }, stop).then((r) => { cost += r.cost; send({ type: "site", sites: r.sites, listings: r.listings, source: r.source }); }).catch((e) => { oops(e, "websites"); send({ type: "miss", what: "The websites" }); });
      const queue = [...questions], worker = async () => { for (let q = queue.shift(); q; q = queue.shift()) { try { const r = await askQuestion(q, city, stop); cost += r.cost; send({ type: "answer", question: q, answer: r.answer, sources: r.sources }); } catch (e) { oops(e, "question"); send({ type: "miss", what: q }); } } };
      await Promise.all([site, ...Array.from({ length: 4 }, worker)]);
      const body = `Automatic check finished${failed ? `, ${failed} of ${questions.length + 1} parts missing` : ""}. Claude cost about $${cost.toFixed(2)}.`;
      await db.from("activities").update({ body }).eq("id", row.id);
      send({ type: "done", cost, failed, problem }); try { out.close(); } catch {}
    },
  }), { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}
