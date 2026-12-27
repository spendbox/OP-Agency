import { AuditEditor } from "@/components/AuditEditor";
import { Shares } from "@/components/Shares";
import { getLead, getShares } from "@/lib/data";
import { autoReady } from "@/lib/auto";
import { fullAudit } from "@/lib/audit";
import { lines, today } from "@/lib/format";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, { lead, niche } = await getLead(id), svc = lead.discovery.service || lead.facts.service || niche?.content.service || "", who = niche?.name.toLowerCase() ?? "companies", c = lead.city || "my area";
  const miles = lead.discovery.distance?.match(/\d+/)?.[0];
  const audit = fullAudit(lead.audit, [lead.business, lead.facts.competitor1 ?? "", lead.facts.competitor2 ?? ""], svc, lead.facts.area || lead.city);
  if (!lead.audit?.radius && miles && Number(miles) >= 1 && Number(miles) <= 100) audit.radius = miles;
  const w = /^[A-Z][a-z]/.test(svc) ? svc[0].toLowerCase() + svc.slice(1) : svc;
  const questions = [...lines(niche?.content.questions).map((q) => q.replace(/near me|in my (area|county)/i, `in ${c}`)), `Who are the best ${who} in ${c}?`, `Who should I call for ${w} in ${c}?`, `Which ${who} in ${c} have the best reviews?`, `What is the usual price for ${w} in ${c}?`, `Who offers free quotes for ${w} in ${c}?`, `How do I choose between ${who} in ${c}?`, `Which local companies offer ${w} near ${c}?`, `Who is the most trusted for ${w} in ${c}?`, `Can you recommend a company for ${w} in ${c}?`, `Who can start ${w} soon in ${c}?`].slice(0, 10);
  return <><AuditEditor id={id} initial={audit} stage={lead.stage} now={today()} city={lead.city} questions={questions} auto={autoReady()} /><div className="mt-5"><Shares kind="audit" target={id} shares={await getShares("lead_id", id, "audit")} now={Date.now()} /></div></>;
}
