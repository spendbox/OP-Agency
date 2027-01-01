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
export type GapLead = { business: string; website: string; city: string; phone: string; service: string };
export const gapPrompt = (l: Partial<GapLead> = {}) => `Check how easy it is for customers to find this local business online, and find the three biggest true gaps. The real owner will read the result, so a wrong fact does harm.

Business: ${l.business || "[name]"}
Website: ${l.website || (l.business ? "not known, so search for it" : "[website]")}
City and state: ${l.city || "[city, state]"}
Phone: ${l.phone || (l.business ? "not known" : "[phone]")}
Main service: ${l.service || "[what customers search for]"}

Look at
1. Their website, on a phone-size screen if possible. Open the menu and every main page. Does each main service have its own page? Are the towns they serve named? Are there photos of finished work that say where it was? Is the phone number easy to tap? Is there a price guide, or answers to common questions?
2. Google Maps. Search the main service with the city and state typed in full. Write down the top three businesses, their review counts, and where this business appears. Skip anything marked “Sponsored”.
3. Google search for the business name and city. Do the name, address and phone number match on every directory?
4. AI answers. Ask “Who is the best [main service] company in [city, state]?” Write down the names given and the sources.
5. The top competitor’s website. What does it have that this one doesn’t?

Screenshots
If you can use a browser, take a screenshot of each of these, and write the page address and the date under it: their home page on a phone-size screen, the map results with the top three, the page or menu that proves each gap, and the competitor’s page that does it better. If you can’t take screenshots, give the direct link instead and list which screenshots a person should take. Never draw or make up a screenshot.

${RULES}
- Say “they show up before you”. Never say they are losing calls or money, because nobody can see that from outside.

Make a document (in Claude an artifact, in ChatGPT a canvas or file) with
1. The business and the date.
2. What is already good. Two or three true points.
3. The three gaps, biggest first. For each: what was seen, the link, the screenshot, why it matters to a customer, and how to fix it.
4. A small table: this business beside the top competitor.
5. Everything that couldn’t be checked.

Then, outside the document, write the biggest gap as the end of this sentence, in under 20 words: “I also noticed that…”`;
