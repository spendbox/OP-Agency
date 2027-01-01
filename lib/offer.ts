// The closing section of the gap check PDF: what the agency does each month. The prompt uses the same words, so both versions match.
// It follows DELIVERABLES and MONTHLY in lib/playbook.ts. No price, no promised ranking or sales. Add nothing here that isn't delivered.
export type OfferFor = { business: string; city: string; service: string; services?: string[]; towns?: string[]; sites?: string[]; job?: string; jobSource?: string };
export const SITE = "https://onepad.site";
export const townOf = (city: string) => city.split(",")[0].trim();
/** One plain title for every check. The finding goes in the sentence under it. */
export const checkTitle = (business: string, city: string) => `How easy is it to find ${business}${townOf(city) ? ` in ${townOf(city)}` : ""}?`;
const list = (x: string[]) => (x.length < 2 ? x.join("") : `${x.slice(0, -1).join(", ")} and ${x.at(-1)}`);
export const firstSentence = (s = "") => s.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? s.trim();
export function offer(x: OfferFor) {
  const town = townOf(x.city) || "your town", pages = (x.services ?? []).slice(0, 3), towns = (x.towns ?? []).filter((t) => townOf(t).toLowerCase() !== town.toLowerCase()).slice(0, 2);
  const job = firstSentence(x.job);
  return {
    title: "What we would do for you",
    intro: `When someone in ${town}, or a town nearby, looks for ${x.service || "what you do"}, we want them to find you on Google Maps, in Google search and in AI answers such as ChatGPT. We do the work, and you approve it.`,
    first: [
      "We update your Google Business Profile: the right categories, every service you offer, and photos of your own jobs. We reply to every review, and give you a link to text to customers when a job is done.",
`We write five new pages for your website: ${pages.length > 2 ? `three about ${list(pages)}` : `three about your main services${pages.length ? `, starting with ${list(pages)}` : ""}`}, and ${towns.length > 1 ? `two about your work in ${list(towns)}` : towns.length ? `two about towns near you, starting with ${towns[0]}` : "two about the towns you work in"}.`,
      "We correct your name, address and phone number on the websites that show them, such as Apple Maps, Bing, Yelp and Facebook.",
      `We ask five other websites to add your business to their lists. ${x.sites?.length ? `We’d start with ${list(x.sites.slice(0, 2))}.` : "These are places customers look, such as the local chamber of commerce and directories for your trade."}`,
      "We add clear answers to your website for the questions customers ask, such as price, size and how long a job takes. Google and AI tools can then use them.",
      `We check where you come up on Google Maps in and around ${town} at the start, and again on day 30. You see both maps side by side.`,
    ],
    every: [
      "We write or improve four pages, for the services and towns where you are still hard to find.",
      "We add new job photos and a short update to your Google profile every week, and reply to every new review.",
      "We ask three to five more websites to add your business.",
      "We repeat the same map check and the same AI questions, then show you what changed on a 20 minute call.",
    ],
    why: "Other businesses keep adding reviews, photos and pages, so a one-time fix doesn’t last. Each month we move on to the next service and the next town.",
    worth: `${job ? `${job} ` : ""}The plan is for the extra jobs to more than cover the cost of the work${job ? ", and at that size it doesn’t take many" : ""}. The pages, photos and reviews stay yours.`,
    source: job && x.jobSource ? x.jobSource : "",
    safe: "You stay the owner of every account, and we never ask for a password.",
    ask: "Let’s go through this on a 15 minute call. Reply to the email this came with and tell us a time that suits you.",
  };
}
