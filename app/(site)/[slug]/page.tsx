import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Landing } from "@/components/Site";
import { publicNiches, publicSettings } from "@/lib/site";
type P = { params: Promise<{ slug: string }> };
export async function generateStaticParams() { return (await publicNiches()).map((n) => ({ slug: n.slug })); }
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params, n = (await publicNiches()).find((x) => x.slug === slug);
  return n ? { title: `Google Maps and AI search help for ${n.name.toLowerCase()}`, description: n.content.intro?.slice(0, 200), alternates: { canonical: `/${slug}` } } : {};
}
export default async function NichePage({ params }: P) {
  const { slug } = await params, [s, niches] = await Promise.all([publicSettings(), publicNiches()]), niche = niches.find((n) => n.slug === slug);
  if (!niche) notFound();
  return <Landing s={s} niches={niches} niche={niche} />;
}
