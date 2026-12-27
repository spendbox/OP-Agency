import { AuditView } from "@/components/AuditView";
import { ProposalView, ReportView } from "@/components/DocViews";
import { AcceptBox } from "@/components/ProposalForms";
import { Logo } from "@/components/Site";
import { openShare } from "@/lib/share";
export const dynamic = "force-dynamic";
export const metadata = { title: "Private page", robots: { index: false, follow: false }, referrer: "same-origin" as const };
export default async function Shared({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params, d = await openShare(token, true);
  if (!d) return <main className="flex min-h-dvh items-center justify-center bg-land p-5"><div className="card max-w-md p-7"><Logo /><h1 className="mt-5 text-2xl">This link has stopped working</h1><p className="mt-2">It expired or was cancelled. Ask the person who sent it for a new one.</p></div></main>;
  return <div className="min-h-dvh bg-paper"><header className="border-b border-line bg-white"><div className="wrap flex h-16 items-center justify-between"><Logo /><a className="btn btn-quiet" href={`/r/${token}/pdf`}>Download PDF</a></div></header><main className={`wrap py-8 sm:py-12 ${d.kind === "proposal" ? "max-w-[800px]" : "max-w-[960px]"}`}>{d.kind === "audit" ? <AuditView a={d.a} /> : d.kind === "report" ? <ReportView x={d.x} /> : <><ProposalView x={d.x} /><AcceptBox token={token} done={d.accepted} /></>}</main>
    <footer className="wrap pb-10 text-sm whitespace-pre-line text-soft">{[d.who.agency_name, d.who.postal_address, d.who.email].filter(Boolean).join("\n")}</footer></div>;
}
