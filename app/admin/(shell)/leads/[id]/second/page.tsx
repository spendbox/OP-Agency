import { SecondCall } from "@/components/Call";
import { loadSettings } from "@/lib/auth";
import { claudeReady } from "@/lib/claude";
import { getLead, getPlays } from "@/lib/data";
import { getFiles } from "@/lib/files";
import { today } from "@/lib/format";
export default async function Page({ params }: { params: Promise<{ id: string }> }) { const { lead, niche } = await getLead((await params).id); return <SecondCall key={lead.written?.second?.at ?? ""} ready={claudeReady()} files={await getFiles(lead.id, ["scan"])} lead={lead} niche={niche} s={await loadSettings()} items={await getPlays(lead.niche_id)} now={today()} />; }
