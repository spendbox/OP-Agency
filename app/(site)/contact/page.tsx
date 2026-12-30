import { publicNiches, publicSettings } from "@/lib/site";
import { TextPage } from "@/components/Text";
import { CheckForm } from "@/components/CheckForm";
export const metadata = { title: "Contact" };
export default async function Contact() {
  const [s, n] = await Promise.all([publicSettings(), publicNiches()]);
  return <TextPage title="Contact us">
    <p>Send your details and we’ll reply about your free map check.</p>
    {s.email && <p>Email: <a className="link" href={`mailto:${s.email}`}>{s.email}</a></p>}
    {s.phone && <p>Phone: <a className="link" href={`tel:${s.phone.replace(/[^+\d]/g, "")}`}>{s.phone}</a></p>}
    {s.booking_url && <p><a className="link" href={s.booking_url} rel="noopener" target="_blank">Book a call</a></p>}
    {s.postal_address && <p className="whitespace-pre-line">{s.postal_address}</p>}
    <div id="check" className="scroll-mt-20 rounded border border-line"><CheckForm niches={n.map(({ slug, name }) => ({ slug, name }))} /></div>
  </TextPage>;
}
