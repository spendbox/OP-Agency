import { GapCheck } from "@/components/GapCheck";
import { readAudit } from "@/lib/audit";
import { getLead } from "@/lib/data";
import { gapsReady } from "@/lib/gaps";
import { gapPrompt } from "@/lib/prompts";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { lead, niche } = await getLead((await params).id);
  return <GapCheck lead={lead} audit={readAudit(lead.audit)} ready={gapsReady()} prompt={gapPrompt({ ...lead, service: lead.facts.service || niche?.content.service || "" })} />;
}
