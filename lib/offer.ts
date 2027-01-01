// The closing section of the gap check PDF: what the agency does each month. The prompt uses the same words, so both versions match.
// It follows DELIVERABLES and MONTHLY in lib/playbook.ts. No price, no promised ranking or sales. Add nothing here that isn't delivered.
export type OfferFor = { business: string; city: string; service: string; services?: string[]; towns?: string[]; job?: string; jobSource?: string };
export const SITE = "https://onepad.site";
export const townOf = (city: string) => city.split(",")[0].trim();
const list = (x: string[]) => (x.length < 2 ? x.join("") : `${x.slice(0, -1).join(", ")} and ${x.at(-1)}`);
export const firstSentence = (s = "") => s.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? s.trim();
export function offer(x: OfferFor) {
  const town = townOf(x.city) || "your town", pages = (x.services ?? []).slice(0, 3), towns = (x.towns ?? []).filter((t) => townOf(t).toLowerCase() !== town.toLowerCase()).slice(0, 2);
  const job = firstSentence(x.job);
  return {
    title: "What we’d do for you, month by month",
    intro: `When someone in ${town}, or a town nearby, looks for ${x.service || "what you do"}, they should find you on Google Maps, in Google search, and in the answers ChatGPT and other AI tools give. That is the whole job, and we do the work for you.`,
    first: [
      "Your Google profile rebuilt, with the right categories, every service, and your own job photos. Every review answered, and a simple way to ask customers for new ones.",
      `Five new pages on your website: ${pages.length ? `three for your main services, starting with ${list(pages)}` : "three for your main services"}, and two for ${towns.length ? list(towns) : "towns around you"}.`,
      "Your name, address and phone number corrected on the main directories, and five local or trade websites asked to list you.",
      "Clear answers on your website to the questions customers ask AI tools, so those tools have something to quote.",
      `A map of where you show up across ${town} and the area around it, before and after.`,
    ],
    every: [
      "Four new or improved pages, for the next service or town where you’re hard to find.",
      "Fresh photos and an update on your Google profile every week, and a reply to every new review.",
      "More local and trade websites asked to list you, starting with the ones AI tools already quote.",
      "The same map and the same customer questions checked again, and a 20-minute call to show you what moved.",
    ],
    why: "Other businesses keep adding reviews, photos and pages, so a one-time clean-up rarely holds. Working on it every month means the next town and the next service keep getting their turn.",
    worth: `${job ? `${job} ` : ""}The plan is for the extra jobs to more than cover the cost of the work${job ? ", and at that size it doesn’t take many" : ""}. Each new page, photo and review also stays there to help the next customer choose you.`,
    source: job && x.jobSource ? x.jobSource : "",
    safe: "You stay the owner of every account, and we never ask for a password.",
    ask: "Let’s go through this on a 15 minute call. Reply to the email this came with and tell us a time that suits you.",
  };
}
