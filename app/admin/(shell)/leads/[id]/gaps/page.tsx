import { GapCheck } from "@/components/GapCheck";
import { readAudit } from "@/lib/audit";
import { loadSettings } from "@/lib/auth";
import { checkBlocked, checkInfo } from "@/lib/check";
import { getLead } from "@/lib/data";
import { today } from "@/lib/format";
import { gapsReady } from "@/lib/gaps";
import { gapPrompt } from "@/lib/prompts";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { lead, niche } = await getLead((await params).id), s = await loadSettings(), { service, job, jobSource } = checkInfo(lead, niche, s, today());
  return <GapCheck lead={lead} audit={readAudit(lead.audit)} ready={gapsReady()} blocked={checkBlocked(lead.research ?? {}, today())} prompt={gapPrompt({ ...lead, service, job, jobSource }, s)} />;
}
