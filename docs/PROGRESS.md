# Progress

## Built (27 December 2026)
Public website, niche pages made from the admin, enquiry form, team login, Today, leads and pipeline, messages with CSV, calls, PDFs, private links, proposals, client checklists, monthly reports, sales and payments, settings and team.

The site is live on Vercel (the owner confirmed it works).

**Playbook (31 December):** a Playbook section holds the industries, checklists, call scripts, and questions with answers, in five steps: getting the call, first call, the audit, second call, closing. All of it can be edited, added to for one industry or every industry, removed and brought back, searched and downloaded as a spreadsheet. The same content runs on each lead's First call, Second call and Proposal pages. It starts with the owner's written playbook, the 10 industries researched on 27 December, and extra questions and answers drafted for the owner to check. The database change is `0002_playbook.sql`.

**New logo, phone menu and loading signs (live since 2 January 2027):**
- The logo is an O that is also a 1, next to the word Onepad. It is drawn once in `lib/logo.ts` and used on the website, admin, login, private links, PDFs, the browser tab and the phone home screen icon. The gap check prompt uses the new mark too. PDFs made before this keep the old logo.
- On a phone, the admin menu opens from three lines at the top right, in place of the bar at the bottom. The website has the same menu on phones.
- A pressed button or download link shows a spinner, a thin bar runs along the top of the screen, and a new page shows grey blocks until it is ready (`lib/busy.ts`, `components/Loading.tsx`). `tests/e2e/phone.mjs` checks this on a slowed connection.

**Admin made for phones (live since 2 January 2027):** it first had a bar at the bottom, since replaced by the menu above. On a lead, the steps stay at the top while you scroll, and the stage sits beside the name. Long parts start folded. In the leads list, a phone button calls the business. On a call, Back, the step list and Next stay on the screen, and an answer opens under the button you tap. `tests/e2e/phone.mjs` opens every admin page at phone size and checks that nothing runs off the side or is too small to tap. Tested in Chrome at phone size, not on a real iPhone. Computers look almost the same as before.

**Clearer gap check (live since 1 January 2027):** the owner found the title of a real check confusing, and “five local or trade websites asked to list you”. Now every check has one fixed title, “How easy is it to find [business] in [town]?”, with the answer under it. Gap titles must be clear by themselves, each fact is said once, the comparison table is gone and the length is three pages. The closing section says “We ask five other websites to add your business to their lists” with a real example. The prompt was tried on the owner’s real check by laying out its facts again. It has not been run from start to finish in ChatGPT or Claude in Chrome.

**Emails and calls written for each lead (live since 1 January 2027, after the owner ran `0007_written_for_each_lead.sql`):**
- A lead now runs in order: Overview with the next step, 1. Gap check, 2. Emails, 3. First call, 4. Second call, Proposal, Agreement.
- The gap check is mainly a prompt to copy. Its two PDFs are uploaded and Claude copies the facts out. A person corrects them and presses Save, these are right. Nothing can be written before that.
- Four buttons use Claude, and nothing runs by itself: read the PDFs, write emails 1 to 4, write the first call, read the Local Falcon report and write the second call. Each shows its cost. The limit is 60 of each in a day.
- The code checks every written line (`lib/written.ts`): no price, promise, “I”, invented number or unknown word. A bad call line falls back to the playbook’s words. A bad email is blocked until it is corrected.
- Map points are worked out in code from the printed Share of Local Voice, and AI counts from Share of AI Voice. A corrected number changes the script.
- Files sit in the `lead_files` table, staff only. A later upload clears check files older than 14 days and scans older than 60. What was read from them stays.
- Tested with a stand-in for Claude, never the real service, and never with a real Local Falcon file.

**“We”, not “I” (1 January 2027):** emails, the opt-out line, call scripts and answers now speak as the agency. Emails come from the code. The scripts change when the owner runs `0006_say_we.sql`, which only swaps those words and keeps other edits.

**Two barn niches and the gap check PDF (live since 1 January 2027, after the owner ran the SQL):**
- Pole barn builders and barndominium builders are separate niches, each with its own page, search words and questions. The SQL is `0005_split_barns.sql`. Leads with “barndo” in their details move across, and other leads can be ticked and moved from the Leads page.
- The gap check makes a three-page PDF for the owner and a separate team list. The words can be edited before sending. Map, ChatGPT and review facts typed on the Messages tab join the PDF when they are fresh.
- Email 1 carries the PDF. Send now attaches it, or a PDF of your own up to 3.5 MB. Email 1 can’t be sent in bulk any more, because each business has its own PDF.
- Email 1 now says the competitor “came up before” the business, so it is also true for a business that is second or third.
- The call scripts changed to fit. The prompt gives two files. Not tested: the real Claude service, and sending from the real mailbox.

**Lead lists, scores and gap checks (1 January 2027):**
- Live since 1 January 2027, after the owner ran the SQL. `OUTREACH_APP_PASSWORD` is not added yet, so Send now stays hidden and Open in Gmail is used.
- Uploads take the Outscraper file as it is, Excel or CSV. The old error came from reading an Excel file as plain text, which the database refused. The browser now reads the file, joins repeated lines, leaves out closed businesses and postal codes, picks the best email, and shows a summary before saving. Emails that belong to another company are flagged: a real file had a health insurer’s staff listed under a builder. Uploading again fills in what was empty and never overwrites typed details.
- Each lead has a score out of 100 and a list of what is missing. The database works it out (`0004_leads_and_industries.sql`), and `lib/score.ts` holds the same sums for the page.
- The owner can tick leads and delete them together. Clients and do-not-contact leads are kept.
- Emails can be sent with Send now (needs `OUTREACH_APP_PASSWORD`, made in the Google mailbox saved as the contact email) or opened in Gmail. Both move the lead to Contacted at once, and “It wasn’t sent” undoes it.
- Gap check tab: Claude reads the website and lists up to three gaps with links (needs `ANTHROPIC_API_KEY`), or a prompt to paste into ChatGPT or Claude. Tested against a stand-in for Claude only, not the real service. The Claude service can’t take screenshots, so the prompt asks for them.
- Ten industries are marked Selling now. The six new ones were checked on the web for job price and agencies only. Map reviews, search numbers and supply are not checked, and their boxes are not ticked. Their website pages are written but off.
- The industry test “five businesses talked to you” became “there are enough to contact”.

