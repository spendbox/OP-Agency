import { publicSettings } from "@/lib/site";
import { TextPage } from "@/components/Text";
import { lines } from "@/lib/format";
export const metadata = { title: "About" };
export default async function About() {
  const s = await publicSettings();
  return <TextPage title="About Onepad">
    {lines(s.about).map((p, i) => <p key={i}>{p}</p>)}
    <p>Onepad helps local businesses get found when people nearby search on Google, on Google Maps and on AI tools like ChatGPT. We’re starting with builders in the United States.</p>
    <p>We’re based in Nigeria and hold calls in your business hours.</p>
    <h2>How we work</h2>
    <p>You stay the owner of every account. We never ask for a password, and we never pay for reviews.</p>
    <p>We don’t promise a position on Google, because nobody can. We promise the work, the dates, and the same map every month so you can see whether it is moving.</p>
    {s.your_name && <p className="font-semibold">{s.your_name}, {s.agency_name}</p>}
    <p><a className="btn btn-go" href="/#check">Get a free map check</a></p>
  </TextPage>;
}
