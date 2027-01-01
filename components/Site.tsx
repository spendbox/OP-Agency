import Link from "next/link";
import { CheckForm } from "./CheckForm";
import { CheckLink } from "./CheckLink";
import { Seen } from "./Seen";
import { WhoShows } from "./WhoShows";
import { WorkArt } from "./WorkArt";
import { WorldHero } from "./WorldHero";
import type { PublicSettings } from "@/lib/site";
import { faqList } from "@/lib/settings";
import { lines, safeUrl } from "@/lib/format";
import type { Niche } from "@/lib/types";
type N = Pick<Niche, "slug" | "name" | "content">;

export function Logo({ light }: { light?: boolean }) {
  return <span className={`inline-flex items-center gap-2 font-[Overpass_Variable] text-[1.45rem] font-extrabold ${light ? "text-white" : "text-sign"}`}>
    <svg viewBox="0 0 30 30" className="size-7" aria-hidden="true"><rect width="30" height="30" rx="7" fill={light ? "#fff" : "#00603c"} />{[8, 15, 22].flatMap((y) => [8, 15, 22].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r={x === 15 && y === 15 ? 3.4 : 2} fill={light ? "#00603c" : "#fff"} />))}</svg>onepad</span>;
}
const DAYS: [string, string, string][] = [
  ["Day 1", "Starting map saved", "You add us as a manager on your Google profile. You stay the owner, and we never ask for a password."],
  ["Day 7", "Google profile rebuilt", "Categories, services, description, hours and real photos. Every review gets a reply, and a review request is ready to send."],
  ["Day 21", "Five new pages on your website", "Three for your main services and two for your main areas. You approve each one before it goes live."],
  ["Day 28", "Business details corrected", "Listings fixed, other websites that customers use asked to add you, and clear answers written for the questions people ask AI tools."],
  ["Day 30", "Map checked again", "We compare the two maps with you on a video call."],
];
const WORK: [string, string, string[]][] = [
  ["Google Business Profile", "This is what people see on Google Maps. We run it for you.", ["Categories, services and photos", "Review requests", "A reply to every review"]],
  ["Your website", "Google needs a page to match to each search, so we write them.", ["A page for each main service", "A page for each main area", "Clear answers to common questions"]],
  ["Listings and links", "Your name, address and phone number should match wherever they appear.", ["Wrong details corrected", "Added to trade directories", "Added to local business lists"]],
  ["AI tools", "More people now ask ChatGPT and similar tools who to hire.", ["What they say about your trade", "Which websites they read", "Work to get you onto them"]],
];

const PLACES = [["us", "United States"], ["ca", "Canada"], ["uk", "United Kingdom"], ["au", "Australia"]];
const n = (i: number) => ({ "--i": i }) as React.CSSProperties;

