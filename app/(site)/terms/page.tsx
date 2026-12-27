import { publicSettings } from "@/lib/site";
import { TextPage } from "@/components/Text";
export const metadata = { title: "Terms" };
export default async function Terms() {
  const s = await publicSettings();
  return <TextPage title="Terms for using this website">
    <p>These terms cover this website. Work for clients is covered by a separate signed agreement.</p>
    <h2>The free map check</h2>
    <p>The free check shows where your business appeared when we looked, on that date. Search results change with place, time and device, so yours may look different. Asking for a check doesn’t commit you to anything.</p>
    <h2>No promised rankings</h2>
    <p>Google, OpenAI and other companies control their own results. We can’t promise a position, traffic or sales. {s.agency_name} is not part of or endorsed by any of them.</p>
    <h2>Examples</h2>
    <p>Maps marked “Example” use made-up businesses and numbers.</p>
    <h2>Using the site</h2>
    <p>Please don’t misuse the site or send false details through the form.</p>
  </TextPage>;
}
