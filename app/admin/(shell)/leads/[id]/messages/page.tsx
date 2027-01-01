import { LeadMessages } from "@/components/Messages";
import { loadSettings, staff } from "@/lib/auth";
import { checkBlocked } from "@/lib/check";
import { getLead, getPlays, must } from "@/lib/data";
import { outreachReady } from "@/lib/outreach";
import { today } from "@/lib/format";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, { lead, niche } = await getLead(id), { db } = await staff();
  const sent = must(await db.from("activities").select("body").eq("lead_id", id).eq("kind", "email")).map((x) => x.body as string);
  const s = await loadSettings(); return <LeadMessages noPdf={checkBlocked(lead.research ?? {}, today())} canSend={outreachReady(s)} lead={lead} niche={niche} s={s} now={today()} sent={sent} plays={await getPlays(lead.niche_id)} />;
}
