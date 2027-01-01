import { NextResponse } from "next/server";
import { proposalPrice } from "@/lib/settings";
import { loadSettings } from "@/lib/auth";
import { readAudit } from "@/lib/audit";
import { getLead } from "@/lib/data";
import { agreementMissing, readAgreement } from "@/lib/agreement";
import { checkBlocked, checkInfo } from "@/lib/check";
import { today } from "@/lib/format";
import { agreementPdf, checkPdf, pdfResponse, proposalPdf } from "@/lib/pdf";
export async function GET(_: Request, { params }: { params: Promise<{ id: string; kind: string }> }) {
  const { id, kind } = await params, { lead, niche } = await getLead(id), s = await loadSettings();
  if (kind === "proposal") return pdfResponse(await proposalPdf({ business: lead.business, contact: lead.contact, p: lead.proposal, gaps: readAudit(lead.audit).gaps, ...proposalPrice(lead.proposal, s), split: lead.split_offered }, s), `${lead.business} proposal`);
  if (kind === "agreement") {
    const x = { a: readAgreement(lead.proposal.agreement, lead, s), s, pay: { ...proposalPrice(lead.proposal, s), split: lead.split_offered } }, missing = agreementMissing(x);
    if (missing.length) return new NextResponse(`This agreement isn’t ready. ${missing.join(" ")}`, { status: 409, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    return pdfResponse(await agreementPdf(x), `${x.a.business} agreement`);
  }
  if (kind === "check") {
    const bad = checkBlocked(lead.research ?? {}, today()); if (bad) return new NextResponse(bad, { status: 409, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    return pdfResponse(await checkPdf(checkInfo(lead, niche, s, today())), `${lead.business} online check`);
  }
  return new NextResponse("Not found", { status: 404 });
}
