# Progress

## Built (27 December 2026)
Public website, niche pages made from the admin, enquiry form, team login, Today, leads and pipeline, messages with CSV, discovery call, audit with map grid, PDFs, slides with private notes, private links, proposals, client checklists, monthly reports, sales and payments, settings and team.

The site is live on Vercel (the owner confirmed it works).

**Second round, 27 December:** a new landing page, and an automatic audit check that uses Claude for websites, competitors, AI answers and gaps.

**Landing page style (28 December):** the owner turned down three earlier versions: a road scene, bright colour blocks, and rounded cards with big slogans, which looked AI-made. The public pages now use one typeface (Public Sans), white with one green, thin lines, square corners, plain headings, and one drawn map. Keep it that way. The map now plays by itself: rankings spread out from the yard. The main message is that it’s possible to rank high in towns further away, without promising it.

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