**Agreements (31 December):** each lead has an Agreement tab. Staff edit the business name, who signs, address, date, how it ends and other terms, see it live, then download the PDF. The owner also adds or changes the accounts clients pay into, there. Members can pick an account but not change one. The work, the price and the two payment-protecting lines always print and can't be edited out. The download is blocked until every detail is there. The signer's name, signature and starting terms are in Settings, Agreement and signature. The signature, name and account details are kept only in the database, because this code is public. No database change was needed.

**Barndominium builders (31 December):** added to the pole barn industry at the owner's request, on its website page and in the playbook. The database change is `0003_barndominiums.sql`; it keeps any words the owner has edited, and the code works with or without it. The page address stays /pole-barn-builders. Remodelers, pool builders and custom home builders were researched too: each makes good money but many agencies already sell to them. Barndominium review counts came from directories, not Google Maps, so check five cities first.

**Built-in audit removed (31 December):** the owner makes audits in an outside tool. The map grid, slides, audit PDF, audit links and the automatic check with Claude are gone. Audits already saved are kept in the database, and their numbers show in the second call.

**Landing page style (30 December):** the owner asked for colour, an animation in every section and a world map at the top. The hero is a dark green world map that visits the United States, Canada, the United Kingdom and Australia. There are no country names on the map (the owner found them dated). In each country one white dot turns orange, then the dots around it follow outwards while "Your business" climbs the list. The second colour is coral (30 December, the owner found green alone too basic): it marks every main button and always means "your business" on the maps. Sections alternate white, pale green, white, pale coral, green, white, dark green. On a niche page the section about that trade comes straight after the hero, so the page is clearly different from the home page. Each one animates once as it scrolls into view (`components/Seen.tsx`, styles in `app/globals.css`), and nothing moves for people who switch animations off. Pictures of jobs are drawn (`components/JobPicture.tsx`). Never use placeholder picture symbols: the owner took them for missing images. Still avoid what the owner turned down before: a road scene, clashing colours, and rounded cards with big slogans. The main message is that it’s possible to rank high in towns further away, without promising it.

**Request alerts (30 December):** a map check request is saved as a lead, then emailed to the address in Settings, New request alerts (or the contact email if that is empty). That address must be a Gmail account, and `GMAIL_APP_PASSWORD` in Vercel must be an app password made in it. Without it, requests still save and show on Today. Each lead’s history says whether the alert was sent or why it failed. On 31 December the owner’s test email arrived but a form request didn’t. The form was saying thanks without saving when the same email address was used twice in a day, when autofill filled the hidden anti-robot box, or when it was sent within 2.5 seconds. Now a repeat is emailed too, and the other two ask the visitor to try again. The owner’s real Gmail test arrived.

**Four countries (30 December):** the public form asks for the country and saves it after the town ("Leeds, United Kingdom"). Outreach wording and the checklists were written for the US and have not been reviewed for the other three.

## How it was tested
On a local copy of Supabase, not yet on the live site:
- A browser test of the whole journey, from website form to paid client, on computer and phone sizes, including double clicks, wrong passwords, missing details, cancelled links and a member trying to see payments.
- Database rules checked as a visitor, a stranger with an account, a member, a switched-off member and an owner.
- The form's hourly limit, and unit tests for emails, scripts, the spreadsheet, CSV files and dates.

## Decisions
- The owner had the line about being based in Nigeria removed from the public site (31 December). The private call answer in the playbook stays, so staff can answer honestly if asked.
- The owner asked for one quick build instead of eight phases, with no DataForSEO and no Cloudflare for now.
- Two playbook answers mentioned the split payment. Those sentences were removed, because the split may only appear when chosen.
- The playbook charges $6,000 from four locations. The owner's newer rule is one price for everyone, so that is what the app uses.
- "Today" in Email 1 became the real date checked, and facts older than 7 days block the email. The address and opt-out line were added to emails 2 to 4.
- The owner pastes database SQL by hand and adds three variables in Vercel. Every build checks both and says in plain words what is missing.
- A proposal keeps the price it was sent with, even if Settings change. Once the client says yes, a new link keeps the price they agreed to.

## Left to do
- The live address is op-agency-three.vercel.app. Checked 30 December: public pages, moving map on computer and phone sizes, no price shown, admin closed to visitors. Not checked live: logging in.
- Settings on the live site has no email or postal address yet, so outreach emails stay blocked.
- onepad.site is not connected to this Vercel project yet (the owner confirmed on 30 December). The domain already points at Vercel, but answers 402 DEPLOYMENT_DISABLED, so an older or different project probably holds it. That error says nothing about this project, which builds and deploys fine.
- The owner gets ERR_CONNECTION_RESET on the vercel.app address. Probably their internet provider. Test on another network or a VPN.
- Three playbook questions have no answer yet: working with competitors, the minimum term, and refunds. The owner decides.
- Later, if wanted: lead search, extra form protection, screenshot uploads.
- Delivery checklists are changed by Claude. Email templates and website words can be edited in Settings.
- The owner pastes a small SQL that adds the signer's name and signature (sent as an artifact, never put in this public code).
- The privacy and terms pages and the agreement need a lawyer's check.
