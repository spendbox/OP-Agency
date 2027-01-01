import { FirstCall } from "@/components/Call";
import { loadSettings } from "@/lib/auth";
import { claudeReady } from "@/lib/claude";
import { getLead, getPlays } from "@/lib/data";
import { today } from "@/lib/format";
export default async function Page({ params }: { params: Promise<{ id: string }> }) { const { lead, niche } = await getLead((await params).id); return <FirstCall key={lead.written?.first?.at ?? ""} ready={claudeReady()} lead={lead} niche={niche} s={await loadSettings()} items={await getPlays(lead.niche_id)} now={today()} />; }
