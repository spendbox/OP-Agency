# Progress

## Built (27 December 2026)
Public website, niche pages made from the admin, enquiry form, team login, Today, leads and pipeline, messages with CSV, discovery call, audit with map grid, PDFs, slides with private notes, private links, proposals, client checklists, monthly reports, sales and payments, settings and team.

The site is live on Vercel (the owner confirmed it works).

**Second round, 27 December:** a new landing page, and an automatic audit check that uses Claude for websites, competitors, AI answers and gaps.

**Landing page style (28 December):** the owner turned down three earlier versions: a road scene, bright colour blocks, and rounded cards with big slogans, which looked AI-made. The public pages now use one typeface (Public Sans), white with one green, thin lines, square corners, plain headings, and one drawn example map. Keep it that way.

## How it was tested
On a local copy of Supabase, not yet on the live site:
- A browser test of the whole journey, from website form to paid client, on computer and phone sizes, including double clicks, wrong passwords, missing details, cancelled links and a member trying to see payments.
- Database rules checked as a visitor, a stranger with an account, a member, a switched-off member and an owner.
- The form's hourly limit, and unit tests for emails, map points, gaps, CSV files and dates.

## Decisions
- The owner asked for one quick build instead of eight phases, with no DataForSEO and no Cloudflare for now.
- Without DataForSEO, map positions are typed in by hand. Each point opens Google Maps at that exact spot. Numbers from another tool can be pasted in.
- Two playbook answers mentioned the split payment. Those sentences were removed, because the split may only appear when chosen.
- The playbook charges $6,000 from four locations. The owner's newer rule is one price for everyone, so that is what the app uses.
- "Today" in Email 1 became the real date checked, and facts older than 7 days block the email. The address and opt-out line were added to emails 2 to 4.
- Audits show distance rings instead of a street map, so nothing on the map is made up.
- The owner pastes database SQL by hand and adds three variables in Vercel. Every build checks both and says in plain words what is missing.
- A proposal keeps the price it was sent with, even if Settings change.

## Left to do
- 30 December: onepad.site and www still return 402 from Vercel, and the domain does reach Vercel. The owner also sees ERR_CONNECTION_RESET, which may be their internet provider. Fix the 402 first, then test on another connection.
- 27 December: the new version was uploaded to `main`, but onepad.site returned Vercel error 402, DEPLOYMENT_DISABLED (Vercel has switched the site off over a billing or usage issue). Making the repository public did not change it (checked 28 December). The owner has to fix this in Vercel. Then check the live pages and run the first real automatic check.
- Try the automatic check with a real Claude key. It has only been tested against a stand-in.
- Automatic map positions. Claude can’t see them. This needs a paid lookup service such as DataForSEO, and the owner’s yes.
- Email alerts for new enquiries. For now they show in Today.
- Later, if wanted: automatic map scans and lead search, extra form protection, screenshot uploads.
- Scripts and checklists are changed by Claude, not in Settings. Email templates and website words can be edited in Settings.
- The privacy and terms pages and the agreement lines need a lawyer's check.