export function Landing({ s, niches, niche }: { s: PublicSettings; niches: N[]; niche?: N }) {
  const c = niche?.content ?? {}, service = c.service, faq = faqList(s.faq), services = lines(c.services), questions = lines(c.questions);
  const trade = niche?.name.toLowerCase(), source = safeUrl(c.job_source ?? "");
  const headline = niche ? c.headline || `Help more customers find your ${service ?? "business"}.` : s.headline;
  const intro = niche ? c.intro || `We help ${trade} show up when people nearby search on Google Maps and ask AI tools like ChatGPT.` : s.subhead;
  return (
    <main>
      <WorldHero service={service}>
        {niche && <p className="mb-4 text-[.97rem] text-white/75"><Link href="/" className="underline underline-offset-4 hover:text-white">Home</Link><span aria-hidden="true"> / </span><span className="font-semibold text-accent">{niche.name}</span></p>}
        <h1 className="text-[2.6rem] leading-[1.05] sm:text-[3.7rem]">{headline}</h1>
        <p className="mt-5 max-w-[30rem] text-[1.12rem] text-white/85">{intro}</p>
        <p className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3"><a href="#check" className="btn min-h-13 px-6 text-[1.05rem]">Get a free map check</a><a href="#how" className="font-semibold underline underline-offset-4">See what we do</a></p>
      </WorldHero>

      {niche && (services.length > 0 || c.job_value || questions.length > 0) && (
        <section className="bg-you-pale"><div className="wrap band">
          <Seen><h2 className="big rise">For {trade}</h2></Seen>
          <Seen className="mt-10 grid gap-x-16 gap-y-10 md:grid-cols-2">
            <div className="space-y-9">
              {c.job_value && <div className="rise"><h3 className="text-[1.3rem]">What one more job is worth</h3><p className="mt-2 text-[#5a453b]">{c.job_value}</p>{source && <p className="hint mt-1.5">Typical price from <a className="link" href={source} rel="nofollow noopener" target="_blank">{new URL(source).hostname.replace("www.", "")}</a>. Yours may differ.</p>}</div>}
              {services.length > 0 && <div className="rise" style={n(1)}><h3 className="text-[1.3rem]">Work we can help you win</h3><p className="mt-2 text-[#5a453b]">{services.join(", ")}.</p></div>}
            </div>
            {questions.length > 0 && <div><h3 className="rise text-[1.3rem]">Questions we check for you</h3><p className="rise mt-2 text-[#5a453b]" style={n(1)}>People type these into Google and ask AI tools. We record which businesses get named.</p><ul className="mt-5 space-y-2.5">{questions.map((q, i) => <li key={q} className="rise rounded bg-white px-4 py-3 font-semibold" style={n(i + 2)}>{q}</li>)}</ul></div>}
          </Seen>
        </div></section>
      )}

      <section className="wrap band">
        <Seen className="grid gap-x-16 gap-y-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <h2 className="big rise">Rank high in the towns around you, not just the one you’re in.</h2>
          <div className="rise space-y-4 text-[1.06rem] text-soft" style={n(1)}><p>Google leans towards businesses close to the person searching. That’s why you can come first at your yard and tenth a few towns over, where someone else gets the call.</p><p className="text-ink">Distance isn’t the only thing Google looks at. We build up the rest: your profile, your reviews, pages for the towns you want, and links from local websites. That’s what makes it possible to rank high further out.</p></div>
        </Seen>
        <Seen className="rise mt-10 sm:mt-14"><WhoShows service={service} /></Seen>
      </section>

      <section id="how" className="scroll-mt-16 bg-[#dcefe3]"><div className="wrap band">
        <Seen><h2 className="big rise">What we do</h2></Seen>
        <div className="mt-10 grid gap-x-10 gap-y-14 md:grid-cols-2">{WORK.map(([t, x, list], i) => <Seen key={t}>
          <div className="rise" aria-hidden="true"><WorkArt n={i} services={services} question={questions[0] || "Who should I call near me?"} /></div>
          <h3 className="mt-6 text-[1.45rem]">{t}</h3><p className="mt-1.5 text-[#3c4f45]">{x}</p><ul className="mt-3 space-y-1">{list.map((l) => <li key={l} className="flex gap-3"><span className="mt-[.7em] h-0.5 w-3 shrink-0 bg-sign" />{l}</li>)}</ul></Seen>)}</div>
      </div></section>

      <section className="wrap band">
        <Seen><h2 className="big rise">The first 30 days</h2><p className="rise mt-3 text-[1.06rem] text-soft" style={n(1)}>Counted from the day we have access to your Google profile.</p></Seen>
        <Seen as="ol" className="days mt-12">{DAYS.map(([d, t, x], i) => <li key={d} style={n(i)}><i aria-hidden="true" /><p className="font-semibold text-you">{d}</p><h3 className="mt-1 text-[1.2rem]">{t}</h3><p className="mt-2 text-[.97rem] text-soft">{x}</p></li>)}</Seen>
      </section>

      {!niche && niches.length > 0 && (
        <section className="bg-you-pale"><div className="wrap band">
          <Seen><h2 className="big rise">Who we work with</h2></Seen>
          <Seen as="ul" className="mt-8 border-t border-[#efc2ab]">{niches.map((x, i) => <li key={x.slug} className="rise border-b border-[#efc2ab]" style={n(i + 1)}><a href={`/${x.slug}`} className="sweep">{x.name}<svg viewBox="0 0 24 24" className="size-7 shrink-0" aria-hidden="true"><path d="M3 12h17M14 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg></a></li>)}</Seen>
        </div></section>
      )}

      <section className="bg-sign text-white"><div className="wrap band">
        <Seen><h2 className="big rise">Where we work</h2><p className="rise mt-3 max-w-[36rem] text-[1.06rem] text-white/85" style={n(1)}>We work with local businesses in four countries.</p></Seen>
        <Seen as="ul" className="mt-10 grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">{PLACES.map(([k, name], i) => <li key={k} className="place" style={n(i)}><svg viewBox="0 0 240 200" className="h-auto w-full" aria-hidden="true"><use href={`/world.svg#o-${k}`} /></svg><p className="mt-4 text-[1.15rem] font-semibold sm:text-[1.35rem]">{name}</p></li>)}</Seen>
      </div></section>

      {faq.length > 0 && <section className="wrap band grid gap-8 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-16"><Seen><h2 className="big rise">Questions</h2></Seen>
        <Seen className="divide-y divide-line border-y border-line">{faq.map((f, i) => <details key={f.q} className="faq rise group" style={n(i)}><summary className="flex min-h-16 list-none items-center justify-between gap-4 text-[1.12rem] font-semibold [&::-webkit-details-marker]:hidden">{f.q}<span className="text-2xl font-normal text-you transition group-open:rotate-45" aria-hidden="true">+</span></summary><p className="max-w-[42rem] pb-6 text-soft">{f.a}</p></details>)}</Seen></section>}

      <section id="check" className="scroll-mt-16 bg-[#06281c] text-white"><div className="wrap band grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-20">
        <Seen><h2 className="big rise">Get a free map check</h2>
          <p className="rise mt-4 text-[1.06rem] text-white/85" style={n(1)}>Tell us about your business. We’ll search for your main service from different points across your area, then show you the results on a <span className="whitespace-nowrap">15-minute</span> call.</p>
          <p className="rise mt-8 font-semibold" style={n(2)}>You’ll see</p><ul className="mt-3 space-y-3">{["Your own map, with your position at each point", "Who comes up where you don’t", "What to fix first"].map((t, i) => <li key={t} className="rise flex items-start gap-3" style={n(i * 1.5 + 3)}><svg viewBox="0 0 20 20" className="mt-0.5 size-5 shrink-0" aria-hidden="true"><path className="tick" pathLength="1" d="M3 10.5l4.5 4.5L17 5" fill="none" stroke="#ff7d4d" strokeWidth="2.6" /></svg>{t}</li>)}</ul>
          {s.booking_url && <p className="mt-8">Want to pick a time now? <a className="font-semibold underline underline-offset-4" href={s.booking_url} rel="noopener" target="_blank">Book a call</a></p>}</Seen>
        <Seen className="rise text-ink"><CheckForm niches={niches} slug={niche?.slug} /></Seen>
      </div></section>
    </main>
  );
}
export function Header() {
  return <header className="sticky top-0 z-20 border-b border-line bg-white"><div className="wrap flex h-16 items-center justify-between gap-3"><Link href="/" aria-label="Onepad home"><Logo /></Link>
    <nav className="flex items-center gap-6 text-[.95rem] font-medium"><Link href="/#how" className="hidden sm:block">How it works</Link><Link href="/about" className="hidden sm:block">About</Link><Link href="/contact" className="hidden sm:block">Contact</Link><CheckLink /></nav></div></header>;
}
export function Footer({ s, niches }: { s: PublicSettings; niches: N[] }) {
  return <footer className="border-t border-white/15 bg-[#06281c] text-white/75"><div className="wrap grid gap-8 py-12 sm:grid-cols-3">
    <div><Logo light /><p className="mt-3 text-sm whitespace-pre-line">{s.postal_address}</p>{s.email && <p className="mt-2 text-sm"><a className="underline" href={`mailto:${s.email}`}>{s.email}</a></p>}</div>
    <nav aria-label="Who we help" className="flex flex-col gap-1 text-sm">{niches.map((n) => <a key={n.slug} href={`/${n.slug}`} className="py-1.5 hover:underline">{n.name}</a>)}</nav>
    <nav aria-label="Company" className="flex flex-col gap-1 text-sm">{[["/about", "About"], ["/contact", "Contact"], ["/privacy", "Privacy"], ["/terms", "Terms"]].map(([h, t]) => <Link key={h} href={h} className="py-1.5 hover:underline">{t}</Link>)}<a className="py-1.5 hover:underline" href="https://support.google.com/business/answer/7353941" rel="noopener" target="_blank">Google’s notice on working with a third party</a></nav>
  </div></footer>;
}
