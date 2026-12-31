import { Call } from "@/components/Call";
import { loadSettings } from "@/lib/auth";
import { getLead, getPlays } from "@/lib/data";
import { today } from "@/lib/format";
export default async function Page({ params }: { params: Promise<{ id: string }> }) { const { lead, niche } = await getLead((await params).id); return <Call which="first" lead={lead} niche={niche} s={await loadSettings()} items={await getPlays(lead.niche_id)} now={today()} />; }
