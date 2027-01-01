import { GapCheck } from "@/components/GapCheck";
import { readAudit } from "@/lib/audit";
import { loadSettings } from "@/lib/auth";
import { checkBlocked, checkInfo } from "@/lib/check";
import { claudeReady } from "@/lib/claude";
import { getLead } from "@/lib/data";
import { getFiles } from "@/lib/files";
import { today } from "@/lib/format";
import { gapPrompt } from "@/lib/prompts";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { lead, niche } = await getLead((await params).id), s = await loadSettings(), { service, job, jobSource } = checkInfo(lead, niche, s, today());
  return <GapCheck lead={lead} audit={readAudit(lead.audit)} ready={claudeReady()} files={await getFiles(lead.id, ["check", "team"])} service={service} now={today()} blocked={checkBlocked(lead.research ?? {}, today())} prompt={gapPrompt({ ...lead, service, job, jobSource }, s)} />;
}
