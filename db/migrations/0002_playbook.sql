-- The sales playbook: industries, checklists, call scripts, and questions with answers.
-- Nothing already saved is changed or removed.

alter table public.niches add column sales jsonb not null default '{}'::jsonb;
alter table public.leads add column checks jsonb not null default '{}'::jsonb;

create table public.playbook (
  id uuid primary key default gen_random_uuid(),
  niche_id uuid references public.niches (id) on delete cascade, -- empty means every industry
  stage text not null check (stage in ('contact', 'first', 'audit', 'second', 'close')),
  kind text not null check (kind in ('check', 'say', 'ask', 'answer')),
  title text not null check (length(trim(title)) between 1 and 200),
  body text not null default '',
  tip text not null default '',
  field text not null default '',
  key text not null default '',
  position double precision not null default 0,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index playbook_place_idx on public.playbook (stage, kind, position);
create index playbook_niche_idx on public.playbook (niche_id);
create unique index playbook_key_idx on public.playbook (key) where key <> '';

alter table public.playbook enable row level security;
revoke all on public.playbook from anon, authenticated;
grant all on public.playbook to service_role;
grant select, insert, update, delete on public.playbook to authenticated;
create policy staff_read on public.playbook for select to authenticated using ((select private.is_staff()));
create policy staff_add on public.playbook for insert to authenticated with check ((select private.is_staff()));
create policy staff_edit on public.playbook for update to authenticated using ((select private.is_staff())) with check ((select private.is_staff()));
create policy owner_delete on public.playbook for delete to authenticated using ((select private.is_owner()));

-- The industries already researched on 27 December 2026
insert into public.niches (slug, name, published, archived, content) values
('home-elevator-installers', 'Home elevator installers', false, false, '{"service": "home elevator installation", "look_for": "Ask ChatGPT who installs home elevators in their city, and see if they are named"}'),
('asbestos-removal', 'Asbestos removal companies', false, false, '{"service": "asbestos removal", "look_for": "Whether they do whole buildings, not only small jobs"}'),
('foundation-repair', 'Foundation repair companies', false, true, '{"service": "foundation repair"}'),
('asphalt-paving', 'Asphalt paving companies', false, true, '{"service": "asphalt paving"}'),
('generator-installers', 'Generator installers', false, true, '{"service": "generator installation"}'),
('fire-protection', 'Fire protection companies', false, true, '{"service": "fire protection"}'),
('septic-services', 'Septic services', false, true, '{"service": "septic services"}')
on conflict (slug) do nothing;

update public.niches n set sales = x.sales from (values
('pole-barn-builders', '{"status": "active", "job": "$36,000 to $96,000 for a 40x60 barn", "covers": "1 every two months", "reviews": "17 typical, 29 strongest", "agencies": "One", "note": "Came out first of 10 industries tested on 27 December 2026.", "source": "https://homeguide.com/costs/40x60-pole-barn-cost", "value": "yes", "crowd": "yes", "maps": "yes"}'::jsonb),
('dock-and-seawall-builders', '{"status": "active", "job": "About $15,000 for a dock, $15,000 to $60,000 for a seawall", "covers": "1 to 2 a month", "reviews": "20 typical, 440 strongest", "agencies": "One", "note": "Choose smaller waterfront cities. In Mobile, Alabama, the strongest builder had 11 reviews. In Fort Myers, Florida, the leader had 440.", "source": "https://homeguide.com/costs/seawall-cost", "value": "yes", "crowd": "yes", "maps": "yes"}'),
('water-well-drillers', '{"status": "next", "job": "About $9,200", "covers": "2 a month", "reviews": "22 typical, 233 strongest", "agencies": "One, plus several large agencies", "note": "Add in month two, after the first two industries.", "source": "https://homeguide.com/costs/well-drilling-cost", "value": "yes", "crowd": "yes", "maps": "yes"}'),
('home-elevator-installers', '{"status": "reserve", "job": "From $30,000 installed", "covers": "1 every two months", "reviews": "24 typical, 218 strongest", "agencies": "None", "note": "In reserve because few people search for them. The biggest local search term gets about 1,600 searches a month across the US.", "source": "https://www.savaria.com/news/how-much-is-a-home-elevator", "value": "yes", "crowd": "yes", "maps": "yes"}'),
('asbestos-removal', '{"status": "reserve", "job": "About $2,300 on average", "covers": "8 a month", "reviews": "6 typical, 708 strongest", "agencies": "None in the US", "note": "The average job is too small for our price. Only approach firms that do whole buildings.", "source": "https://www.angi.com/articles/how-much-does-asbestos-removal-cost.htm", "crowd": "yes", "maps": "yes"}'),
('foundation-repair', '{"status": "rejected", "note": "The most crowded. There are ranked lists of agencies that serve only this trade.", "source": "https://hookagency.com/blog/best-foundation-repair-seo-agencies/"}'),
('asphalt-paving', '{"status": "rejected", "note": "At least one agency works only with pavers, and several others target them.", "source": "https://www.designrush.com/agency/profile/seo-for-paving-companies"}'),
('generator-installers', '{"status": "rejected", "note": "At least two agencies serve only this trade.", "source": "https://leadtoconversion.com/blog/best-marketing-agencies-for-generator-installers-electricians-2026.md"}'),
('fire-protection', '{"status": "rejected", "note": "Large agencies already have dedicated teams for it."}'),
('septic-services', '{"status": "rejected", "note": "Agencies already sell to them cheaply, one at $249 a month.", "source": "https://www.footbridgemedia.com/who-we-help/septic"}')
) as x(slug, sales) where n.slug = x.slug;

-- Each line: stage, kind, industry, title, words, private note, answer slot, key
insert into public.playbook (stage, kind, niche_id, title, body, tip, field, key, position)
select e ->> 0, e ->> 1, (select id from public.niches where slug = e ->> 2), e ->> 3, e ->> 4, coalesce(e ->> 5, ''), coalesce(e ->> 6, ''), coalesce(e ->> 7, ''), i * 10
from jsonb_array_elements($book$[
["contact","check","","Check that one job is worth enough","One job should bring them at least $1,750 in profit, so two a month cover the fee. Look at the finished jobs on their website and Google profile."],
["contact","check","","Search for them on Google Maps","Search for their main service near their town. Skip results marked “Sponsored”.\nWrite down who is in the top three and the date. Put it in “What you found” on the Messages tab."],
["contact","check","","Find one true gap to mention","Use the “look for” line for their industry. Check it yourself today.\nSay “they show up before you”. Don’t say “they are taking your calls”, because you can’t see anyone’s calls."],
["contact","check","","Check the time and the rules where they are","Call during their business hours, not yours.\nIn the UK, check the number against the TPS and CTPS lists first.\nIn Canada and Australia, only email a work address the business has published."],
["contact","say","","Hello","Hello, is this {{first_name}}? My name is {{your_name}}, from {{agency}}. We haven’t spoken before.\n\nI searched for {{service}} in {{area}} on Google Maps, and {{competitor1}} came up before you. Can I take 30 seconds to tell you why I called?","Wait for the yes."],
["contact","say","","Why you called","We help {{niche}} show up higher on the map and on AI tools like ChatGPT. I’m not asking you to buy anything today.\n\nI’d like 15 minutes to ask you a few questions, then I’ll prepare a free check of where you show up against your competitors. Is Tuesday at 10 or Wednesday at 2 better for you?","The only goal is the 15-minute call. Don’t explain the whole service."],
["contact","say","","If the front desk answers","Good morning. Who looks after your Google listing and your marketing? When is the best time to reach them?","Write down the name and the time."],
["contact","say","","When they agree to a time","Thank you, {{first_name}}. I’ll send the invite now. Which email should I use?\n\nIs there anyone else who helps you decide on marketing? They’re welcome to join.","Repeat the day and time in their time zone. Then move the lead to “First call booked”."],
["contact","say","","If it goes to voicemail","Hello {{first_name}}, my name is {{your_name}}, from {{agency}}. I searched for {{service}} in {{area}} on Google Maps, and I’d like to show you what I found.\n\nI’ll send you a short email with my number. Thank you.","Then send Email 1 the same day."],
["contact","answer","","I’m not interested","That’s fair, you weren’t expecting my call. One question before I go: are you happy with how many people find you on Google, or would you like more?\n\nIf they’re happy: Thank you for telling me. Have a good day.","If they say don’t call again, tick “Do not contact” straight away."],
["contact","answer","","Is this a sales call?","Yes, it is. I run an agency, and I called because I searched for {{service}} in {{area}} and {{competitor1}} came up before you. If the next 30 seconds aren’t useful, I’ll let you go."],
["contact","answer","","How did you get my number?","It’s the number your business has on Google. If you’d rather I don’t call again, tell me and I’ll note it now.","Only say this if it’s true. If the number came from their website, say that."],
["contact","answer","","I’m busy right now","No problem. When are you usually free? I’ll call then, and I only need a few minutes.","Put the time in Next action before you do anything else."],
["contact","answer","","Just send me an email","I will. So I send the right thing, what is the one question you’d want it to answer? And is there a good time for a quick call after you’ve read it?"],
["contact","answer","","How much does it cost?","It’s {{price}} a month, the same for every client. I don’t know yet whether it would pay off for you. That’s what the 15 minutes is for. If the numbers don’t work, I’ll tell you."],
["contact","answer","","We get all our work from word of mouth","That’s the best kind of work, and I wouldn’t change it. Some of those people will look you up on Google before they call you. I’d like to show you what they see. Would 15 minutes this week work?"],

["first","check","","Read their website and Google profile again","Write down two real things you noticed, so your questions are about their business."],
["first","check","","Read the questions for their industry","They are marked with the industry’s name in the call script."],
["first","check","","Have two times ready for the second call","Pick two times in the next two to four days, in their time zone. You need time to run the audit first."],
["first","say","","Open","Thank you for making time, {{first_name}}. I’ll ask a few questions about the business, then tell you what I’d check for you. We should be done in 15 minutes. Is that okay?","They should talk more than you do."],
["first","ask","","Service they want more of","Which service do you most want more of?","Listen for one clear service. If they say “everything”, ask which one makes the best profit.","service"],
["first","ask","","How customers find them","How do new customers find you today?","","sources"],
["first","ask","","New customers now","About how many new customers do you get in a month, and how many come from Google?","A guess is fine. If they don’t track it, write that down. You can use it on the second call.","volume"],
["first","ask","","Profit per customer","When you win one new customer for {{want}}, roughly how much profit is that to you?","Type one number. If they don’t know, ask for the usual job price and what is left after materials and labour.","profit"],
["first","ask","","How many more they could handle","How many more could you handle in a month?","If the number that covers the fee is more than this, it isn’t the right client.","capacity"],
["first","ask","","Distance","How far do people travel to reach you, or how far do you go to them?","Use this distance for the map in the audit.","distance"],
["first","ask","pole-barn-builders","Buyers and sizes","Who buys from you most: farmers, horse owners or homeowners? And what size do they usually ask for?","Farm, horse and garage buyers search with different words, so this decides which pages come first."],
["first","ask","pole-barn-builders","Shell or full job","Do you do the whole job, with concrete, doors and wiring, or only the shell?","This changes the profit figure. Check that the number they gave matches."],
["first","ask","pole-barn-builders","Booked ahead","How far ahead are you booked now, and which months are slow?","If they are full for months, ask about better jobs, not more jobs."],
["first","ask","dock-and-seawall-builders","New, repair or seawall","Which do you want more of: new docks, repairs, seawalls or boat lifts?","Each one needs its own page on their website."],
["first","ask","dock-and-seawall-builders","Permits and waiting time","From the first call, how long until work starts, with the permits?","A long wait means a new customer today pays them months from now. Agree what counts as a win before then."],
["first","ask","dock-and-seawall-builders","Shorelines they cover","Which lakes, rivers or parts of the coast do you work on? Is there one where you’d love more jobs?","Use the one they love as the centre of the map in the audit."],
["first","ask","water-well-drillers","New wells or pump repair","How is your work split between new wells and pump repairs? Which one would you like more of?","The profit is very different, so ask the profit question for the one they choose."],
["first","ask","water-well-drillers","Emergency calls","When someone runs out of water at night or at the weekend, do you take that call?","If yes, it should be on their Google profile and website."],
["first","ask","water-well-drillers","Counties they cover","Which counties are you licensed and happy to drill in?","Only build pages for places they can legally work."],
["first","ask","home-elevator-installers","Who hires them","Do homeowners call you directly, or does the work come from builders and architects?","If it all comes from builders, local search may matter less. Be honest about that."],
["first","ask","home-elevator-installers","Brands and territory","Which brands do you install, and are you limited to a certain area?","A dealer area sets the edge of the map in the audit."],
["first","ask","asbestos-removal","Size of jobs","How much of your work is whole buildings, and how much is small jobs in homes?","The average job is too small for our price. If they do mostly small jobs, thank them and stop there."],
["first","ask","asbestos-removal","Who hires them","Who usually hires you: owners, contractors or insurers?","If contractors send everything, local search may matter less. Be honest about that."],
["first","ask","","Competitors","Which competitors keep getting the customers you want?","Get two names. You need them for the audit.","rivals"],
["first","ask","","Marketing now","Are you paying anyone for marketing now? What is working and what isn’t?","Don’t criticise who they use. Ask what they wish was different.","marketing"],
["first","ask","","Who else decides","Apart from you, who else decides on something like this?","That person needs to be on the second call.","decider"],
["first","say","","Repeat it back","So you want more {{want}}. One new customer is worth about {{profit}} to you, and you could take {{capacity}} more a month. Did I get that right?","Let them correct you. Fix the answers before you go on."],
["first","ask","","Say the price now","So there are no surprises later, our program is {{price}} a month. At {{profit}} a customer, it pays for itself with {{cover}} new customers a month. If the audit shows a real gap, is that something you could consider?","If yes: book the second call before you hang up.\nIf no: thank them and stop there. Don’t prepare the audit.","price_reply","price"],
["first","say","","Book the second call","I’ll check where you show up on the map across {{area}}, your profile and reviews against {{competitors}}, and what ChatGPT says when people ask for {{want}}.\n\nIt will be ready in two days. Can we meet on video this week? Kindly bring the other decision maker along, so you both see it at once.","Send the invite while you’re still on the call.","","book"],
["first","answer","","We already have an agency","Good. Then use this audit to check their work. Ask them why {{competitor1}} is ahead of you. If the answer makes sense, stay with them. Can I call you next week to hear what they said?"],
["first","answer","","We tried SEO and it didn’t work","What did they show you each month? With us you get the same map scan every month, on the same points, so you can see for yourself whether it is moving."],
["first","answer","","What do you actually do?","In the first 30 days we rebuild your Google profile, set up review requests, write five website pages, correct your details on the main directories and ask other websites to list you. On day 30 we show you the same map again.\n\nAfter that, we keep improving it every month."],
["first","answer","","How long until I see results?","The first-month work is delivered by day 30. I’d judge the map at 90 days, not at two weeks. I can’t promise a position, because nobody controls Google’s rankings."],
["first","answer","","Can’t I just run ads?","You can, and ads can work well. They stop when you stop paying. The work we do stays on your own profile and website. If ads are paying off for you, keep them."],
["first","answer","","I buy leads from another website","Keep them if they pay. Are those leads sent only to you, or to other companies as well? The people who find you on Google are looking at your name, not at a list."],
["first","answer","","Do you need my passwords?","Never. You stay the owner of every account and add us as a manager on your Google profile. You can remove us at any time."],
["first","answer","","Is the audit really free?","Yes. You keep it whether we work together or not. I only prepare it when the numbers could make sense for you, because it takes time to do properly."],
["first","answer","","I need to ask my partner first","Of course. Could they join the second call? Then you both see the audit at once, and nobody has to repeat it."],
["first","answer","","I don’t know my numbers","That’s fine, a rough figure is enough. What does a usual job cost the customer? After materials and labour, what is left for you?","Type the result in “Profit per customer”."],
["first","answer","","Where are you based?","We’re based in Nigeria. We hold calls in your business hours, you get a report every month, and you stay the owner of every account."],
["first","answer","","Do you work with my competitors?","","No answer agreed yet. Decide whether you’ll take two businesses in the same trade and area, then write it here."],
["first","answer","pole-barn-builders","Farmers don’t look online, they ask around","Many do, and I wouldn’t change that. What about the homeowner who wants a garage and doesn’t know a builder? That’s the person I’d check for. Would you like more of those?"],
["first","answer","pole-barn-builders","We’re booked out for months","That’s a good problem. Then it may be about choosing better jobs, not more jobs. Which kind would you gladly swap some of today’s work for?\n\nIf they don’t want anything different: Then this isn’t the right time, and I’d rather say so now."],
["first","answer","pole-barn-builders","The kit companies beat us on price","They sell a kit and you put up the finished building. A page that shows exactly what your price includes, with photos of your own jobs, helps people compare fairly. What do customers forget to ask the kit companies?","Write down what they say. It belongs on their website."],
["first","answer","dock-and-seawall-builders","Our work comes from marinas and realtors","Keep those relationships. When a homeowner has a leaning seawall and doesn’t know anyone, who do they find? I’d like to check that for your shoreline."],
["first","answer","dock-and-seawall-builders","Permits hold us up, not leads","I understand, and we can’t speed up a permit. Then the useful question is which jobs you want waiting in that queue. If every job in it is one you like, you may not need us now."],
["first","answer","dock-and-seawall-builders","We only work on one lake","Then the map only has to be right for that lake. I’d check the points around it and ignore the rest."],
["first","answer","water-well-drillers","There are only a few drillers here, everyone knows us","That may be true for people who have lived there a long time. What about someone who has just bought land? I’d check what they see when they search, and show you."],
["first","answer","water-well-drillers","Builders send us our work","That’s steady work, so keep it. How much of it could you lose if one builder changed driller? Homeowners who find you directly spread that risk."],
["first","answer","water-well-drillers","Pump repairs are too small for us","Then we’d leave them out and put the pages on new wells. We only build what you want more of."],
["first","answer","home-elevator-installers","The manufacturer sends us leads","Good. Are those leads yours alone, or shared with other dealers? Your own profile and website bring people who already chose to call you."],
["first","answer","home-elevator-installers","Hardly anyone searches for this","You’re right, fewer people search for it than for most trades. That’s why I’d check your area first. If the searches aren’t there, I’ll tell you."],
["first","answer","asbestos-removal","Contractors call us directly","Then keep looking after them. I’d only check whether building owners in your area can find you too. If that isn’t work you want, this may not be for you."],

["audit","check","","Check they qualified","They could consider the price, and the number of new customers that covers it is one they can handle. If not, don’t prepare the audit."],
["audit","check","","Run the map scan","Use their main service and the distance they gave you.\nScan the client and both competitors on the same points.\nWrite down how many points each business is in the top three."],
["audit","check","","Compare the Google profiles","Main category, services listed, hours, and the date of the newest photo."],
["audit","check","","Compare the reviews","Total, average, how many in the last 90 days, and how many got a reply."],
["audit","check","","Open their website on your phone","Is there a page for each main service and area? Is the phone number the same as on Google?"],
["audit","check","","Ask the AI tools 10 customer questions","Ask ChatGPT, Gemini and Perplexity the same 10 questions. Write down who is named and which websites the answers use."],
["audit","check","","Look for wrong listings","Search the business name and phone number. Write down any old address, wrong number or duplicate profile."],
["audit","check","","Pick the three biggest gaps","Each one needs a number or a fact you can show. Use only the gaps you really found."],
["audit","check","","Save the “before” pictures","Screenshot every result with the date showing. You’ll compare them on day 30."],
["audit","check","","Fill in “The audit” on this page","Paste the link from your audit tool, then add the numbers and the three gaps. The script and the proposal use them."],

["second","check","","Confirm the call this morning","Send a short message with the time in their time zone. Check that the other decision maker is coming."],
["second","check","","Read every number once more","Check the business names, the date and the three gaps. One wrong fact can lose the call."],
["second","check","","Have the agreement and payment request ready","You want to send both while you’re still on the call."],
["second","check","","Share only the audit window","Never share your whole screen. This page has your private notes on it."],
["second","say","","Start the call","Good morning {{first_name}}, thank you for making time. I’ll show you three things: how you look on Google Maps across {{area}}, what AI tools say when people ask for {{want}}, and the gap between you and {{competitor1}}.\n\nIf you like the plan, we can talk about working together. Is that fair?","2 minutes. Share the audit after they say yes."],
["second","say","","Their map","Each dot is a place where someone could be standing when they search for {{want}}. Green means you are in the top three. Red means you are far down the list.\n\nYou are in the top three at {{map_top}} of {{map_points}} points. What stands out to you?","4 minutes. Pause. Let them say it."],
["second","say","","The competitor’s map","This is the same search for {{competitor1}}. They are in the top three at {{rival_top}} of {{map_points}}. So when someone in {{area}} searches, they often see {{competitor1}} before they see you.","2 minutes. Only say the last sentence if the map shows it."],
["second","say","","Why it is happening","Three things explain most of it.\n\n{{gaps}}","4 minutes. Show the proof for each one."],
["second","say","","What AI tools say","I asked {{ai_asked}} questions your customers would ask. {{competitor1}} was named in {{ai_rival}}. You were named in {{ai_named}}.","3 minutes. Answers can change from day to day, so say when you checked."],
["second","ask","","What bothers them most","Of everything I’ve shown you, which one bothers you the most?","3 minutes. Write down their exact words. You use them next.","pain"],
["second","say","","The plan","You said: “{{their_words}}”. So that is where we start.\n\nWe rebuild your Google profile, build pages that match what people search for, and get you listed on the websites that AI tools read. These are the eight things we deliver in the first 30 days.","5 minutes. Open the proposal and read out the eight things."],
["second","say","","Be honest about results","I can’t promise you a position on Google. Nobody can, and Google doesn’t allow agencies to say it. What I can promise is the work, the dates, and this same map every month so you can see if it is moving. I’d judge it at 90 days, not at two weeks."],
["second","answer","","Can you guarantee number one?","No, and Google doesn’t allow any agency to promise that. What I commit to is the eight things on this checklist by day 30."],
["second","answer","","Who else have you done this for?","You would be one of our first clients in the US, so I won’t show you results I don’t have. What I can show you is the audit in front of you, and the plan with dates.","Once you have a real before and after map, and permission to show it, change this answer."],
["second","answer","","That map doesn’t look right","Let’s check it together. Search for {{want}} on your phone now. It can change with where you are standing, because distance is one of the things Google looks at. That’s why we check from many points.","If the audit is wrong, say so and offer to check it again."],
["second","answer","","We’ll fix this ourselves","You can, and the audit shows you where to start. The first gap is the one to do this week. Who would do it, and when? If it’s still open in a month, call me."],
["second","answer","","What do I have to do?","Three things. Add us as a manager on your Google profile, send us real photos of your jobs, and approve or correct each page within three working days. We do the rest."],
["second","answer","","Who owns the pages and the profile?","You do. The profile, the website pages and the listings are in your name from the first day."],

["close","say","","Say the price and ask","The program is {{price}} a month. At {{profit}} a customer, it pays for itself with {{cover}} new customers a month.\n\nWould you like us to start this week?","Stop talking. Let them answer first, however long it takes."],
["close","say","","When they say yes","Great. I’ll send the agreement and the payment request while we’re still on this call. The 30 days start once the payment and the access are in. Which email should I use?","Stay on the call until both have arrived."],
["close","say","","When they’re not ready","Thank you for being honest with me. Let’s take 15 minutes this week to decide either way. I’ll send the invite now.","Never end the call without a date. Put it in Next action."],
["close","answer","","That’s too expensive","I understand. You told me one new customer is worth about {{profit}}, so the program needs {{cover}} a month to pay for itself. Is it the total that worries you, or paying it all at once?\n\nIf it’s the total: Then this may not be the right time, and I’d rather say so now. Keep the audit. You can fix the first gap yourself this week.","Agree first, answer briefly, then ask a question. The price never changes.","","expensive"],
["close","answer","","Let me think about it","Of course. What would you like to be clearer on: the plan, the price or the timing?\n\nAnswer that one thing, then: Let’s take 15 minutes this week to decide either way. I’ll send the invite now."],
["close","answer","","Can you do it for less?","The price is the same for every client, so I can’t change it for one. If it doesn’t make sense against what a job is worth to you, I’d rather we don’t start."],
["close","answer","","Can we start with only one part?","There isn’t a smaller plan. The profile, the pages and the listings support each other, so doing one alone wouldn’t be a fair test. You can judge all of it at 90 days."],
["close","answer","","Send me the proposal and I’ll look at it","I’ll send it now, while we’re on the call. Is there anything in it that would stop you from going ahead?","Agree a day to talk before you hang up."],
["close","answer","","We’ll wait for the busy season","When does it usually pick up? Pages and reviews take time, and I’d judge the map at 90 days. So count back 90 days from then. Does that change when you’d want to start?"],
["close","answer","","What if it doesn’t work?","Then the map will show it, because you see the same points every month. I won’t hide a bad month from you. We’d look at what isn’t moving and change the plan together."],
["close","answer","","Do I pay for ads as well?","Only if you want ads. That money goes from you directly to Google, and it isn’t part of our fee."],
["close","answer","","How long am I tied in?","","No answer agreed yet. Your written playbook says the minimum term is still to decide. One option in it is 90 days, then 30 days’ notice to stop."],
["close","answer","","Do you give refunds?","","No answer agreed yet. Decide it with your lawyer, then write it here so everyone says the same thing."],
["close","check","","Send the proposal while you’re still talking","Add their own words, create the private link and send it."],
["close","check","","Send the agreement","A signed agreement comes before any work."],
["close","check","","Send the payment request","Ask them to pay by bank debit. It costs less than a card."],
["close","check","","Ask for Manager access to their Google profile","They stay the owner. Never ask for a password."],
["close","check","","Agree the day-30 call now","Put it in both calendars before you hang up."],
["close","check","","Write down why they said yes or no","Use their exact words. If they asked something new, add it to the playbook."]
]$book$::jsonb) with ordinality as x(e, i);
