import Link from "next/link";
import { CheckForm } from "./CheckForm";
import { ExampleMap } from "./ExampleMap";
import type { PublicSettings } from "@/lib/site";
import { faqList } from "@/lib/settings";
import { lines, safeUrl } from "@/lib/format";
import type { Niche } from "@/lib/types";
type N = Pick<Niche, "slug" | "name" | "content">;

export function Logo({ light }: { light?: boolean }) {
  return <span className={`font-sign inline-flex items-center gap-2 text-[1.45rem] font-extrabold ${light ? "text-white" : "text-sign"}`}>
    <svg viewBox="0 0 30 30" className="size-7" aria-hidden="true"><rect width="30" height="30" rx="7" fill={light ? "#fff" : "#00603c"} />{[8, 15, 22].flatMap((y) => [8, 15, 22].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r={x === 15 && y === 15 ? 3.4 : 2} fill={x === 15 && y === 15 ? "#ffc72c" : light ? "#00603c" : "#fff"} />))}</svg>onepad</span>;
}
const DAYS: [string, string, string][] = [
  ["1", "We save your “before” map", "You add us as a manager on your Google profile. You stay the owner and we never ask for a password."],
  ["7", "Your Google profile is rebuilt", "Categories, services, description, hours and real photos. Every existing review gets a reply, and a review request is ready to send."],
  ["21", "Five new website pages", "Three for your main services and two for your main areas. You approve each one before it goes live."],
  ["28", "Your details match everywhere", "Listings corrected, local and trade websites asked to link to you, and clear answers added to the questions people ask AI tools."],
  ["30", "The same map, checked again", "We go through before and after with you on a video call."],
];

