import Link from "next/link";
import { ReportEditor } from "@/components/ClientForms";
import { ReportView } from "@/components/DocViews";
import { Shares } from "@/components/Shares";
import { getReport } from "@/lib/clients";
import { getShares } from "@/lib/data";
import { today } from "@/lib/format";
import { checked } from "@/lib/audit";
import { fullReport } from "@/lib/report";
export default async function Page({ params }: { params: Promise<{ id: string; rid: string }> }) {
  const { rid } = await params, { report, client, before } = await getReport(rid), d = fullReport(report, before), left = before.size ** 2 - checked(before.biz[0].ranks);
  return <><Link href={`/admin/clients/${client.id}`} className="link inline-flex min-h-9 items-center text-sm">{client.business}</Link><h1 className="text-3xl">{report.title}</h1>{left > 0 && <p className="mt-3 rounded-lg bg-[#fff1c9] p-3">The first audit has {left} empty map points, so there is no full “before” to compare with. <Link className="link" href={`/admin/leads/${client.lead_id}/audit`}>Open the audit</Link></p>}
    <ReportEditor id={rid} client={client.id} title={report.title} before={before} initial={d} now={today()} /><div className="mt-6"><Shares kind="report" target={rid} shares={await getShares("report_id", rid, "report")} now={Date.now()} /></div><details className="card mt-6"><summary className="min-h-10 font-bold">What the client sees</summary><div className="mt-4"><ReportView x={{ title: report.title, business: client.business, before, d }} /></div></details></>;
}
