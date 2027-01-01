import { offer, SITE } from "./offer";
// Prompts to paste into ChatGPT or Claude. Kept in one place so the Playbook page and each lead show the same words.
const RULES = `Rules
- Search the web for every fact. Never answer from memory.
- Put the link and today’s date beside every number.
- If something can’t be checked, write “Not checked”. Never estimate or fill a space with a guess.
- Use plain words and short sentences.`;
export const nichePrompt = (known: string[] = []) => `Help choose industries for a marketing agency. The agency helps local businesses show up on Google Maps and in AI answers. It charges one price of $3,500 a month for each business, and starts in the United States.

Find 10 industries worth selling to. Look beyond the obvious ones: plumbers, roofers, dentists, lawyers, pool builders, remodelers and custom home builders already have many agencies.${known.length ? `\n\nAlready decided, so leave these out: ${known.join(", ")}.` : ""}

Check each industry against five tests
1. Job value. Find the average price of one job. Pass: one job brings the business about $1,750 in profit or more. Show how the profit was worked out.
2. Agencies. Search “[industry] marketing agency” and “[industry] SEO”. Pass: no more than one agency that serves only that industry. Name the agencies found.
3. Google Maps. Search the industry in two mid-size US cities. Pass: a typical business has under 30 reviews. If Google Maps can’t be opened, write “Not checked”.
4. Searches. Pass: 1,000 searches a month or more in the US across the main phrases. List the five phrases to put into Google Keyword Planner. Give numbers only if a page shows them.
5. Supply. Pass: at least 200 independent businesses in the US. Name a directory or trade association that shows it.

Also answer for each
- Do customers search online when they need it, or does the work come from tenders and builders?
- Is the work steady all year?
- Is one owner able to say yes without a committee?

${RULES}

Answer with
1. One table: industry, job value, agencies, reviews, searches, supply, tests passed, tests not checked.
2. The best three, with two sentences on why, and the strongest reason not to choose each one.
3. The exact words to search in Outscraper for each of the three, and five states to start in.
4. A list of everything that still needs a person to check.`;
export const LOGO_SVG = `<svg viewBox="0 0 30 30" width="30" height="30"><rect width="30" height="30" rx="7" fill="#00603c"/><g fill="#fff"><circle cx="8" cy="8" r="2"/><circle cx="15" cy="8" r="2"/><circle cx="22" cy="8" r="2"/><circle cx="8" cy="15" r="2"/><circle cx="15" cy="15" r="3.4"/><circle cx="22" cy="15" r="2"/><circle cx="8" cy="22" r="2"/><circle cx="15" cy="22" r="2"/><circle cx="22" cy="22" r="2"/></g></svg>`;
export type GapLead = { business: string; website: string; city: string; phone: string; service: string; job: string; jobSource: string };
export type Sender = { your_name: string; email: string; phone: string };
/** Makes two files: one to attach to the first email, and one only the team reads. */
export const gapPrompt = (l: Partial<GapLead> = {}, me: Partial<Sender> = {}) => {
  const known = !!l.business, city = l.city || "[city], [state]", service = l.service || "[main service]";
  const o = offer({ business: l.business || "[name]", city, service, services: ["[service 1]", "[service 2]", "[service 3]"], towns: ["[nearby town 1]", "[nearby town 2]"], job: l.job || (known ? "" : "[The usual price of one job, with its link.]"), jobSource: l.jobSource });
  return `You are preparing a short check for Onepad (${SITE}), an agency that helps local businesses get found on Google Maps, in Google search and in AI answers, in their own town and the towns around it. Find out how easy it is for customers to find the business below, then make TWO separate PDF files. File 1 goes to the owner as an email attachment before the first call. File 2 is for the Onepad team only.

Business: ${l.business || "[name]"}
Website: ${l.website || (known ? "not known, so search for it" : "[website]")}
City and state: ${city}
Phone: ${l.phone || (known ? "not known" : "[phone]")}
Main service: ${service}

STEP 1. LOOK
1. Their website, on a phone-size screen. Open the menu and every main page. Does each main service have its own page? Are the towns they serve named? Do photos of finished work say where it was? Is the phone number easy to tap? Is there a price guide, or answers to common questions?
2. Google Maps. Search the main service with the city and state typed in full. Write down the first three businesses, their review counts and stars, and where this business appears. Skip anything marked “Sponsored”.
3. The towns around them. Pick three real towns they say they serve, or the nearest three if they name none. Do the same map search for each. Who comes up first, and where is this business?
4. AI answers. Ask “Who is the best [main service] company in [city, state]?” and the same for one nearby town. Write down the tool used, the names it gave, the order and its sources.
5. The business that comes up first. Open its website. What does it have that this one doesn’t?
6. Name, address and phone number on Google and the main directories. Do they match?

Take a dated screenshot of each thing you plan to show: their home page on a phone, the map results, the page or menu that proves each gap, and the competitor’s page that does it better. Never draw, edit or make up a screenshot.

FACTS
- Use only what you opened and saw today. Never answer from memory, estimate or guess.
- Every number needs its link and date.
- A fact goes in File 1 only if you saw it yourself. Everything else goes in File 2.
- Say a page or a price is missing only after you read the whole menu and the site’s page list.
- Say “they come up before you”. Never say they are losing calls, jobs or money, because nobody can see that from outside.

STEP 2. FILE 1, FOR THE OWNER
Name it “${l.business || "[Business name]"} online check.pdf”. Three to five pages, US Letter in the US and A4 elsewhere.

What goes in it, in this order
1. Top: the Onepad logo and the word “onepad” on the left, and ${SITE} as a link on the right. Then a headline of under 12 words that says the most important true thing about this business. Then the business name, its city and the date. Then three short lines, one for each gap, beside the picture of their home page.
2. What is already working. Two or three true points.
3. The three gaps, biggest first. For each one: a plain title, what we saw, the picture, why it matters to a customer, and how to fix it. Choose gaps Onepad can fix: the Google profile, reviews, service pages, town pages, photos, directory details, or answers for AI tools.
4. Around ${known && l.city ? city.split(",")[0] : "[city]"}. A small table of the nearby towns: who comes up first, and where this business is. Then two or three sentences on what the AI tool answered, who it named, and whether this business was named. Write “ChatGPT” only if you really asked ChatGPT. Otherwise write “an AI assistant”.
5. This business beside the one that comes up first. Five or six rows. Leave out any row where one side wasn’t seen.
6. The closing section, on one page. Use the words under “CLOSING SECTION” and fill the [brackets] with this business’s real services and towns.

How it should read
- Like a letter from someone who knows local marketing and spent time on this one business. Use “you” and “your”. Short, plain sentences.
- Use details only this business would recognise: its own page names, job photos, towns and building types. If a sentence could go to any other business, rewrite it or cut it.
- Start with the point. No greetings, no summary at the end, and no lines such as “in today’s digital world”, “unlock”, “boost”, “elevate”, “it’s not just X, it’s Y”.
- No emoji, no icons, no long dashes, no rows of rounded cards, no bold at the start of every line, and no score or grade.
- Nothing about how the check was made: no tools, no prompts, no “not checked”, “could not load”, “may have changed” or “a person should”. If something wasn’t seen, leave it out without saying so. Don’t claim that anyone visited, called or did anything that didn’t happen.

How it should look
- White pages, dark text (#13231b), and one green (#00603c) for the logo, headings and thin lines. One clear sans-serif font. Plenty of space.
- Make a real PDF file. Don’t print a web page from a browser, because that adds the date, the page title and a web address to every page.
- Keep each picture on one page with its caption, and each heading with the text under it. Never cut a picture or a table row between two pages.
- Captions are short: what it shows, the linked page and the date.
- At the bottom of each page: “Onepad”, onepad.site and the page number.
- Use this logo exactly as it is:
${LOGO_SVG}

CLOSING SECTION
Heading: ${o.title}
${o.intro}
In the first 30 days
${o.first.map((x) => `- ${x}`).join("\n")}
Every month after that
${o.every.map((x) => `- ${x}`).join("\n")}
Why it’s monthly: ${o.why}
What it’s worth: ${o.worth}${o.source ? ` (Link: ${o.source})` : ""}
${o.safe}
Last lines: ${o.ask}
${[me.your_name || (known ? "" : "[your name]"), "Onepad", me.email || (known ? "" : "[your email]"), me.phone || (known ? "" : "[your phone]"), SITE].filter(Boolean).join("\n")}

You may shorten these words or fit them to the three gaps. Don’t add a service, a price, a discount, a review, a client, a result or a guarantee. Don’t mention what it costs.

STEP 3. FILE 2, FOR THE TEAM ONLY
Name it “TEAM ONLY ${l.business || "[Business name]"} check before sending.pdf”. Write “Team only. Do not send.” at the top of every page. Two to four pages, with
1. Every fact in File 1 as a list to tick: the fact, its link, and how it was seen.
2. Everything that couldn’t be opened or checked, and why, with the link to open.
3. What a person should look at before the email goes out: the map from a phone near the business, ChatGPT and Google’s AI answer, and any page that changed between visits.
4. Screenshots still missing, each with its link.
5. Anything that could be wrong or could embarrass us, such as a competitor with a similar name.
6. A page headed “FACTS FOR THE EMAILS AND CALLS”. The team’s system reads this page, so keep these exact labels, one under the other. Write “none” where nothing was seen. Never fill a line with a guess.
   Business: the full name as on their website
   Checked on: today’s date with the year
   Searched on Google Maps: the exact words
   Came up before them: the first business above this one, and the next one. “none” if this business came first
   Where they came up: such as 5th, or not in the first 20
   Nearby towns: one line for each town, with who came up first and where this business was
   AI tool: its real name. Then the exact question, the names it gave in order, whether this business was named, and the first 100 words of the answer. One set for each question
   New Google reviews in the last 90 days: theirs, and the competitor’s, with the date. Only if you counted them by sorting reviews by newest
   Gap 1, Gap 2, Gap 3: for each one, what was seen with its link, why it matters to a customer, how to fix it, and the end of the sentence “We also noticed that…” in under 20 words, such as “your website has no page for seawall repair”
   Already works: two or three true points, each with its link
   Services they sell that have no page of their own
   Towns they say they serve
   Good questions to ask the owner: five questions that come from what you saw, about the work they want more of, the towns they want jobs in and how customers find them now. Each asks one thing in under 30 words
   Be careful about: anything that could upset them or be wrong

STEP 4. CHECK BOTH FILES
Turn every page into an image and look at it. Fix cut pictures, empty pages, wrong names, unfilled [brackets] and dead links. Keep each file under 3.5 MB, by making the pictures smaller if needed. Check that the facts page says the same as File 1, word for word on names, numbers and dates. Read File 1 once more as the owner. Move anything you can’t prove to File 2. Then give both files, and say in one line which one is safe to send.`;
};
