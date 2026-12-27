import { auditPdf, pdfResponse, proposalPdf, reportPdf } from "@/lib/pdf";
import { openShare } from "@/lib/share";
export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const d = await openShare((await params).token); if (!d) return new Response("This link has stopped working.", { status: 404 });
  return d.kind === "audit" ? pdfResponse(await auditPdf(d.a, d.who), `${d.a.biz[0].name} audit`) : d.kind === "proposal" ? pdfResponse(await proposalPdf(d.x, d.who), `${d.x.business} proposal`) : pdfResponse(await reportPdf(d.x, d.who), `${d.x.business} ${d.x.title}`);
}
