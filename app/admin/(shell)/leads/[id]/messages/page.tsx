import { LeadMessages } from "@/components/Messages";
import { loadSettings, staff } from "@/lib/auth";
import { getLead, getPlays, must } from "@/lib/data";
import { today } from "@/lib/format";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, { lead, niche } = await getLead(id), { db } = await staff();
  const sent = must(await db.from("activities").select("body").eq("lead_id", id).eq("kind", "email")).map((x) => x.body as string);
  return <LeadMessages lead={lead} niche={niche} s={await loadSettings()} now={today()} sent={sent} plays={await getPlays(lead.niche_id)} />;
}
