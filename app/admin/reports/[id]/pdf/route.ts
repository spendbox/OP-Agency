import { loadSettings } from "@/lib/auth";
import { getReport } from "@/lib/clients";
import { fullReport } from "@/lib/report";
import { pdfResponse, reportPdf } from "@/lib/pdf";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) { const { report, client, before } = await getReport((await params).id); return pdfResponse(await reportPdf({ title: report.title, business: client.business, before, d: fullReport(report, before) }, await loadSettings()), `${client.business} ${report.title}`); }
