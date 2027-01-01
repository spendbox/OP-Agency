import { staff } from "@/lib/auth";
import { getLead } from "@/lib/data";
import { today } from "@/lib/format";
import { DAILY_LIMIT, findGaps } from "@/lib/gaps";
import { claudeJob } from "@/lib/job";
export const maxDuration = 300;
/** Claude reads the website itself. Used when nobody has time to run the prompt. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { db } = await staff(), { lead, niche } = await getLead((await params).id);
  if (!lead.website && !lead.city) return Response.json({ message: "Add the website, or the city, under Overview first." }, { status: 400 });
  return claudeJob(req, lead.id, "Gap check", DAILY_LIMIT, async () => {
    const r = await findGaps({ business: lead.business, website: lead.website, city: lead.city, phone: lead.phone, service: lead.facts.service || niche?.content.service || "" }), research = { ...r, source: "web" as const, ok: "", at: today() };
    const { error } = await db.from("leads").update({ research }).eq("id", lead.id); if (error) throw error;
    return { done: `finished with ${r.gaps?.length ?? 0} gaps.`, cost: r.cost, send: { research } };
  });
}