export function Landing({ s, niches, niche }: { s: PublicSettings; niches: N[]; niche?: N }) {
  const c = niche?.content ?? {}, service = c.service, faq = faqList(s.faq), services = lines(c.services), questions = lines(c.questions);
  const trade = niche?.name.toLowerCase(), source = safeUrl(c.job_source ?? "");
  const headline = niche ? c.headline || `Help more customers find your ${service ?? "business"}.` : s.headline;
  const intro = niche ? c.intro || `We help ${trade} show up when people nearby search on Google Maps and ask AI tools like ChatGPT.` : s.subhead;
  return (
    <main>
      <section className="relative overflow-hidden bg-land">
        <svg className="absolute inset-0 size-full" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M1050-20c-60 160 40 240-60 380s-60 230-20 380" fill="none" stroke="#b9dbe6" strokeWidth="70" /><g fill="none" stroke="#fff"><path d="M-20 520c260-60 380-20 620-90s380-190 640-170" strokeWidth="24" /><path d="M160-20l90 740M-20 170h1240M620-20l-70 740" strokeWidth="9" /></g></svg>
        <div className="wrap relative grid items-center gap-8 py-8 lg:grid-cols-[1.12fr_1fr] lg:gap-12 lg:py-16">
          <div>
            <div className="sign shadow-[0_18px_50px_-24px_rgba(0,66,41,.7)]"><div className="px-5 py-7 sm:px-8 sm:py-10">
              <h1 className="text-[2.35rem] sm:text-[3.4rem] lg:text-[3.7rem]">{headline}</h1>
              <p className="mt-5 max-w-[34rem] text-[1.06rem] text-white/95 sm:text-[1.15rem]">{intro}</p>
              <div className="mt-7 flex flex-wrap gap-3"><a href="#check" className="btn btn-go text-[1.05rem]">Get a free map check</a><a href="#how" className="btn border-white/70 bg-transparent hover:bg-sign-deep">See the 30 days</a></div>
            </div></div>
          </div>
          <ExampleMap service={service} />
        </div>
      </section>

      <section className="wrap py-14 sm:py-20">
        <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr] lg:gap-14">
          <h2 className="text-[1.95rem] sm:text-[2.5rem]">Your ranking changes with every mile.</h2>
          <div className="space-y-4 text-[1.06rem]">
            <p>Search from your own yard and you probably come up first. Search from two towns over and three other businesses may be ahead of you. The people there call them, and you never find out.</p>
            <p>We check from many places across your area, so you can see where customers find you and where they don’t. Then we do the work that helps you show up in more of them.</p>
          </div>
        </div>
        <dl className="mt-12 divide-y divide-line border-y border-line">
          {[["Google Maps", "We rebuild your Google profile, set up review requests and answer every review."], ["Your website", "We write a page for each main service and area, so Google can match you to what people search for."], ["AI answers", "We check what ChatGPT, Gemini and Perplexity say about your trade, then get you onto the websites they read."]].map(([a, b]) => (
            <div key={a} className="grid gap-1 py-6 sm:grid-cols-[15rem_1fr] sm:gap-8"><dt className="font-sign text-[1.45rem] font-extrabold text-sign">{a}</dt><dd className="max-w-[40rem] text-[1.04rem]">{b}</dd></div>))}
        </dl>
      </section>

      {niche ? (services.length > 0 || c.job_value || questions.length > 0) && (
        <section className="bg-paper py-14 sm:py-20"><div className="wrap grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div>{c.job_value && <><h2 className="text-[1.95rem] sm:text-[2.4rem]">What one more job is worth</h2><p className="mt-4 text-[1.06rem]">{c.job_value}</p>{source && <p className="hint mt-2">Typical price from <a className="link" href={source} rel="nofollow noopener" target="_blank">{new URL(source).hostname.replace("www.", "")}</a>. Yours may differ.</p>}</>}
            {services.length > 0 && <><h3 className="mt-8 text-xl">Work we can help you win</h3><ul className="mt-3 flex flex-wrap gap-2">{services.map((x) => <li key={x} className="rounded-lg border border-line bg-white px-3 py-1.5 font-semibold">{x}</li>)}</ul></>}</div>
          {questions.length > 0 && <div><h2 className="text-[1.95rem] sm:text-[2.4rem]">Questions your customers ask</h2><p className="mt-4 text-[1.06rem]">People type these into Google and ask them out loud to AI tools. We check who gets named.</p>
            <ul className="mt-5 space-y-3">{questions.map((q) => <li key={q} className="rounded-2xl rounded-bl-sm border border-line bg-white px-4 py-3 font-semibold">{q}</li>)}</ul></div>}
        </div></section>
      ) : niches.length > 0 && (
        <section className="bg-paper py-14 sm:py-20"><div className="wrap">
          <h2 className="text-[1.95rem] sm:text-[2.5rem]">Who we help</h2>
          <ul className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{niches.map((n) => <li key={n.slug}><Link href={`/${n.slug}`} className="sign block h-full transition hover:bg-sign-deep"><div className="flex h-full items-center justify-between gap-4 px-4 py-5"><span className="font-sign text-[1.35rem] leading-tight font-extrabold">{n.name}</span><svg viewBox="0 0 24 24" className="size-7 shrink-0" aria-hidden="true"><path d="M4 12h15M13 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="3.4" /></svg></div></Link></li>)}</ul>
        </div></section>
      )}

      <section id="how" className="wrap scroll-mt-20 py-14 sm:py-20">
        <h2 className="text-[1.95rem] sm:text-[2.5rem]">The first 30 days</h2>
        <p className="mt-3 max-w-[38rem] text-[1.06rem]">You know what gets done and by when. The clock starts once we have access to your Google profile.</p>
        <ol className="relative mt-9 space-y-7 before:absolute before:top-3 before:bottom-3 before:left-[27px] before:w-1.5 before:bg-line">
          {DAYS.map(([d, t, x]) => <li key={d} className="relative grid grid-cols-[60px_1fr] gap-4 sm:gap-7">
            <span className="font-sign flex h-[74px] flex-col items-center justify-center rounded-lg border-2 border-white bg-sign text-white outline-2 outline-sign"><span className="text-[.68rem] font-bold tracking-wide">DAY</span><span className="text-[1.75rem] leading-none font-extrabold">{d}</span></span>
            <div className="pt-1"><h3 className="text-[1.3rem]">{t}</h3><p className="mt-1.5 max-w-[42rem] text-soft">{x}</p></div></li>)}
        </ol>
      </section>

      <section id="check" className="scroll-mt-16 bg-sign text-white"><div className="wrap grid gap-8 py-14 lg:grid-cols-[1fr_1.15fr] lg:gap-14 lg:py-20">
        <div><h2 className="text-[2.1rem] sm:text-[2.8rem]">See where you show up. Free.</h2>
          <p className="mt-4 text-[1.08rem] text-white/95">Tell us about your business. We’ll check your main service from different places across your area and show you the map on a 15-minute call.</p>
          {s.booking_url && <p className="mt-5">Want to pick a time now? <a className="font-bold underline underline-offset-4" href={s.booking_url} rel="noopener" target="_blank">Book a call</a></p>}</div>
        <CheckForm niches={niches} slug={niche?.slug} />
      </div></section>

      {faq.length > 0 && <section className="wrap py-14 sm:py-20"><h2 className="text-[1.95rem] sm:text-[2.5rem]">Good questions</h2>
        <div className="mt-6 divide-y divide-line border-y border-line">{faq.map((f, i) => <details key={f.q} open={i === 0} className="group py-4"><summary className="flex min-h-11 list-none items-center justify-between gap-4 text-[1.12rem] font-bold [&::-webkit-details-marker]:hidden">{f.q}<span className="text-2xl text-sign transition group-open:rotate-45" aria-hidden="true">+</span></summary><p className="max-w-[46rem] pb-2 text-soft">{f.a}</p></details>)}</div></section>}
    </main>
  );
}
export function Header() {
  return <header className="sticky top-0 z-20 border-b border-line bg-white"><div className="wrap flex h-16 items-center justify-between gap-3"><Link href="/" aria-label="Onepad home"><Logo /></Link>
    <nav className="flex items-center gap-5 font-semibold"><Link href="/#how" className="hidden sm:block">How it works</Link><Link href="/about" className="hidden sm:block">About</Link><Link href="/contact" className="hidden sm:block">Contact</Link><a href="#check" className="btn btn-go">Free map check</a></nav></div></header>;
}
export function Footer({ s, niches }: { s: PublicSettings; niches: N[] }) {
  return <footer className="bg-ink text-white/90"><div className="wrap grid gap-8 py-12 sm:grid-cols-3">
    <div><Logo light /><p className="mt-3 text-sm whitespace-pre-line">{s.postal_address}</p>{s.email && <p className="mt-2 text-sm"><a className="underline" href={`mailto:${s.email}`}>{s.email}</a></p>}</div>
    <nav aria-label="Who we help" className="flex flex-col gap-1 text-sm">{niches.map((n) => <Link key={n.slug} href={`/${n.slug}`} className="py-1.5 hover:underline">{n.name}</Link>)}</nav>
    <nav aria-label="Company" className="flex flex-col gap-1 text-sm">{[["/about", "About"], ["/contact", "Contact"], ["/privacy", "Privacy"], ["/terms", "Terms"]].map(([h, t]) => <Link key={h} href={h} className="py-1.5 hover:underline">{t}</Link>)}<a className="py-1.5 hover:underline" href="https://support.google.com/business/answer/7353941" rel="noopener" target="_blank">Google’s notice on working with a third party</a></nav>
  </div></footer>;
}
