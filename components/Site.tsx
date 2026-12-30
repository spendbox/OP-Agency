import Link from "next/link";
import { CheckForm } from "./CheckForm";
import { WhoShows } from "./WhoShows";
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
  ["Day 28", "Business details corrected", "Listings fixed, local and trade websites asked to link to you, and clear answers written for the questions people ask AI tools."],
  ["Day 30", "Map checked again", "We compare the two maps with you on a video call."],
];
const WORK: [string, string, string[]][] = [
  ["Google Business Profile", "This is what people see on Google Maps. We run it for you.", ["Categories, services and photos", "Review requests", "A reply to every review"]],
  ["Your website", "Google needs a page to match to each search, so we write them.", ["A page for each main service", "A page for each main area", "Clear answers to common questions"]],
  ["Listings and links", "Your name, address and phone number should match wherever they appear.", ["Wrong details corrected", "Local and trade websites", "Links back to your site"]],
  ["AI tools", "More people now ask ChatGPT and similar tools who to hire.", ["What they say about your trade", "Which websites they read", "Work to get you onto them"]],
];

export function Landing({ s, niches, niche }: { s: PublicSettings; niches: N[]; niche?: N }) {
  const c = niche?.content ?? {}, service = c.service, faq = faqList(s.faq), services = lines(c.services), questions = lines(c.questions);
  const trade = niche?.name.toLowerCase(), source = safeUrl(c.job_source ?? "");
  const headline = niche ? c.headline || `Help more customers find your ${service ?? "business"}.` : s.headline;
  const intro = niche ? c.intro || `We help ${trade} show up when people nearby search on Google Maps and ask AI tools like ChatGPT.` : s.subhead;
  return (
    <main>
      <section className="wrap pt-10 pb-14 sm:pt-14 sm:pb-20">
        <div className="grid gap-x-16 gap-y-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-end">
          <div>{niche && <p className="mb-3 font-semibold text-sign">{niche.name}</p>}<h1 className="text-[2.35rem] leading-[1.08] sm:text-[3.5rem]">{headline}</h1></div>
          <div><p className="text-[1.1rem] text-soft">{intro}</p><p className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3"><a href="#check" className="btn min-h-12 px-5">Get a free map check</a><a href="#how" className="link">See what we do</a></p></div>
        </div>
        <div className="mt-8 sm:mt-10"><WhoShows service={service} /></div>
        <div className="mt-14 grid gap-x-16 gap-y-5 sm:mt-20 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <h2 className="text-[1.9rem] sm:text-[2.6rem]">Rank high in the towns around you, not just the one you’re in.</h2>
          <div className="space-y-4 text-[1.06rem] text-soft"><p>Google leans towards businesses close to the person searching. That’s why you can come first at your yard and tenth a few towns over, where someone else gets the call.</p><p className="text-ink">Distance isn’t the only thing Google looks at. We build up the rest: your profile, your reviews, pages for the towns you want, and links from local websites. That’s what makes it possible to rank high further out.</p></div>
        </div>
      </section>

      <div className="wrap">
        <section id="how" className="section scroll-mt-16">
          <h2 className="h2">What we do</h2>
          <div className="rows">{WORK.map(([t, x, list]) => <div key={t} className="grid gap-x-10 gap-y-3 sm:grid-cols-2"><div><h3 className="text-[1.2rem]">{t}</h3><p className="mt-1.5 text-soft">{x}</p></div><ul className="space-y-1">{list.map((l) => <li key={l}>{l}</li>)}</ul></div>)}</div>
        </section>

        {niche ? (services.length > 0 || c.job_value || questions.length > 0) && (
          <section className="section">
            <h2 className="h2">For {trade}</h2>
            <div className="rows">
              {c.job_value && <div><h3 className="text-[1.2rem]">What one more job is worth</h3><p className="mt-1.5 max-w-[40rem] text-soft">{c.job_value}</p>{source && <p className="hint mt-1.5">Typical price from <a className="link" href={source} rel="nofollow noopener" target="_blank">{new URL(source).hostname.replace("www.", "")}</a>. Yours may differ.</p>}</div>}
              {services.length > 0 && <div><h3 className="text-[1.2rem]">Work we can help you win</h3><p className="mt-1.5 text-soft">{services.join(", ")}.</p></div>}
              {questions.length > 0 && <div><h3 className="text-[1.2rem]">Questions we check for you</h3><p className="mt-1.5 max-w-[40rem] text-soft">People type these into Google and ask AI tools. We record which businesses get named.</p><ul className="mt-3 space-y-1">{questions.map((q) => <li key={q}>“{q}”</li>)}</ul></div>}
            </div>
          </section>
        ) : niches.length > 0 && (
          <section className="section">
            <h2 className="h2">Who we work with</h2>
            <ul className="rows">{niches.map((n) => <li key={n.slug} className="!py-0"><Link href={`/${n.slug}`} className="flex min-h-16 items-center justify-between gap-4 text-[1.2rem] font-semibold hover:text-sign">{n.name}<svg viewBox="0 0 20 20" className="size-5 shrink-0" aria-hidden="true"><path d="M3 10h13M11 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg></Link></li>)}</ul>
          </section>
        )}

        <section className="section">
          <div><h2 className="h2">The first 30 days</h2><p className="mt-3 text-soft">Counted from the day we have access to your Google profile.</p></div>
          <ol className="rows">{DAYS.map(([d, t, x]) => <li key={d} className="grid gap-x-10 gap-y-1 sm:grid-cols-[5rem_1fr]"><span className="text-soft tabular-nums">{d}</span><div><h3 className="text-[1.2rem]">{t}</h3><p className="mt-1.5 max-w-[38rem] text-soft">{x}</p></div></li>)}</ol>
        </section>
      </div>

      <section id="check" className="scroll-mt-16 border-y border-line bg-paper"><div className="wrap grid gap-10 py-14 sm:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:gap-20">
        <div><h2 className="h2">Get a free map check</h2>
          <p className="mt-4 text-soft">Tell us about your business. We’ll search for your main service from different points across your area, then show you the results on a <span className="whitespace-nowrap">15-minute</span> call.</p>
          <p className="mt-6 font-semibold">You’ll see</p><ul className="mt-2 space-y-1.5 text-soft"><li>Your own map, with your position at each point</li><li>Who comes up where you don’t</li><li>What to fix first</li></ul>
          {s.booking_url && <p className="mt-6">Want to pick a time now? <a className="link" href={s.booking_url} rel="noopener" target="_blank">Book a call</a></p>}</div>
        <CheckForm niches={niches} slug={niche?.slug} />
      </div></section>

      {faq.length > 0 && <div className="wrap"><section className="section !border-t-0"><h2 className="h2">Questions</h2>
        <div className="divide-y divide-line border-y border-line">{faq.map((f) => <details key={f.q} className="group"><summary className="flex min-h-15 list-none items-center justify-between gap-4 text-[1.08rem] font-semibold [&::-webkit-details-marker]:hidden">{f.q}<span className="text-xl font-normal text-soft transition group-open:rotate-45" aria-hidden="true">+</span></summary><p className="max-w-[42rem] pb-5 text-soft">{f.a}</p></details>)}</div></section></div>}
    </main>
  );
}
export function Header() {
  return <header className="sticky top-0 z-20 border-b border-line bg-white"><div className="wrap flex h-16 items-center justify-between gap-3"><Link href="/" aria-label="Onepad home"><Logo /></Link>
    <nav className="flex items-center gap-6 text-[.95rem] font-medium"><Link href="/#how" className="hidden sm:block">How it works</Link><Link href="/about" className="hidden sm:block">About</Link><Link href="/contact" className="hidden sm:block">Contact</Link><a href="#check" className="btn">Free map check</a></nav></div></header>;
}
export function Footer({ s, niches }: { s: PublicSettings; niches: N[] }) {
  return <footer className="border-t border-line text-soft"><div className="wrap grid gap-8 py-12 sm:grid-cols-3">
    <div><Logo /><p className="mt-3 text-sm whitespace-pre-line">{s.postal_address}</p>{s.email && <p className="mt-2 text-sm"><a className="underline" href={`mailto:${s.email}`}>{s.email}</a></p>}</div>
    <nav aria-label="Who we help" className="flex flex-col gap-1 text-sm">{niches.map((n) => <Link key={n.slug} href={`/${n.slug}`} className="py-1.5 hover:underline">{n.name}</Link>)}</nav>
    <nav aria-label="Company" className="flex flex-col gap-1 text-sm">{[["/about", "About"], ["/contact", "Contact"], ["/privacy", "Privacy"], ["/terms", "Terms"]].map(([h, t]) => <Link key={h} href={h} className="py-1.5 hover:underline">{t}</Link>)}<a className="py-1.5 hover:underline" href="https://support.google.com/business/answer/7353941" rel="noopener" target="_blank">Google’s notice on working with a third party</a></nav>
  </div></footer>;
}
