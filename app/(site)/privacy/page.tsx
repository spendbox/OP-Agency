import { publicSettings } from "@/lib/site";
import { TextPage } from "@/components/Text";
export const metadata = { title: "Privacy" };
export default async function Privacy() {
  const s = await publicSettings();
  return <TextPage title="Privacy">
    <p>This page explains what {s.agency_name} collects and why.</p>
    <h2>What we collect</h2>
    <p>If you ask for a map check, we keep what you type in the form: your name, business, email, city, and your phone and website if you add them.</p>
    <p>We also keep public business details, such as a business name, phone number, website and Google reviews, for businesses we think we can help.</p>
    <p>To stop spam, we keep a scrambled version of the sender’s internet address for a short time.</p>
    <h2>How we use it</h2>
    <p>We use it to prepare your check, contact you about it, and do the work if you become a client. We don’t sell it.</p>
    <h2>Who stores it</h2>
    <p>Our website runs on Vercel and our records are stored with Supabase. Both process data for us. When we check how a business shows up, we may enter its name, city and website into map-checking and AI tools, such as ChatGPT and Claude. When you send the form, we email your details to our own Gmail inbox.</p>
    <h2>Cookies</h2>
    <p>The public website sets no advertising or tracking cookies.</p>
    <h2>Your choices</h2>
    <p>You can ask us to show, correct or delete your details, or to stop contacting you.{s.email && <> Write to <a className="link" href={`mailto:${s.email}`}>{s.email}</a>.</>} You can also reply “no” to any email from us.</p>
  </TextPage>;
}
