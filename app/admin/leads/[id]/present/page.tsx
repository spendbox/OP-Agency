import Link from "next/link";
import { Deck } from "@/components/Slides";
import { loadSettings } from "@/lib/auth";
import { auditMissing, fullAudit } from "@/lib/audit";
import { getLead } from "@/lib/data";
export const metadata = { title: "Presentation", robots: { index: false } };
export default async function Present({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, { lead } = await getLead(id), a = fullAudit(lead.audit), missing = auditMissing(a);
  if (missing.length) return <main className="flex min-h-dvh items-center justify-center bg-land p-5"><div className="card max-w-md p-6"><h1 className="text-2xl">Finish the audit first</h1><p className="mt-3">Still needed: {missing.join(", ")}.</p><Link className="btn mt-5" href={`/admin/leads/${id}/audit`}>Go to the audit</Link></div></main>;
  return <Deck id={id} a={a} price={(await loadSettings()).price} />;
}
