import { NextResponse } from "next/server";
import { proposalPrice } from "@/lib/settings";
import { loadSettings } from "@/lib/auth";
import { fullAudit } from "@/lib/audit";
import { getLead } from "@/lib/data";
import { auditPdf, pdfResponse, proposalPdf } from "@/lib/pdf";
export async function GET(_: Request, { params }: { params: Promise<{ id: string; kind: string }> }) {
  const { id, kind } = await params, { lead } = await getLead(id), s = await loadSettings(), a = fullAudit(lead.audit, [lead.business]);
  if (kind === "audit") return pdfResponse(await auditPdf(a, s), `${lead.business} audit`);
  if (kind === "proposal") return pdfResponse(await proposalPdf({ business: lead.business, contact: lead.contact, p: lead.proposal, gaps: a.gaps, ...proposalPrice(lead.proposal, s), split: lead.split_offered }, s), `${lead.business} proposal`);
  return new NextResponse("Not found", { status: 404 });
}
