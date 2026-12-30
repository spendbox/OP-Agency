# Progress

## Built (27 December 2026)
Public website, niche pages made from the admin, enquiry form, team login, Today, leads and pipeline, messages with CSV, discovery call, audit with map grid, PDFs, slides with private notes, private links, proposals, client checklists, monthly reports, sales and payments, settings and team.

The site is live on Vercel (the owner confirmed it works).

**Second round, 27 December:** a new landing page, and an automatic audit check that uses Claude for websites, competitors, AI answers and gaps.

**Landing page style (30 December):** the owner asked for colour, an animation in every section and a world map at the top. The hero is a dark green world map that visits the United States, Canada, the United Kingdom and Australia. There are no country names on the map (the owner found them dated). In each country one white dot turns orange, then the dots around it follow outwards while "Your business" climbs the list. The second colour is coral (30 December, the owner found green alone too basic): it marks every main button and always means "your business" on the maps. Sections alternate white, pale green, white, pale coral, green, white, dark green. On a niche page the section about that trade comes straight after the hero, so the page is clearly different from the home page. Each one animates once as it scrolls into view (`components/Seen.tsx`, styles in `app/globals.css`), and nothing moves for people who switch animations off. Pictures of jobs are drawn (`components/JobPicture.tsx`). Never use placeholder picture symbols: the owner took them for missing images. Still avoid what the owner turned down before: a road scene, clashing colours, and rounded cards with big slogans. The main message is that it’s possible to rank high in towns further away, without promising it.

**Request alerts (30 December):** a map check request is saved as a lead, then emailed to the address in Settings, New request alerts (or the contact email if that is empty). That address must be a Gmail account, and `GMAIL_APP_PASSWORD` in Vercel must be an app password made in it. Without it, requests still save and show on Today. Each lead’s history says whether the alert was sent or why it failed. On 31 December the owner’s test email arrived but a form request didn’t. The form was saying thanks without saving when the same email address was used twice in a day, when autofill filled the hidden anti-robot box, or when it was sent within 2.5 seconds. Now a repeat is emailed too, and the other two ask the visitor to try again. The owner’s real Gmail test arrived.

**Four countries (30 December):** the public form asks for the country and saves it after the town ("Leeds, United Kingdom"). The automatic check searches from that country. Outreach wording and the checklists were written for the US and have not been reviewed for the other three.

## How it was tested
On a local copy of Supabase, not yet on the live site:
- A browser test of the whole journey, from website form to paid client, on computer and phone sizes, including double clicks, wrong passwords, missing details, cancelled links and a member trying to see payments.
- Database rules checked as a visitor, a stranger with an account, a member, a switched-off member and an owner.
- The form's hourly limit, and unit tests for emails, map points, gaps, CSV files and dates.

## Decisions
- The owner had the line about being based in Nigeria removed from the public site (31 December). The private call answer in the playbook stays, so staff can answer honestly if asked.
- The owner asked for one quick build instead of eight phases, with no DataForSEO and no Cloudflare for now.
- Without DataForSEO, map positions are typed in by hand. Each point opens Google Maps at that exact spot. Numbers from another tool can be pasted in.
- Two playbook answers mentioned the split payment. Those sentences were removed, because the split may only appear when chosen.
- The playbook charges $6,000 from four locations. The owner's newer rule is one price for everyone, so that is what the app uses.
- "Today" in Email 1 became the real date checked, and facts older than 7 days block the email. The address and opt-out line were added to emails 2 to 4.
- Audits show distance rings instead of a street map, so nothing on the map is made up.
- The owner pastes database SQL by hand and adds three variables in Vercel. Every build checks both and says in plain words what is missing.
- A proposal keeps the price it was sent with, even if Settings change.

## Left to do
- The live address is op-agency-three.vercel.app. Checked 30 December: public pages, moving map on computer and phone sizes, no price shown, admin closed to visitors. Not checked live: logging in, sending the form, the automatic check.
- Settings on the live site has no email or postal address yet, so outreach emails stay blocked.
- onepad.site is not connected to this Vercel project yet (the owner confirmed on 30 December). The domain already points at Vercel, but answers 402 DEPLOYMENT_DISABLED, so an older or different project probably holds it. That error says nothing about this project, which builds and deploys fine.
- The owner gets ERR_CONNECTION_RESET on the vercel.app address. Probably their internet provider. Test on another network or a VPN.
- Check the live pages, then run the first real automatic check.
- Try the automatic check with a real Claude key. It has only been tested against a stand-in.
- Automatic map positions. Claude can’t see them. This needs a paid lookup service such as DataForSEO, and the owner’s yes.
- Email alerts for new enquiries. For now they show in Today.
- Later, if wanted: automatic map scans and lead search, extra form protection, screenshot uploads.
- Scripts and checklists are changed by Claude, not in Settings. Email templates and website words can be edited in Settings.
- The privacy and terms pages and the agreement lines need a lawyer's check.
