import { Footer, Header } from "@/components/Site";
import { publicNiches, publicSettings } from "@/lib/site";
export const revalidate = 300;
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [s, niches] = await Promise.all([publicSettings(), publicNiches()]);
  return <div className="site"><Header />{children}<Footer s={s} niches={niches} /></div>;
}
