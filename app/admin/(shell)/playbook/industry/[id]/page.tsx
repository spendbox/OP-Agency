import Link from "next/link";
import { notFound } from "next/navigation";
import { IndustryForm } from "@/components/Playbook";
import { getNiches } from "@/lib/data";
import { STAGE_INFO, STAGE_KEYS } from "@/lib/script";
import { safeUrl } from "@/lib/format";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, n = (await getNiches()).find((x) => x.id === id); if (!n) notFound(); const proof = safeUrl(n.sales.source ?? "");
  return <><Link href="/admin/playbook" className="link inline-flex min-h-9 items-center text-sm">Playbook</Link><div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl">{n.name}</h1><div className="flex flex-wrap gap-2">{proof && <a className="btn btn-quiet" href={proof} target="_blank" rel="noopener noreferrer">See the proof</a>}<Link className="btn btn-quiet" href={`/admin/niches/${id}`}>Website page</Link></div></div>
    <nav aria-label="Its playbook" className="mt-4 mb-5 flex flex-wrap gap-2">{STAGE_KEYS.map((k) => <Link key={k} className="btn btn-quiet" href={`/admin/playbook/${k}?i=${id}`}>{STAGE_INFO[k][0]}</Link>)}</nav><IndustryForm key={id} id={id} name={n.name} start={n.sales} /></>;
}
