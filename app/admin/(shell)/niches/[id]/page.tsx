import Link from "next/link";
import { notFound } from "next/navigation";
import { EditNiche, NicheButtons } from "@/components/NicheForms";
import { getNiches } from "@/lib/data";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, n = (await getNiches()).find((x) => x.id === id); if (!n) notFound();
  return <><Link href="/admin/niches" className="link inline-flex min-h-9 items-center text-sm">All niches</Link><div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl">{n.name}</h1><div className="flex flex-wrap gap-2">{n.published ? <a className="btn" href={`/${n.slug}`} target="_blank">See page</a> : <Link className="btn btn-quiet" href={`/admin/niches/${id}/preview`} target="_blank">Preview</Link>}<NicheButtons n={n} /></div></div><section className="card mt-5"><EditNiche key={n.slug} n={n} /></section></>;
}
