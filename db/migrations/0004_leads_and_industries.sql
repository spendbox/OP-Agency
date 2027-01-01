-- Lead lists from Outscraper, lead scores, the gap check, and ten industries marked "Selling now".
-- Words and decisions you have already changed yourself are kept as they are.

-- What came with an uploaded list (rating, reviews, map link), and what the gap check found
alter table public.leads add column info jsonb not null default '{}'::jsonb;
alter table public.leads add column research jsonb not null default '{}'::jsonb;

-- How ready a lead is to contact, out of 100. The database keeps it right by itself. The same sums are in lib/score.ts.
alter table public.leads add column score smallint not null generated always as (
  (case when email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' and coalesce(info ->> 'email_check', '') not in ('bad', 'other') then 30 else 0 end)
  + (case when btrim(contact) <> '' then 15 else 0 end)
  + (case when length(regexp_replace(phone, '[^0-9]', '', 'g')) >= 7 then 15 else 0 end)
  + (case when btrim(website) <> '' then 10 else 0 end)
  + (case when btrim(city) <> '' then 5 else 0 end)
  + (case when info ->> 'reviews' ~ '^[0-9]{1,9}$' then
      (case when (info ->> 'reviews')::integer = 0 then 5 when (info ->> 'reviews')::integer <= 50 then 15 when (info ->> 'reviews')::integer <= 150 then 8 else 3 end)
    else 0 end)
  + (case when info ->> 'rating' ~ '^[0-9](\.[0-9]{1,4})?$' then (case when (info ->> 'rating')::numeric >= 4 then 10 else 0 end) else 0 end)
) stored;
create index leads_score_idx on public.leads (score desc);

-- Six new industries. Their website pages stay off until someone presses "Put on website" under Niches.
insert into public.niches (slug, name, published, content, sales) values
('sunroom-builders', 'Sunroom builders', false, '{"service": "sunroom construction", "headline": "Be the sunroom builder people find before they call anyone else.", "intro": "When a family decides to add a sunroom, they compare a few builders on the map and call two or three. We help sunroom builders become one of those names.", "job_value": "A sunroom addition costs about $47,000 on average.", "job_source": "https://angi.com/articles/how-much-does-sunroom-cost.htm", "services": "Three-season rooms\nFour-season rooms\nScreened porches\nPatio enclosures\nSunroom repair", "questions": "Who builds sunrooms near me?\nHow much does a sunroom cost?\nWho is the best sunroom company in my area?", "look_for": "Whether the website has a page for patio enclosures"}'::jsonb, '{"status": "active", "job": "About $47,000 on average, $22,000 to $75,000 for most", "covers": "1 every two months", "agencies": "None found that serve only this trade", "note": "Outscraper search: sunroom contractor.\nGeneral agencies also sell to patio and window companies, so expect some competition.\nChoose independent builders. Skip national franchises.", "source": "https://angi.com/articles/how-much-does-sunroom-cost.htm", "value": "yes", "crowd": "yes"}'::jsonb),
('sport-court-builders', 'Sport court builders', false, '{"service": "pickleball and tennis court construction", "headline": "Be the court builder your whole region finds.", "intro": "Homeowners, clubs and towns search for someone who has built courts before. We help court builders show up on the map across every town they travel to.", "job_value": "A new pickleball court usually costs $20,000 to $50,000.", "job_source": "https://homeguide.com/costs/pickleball-court-cost", "services": "Pickleball courts\nTennis courts\nBasketball courts\nCourt resurfacing\nFencing and lighting", "questions": "Who builds pickleball courts near me?\nHow much does a pickleball court cost?\nWho resurfaces tennis courts in my area?", "look_for": "Whether the website has a page for court resurfacing"}'::jsonb, '{"status": "active", "job": "$20,000 to $50,000 for a pickleball court", "covers": "1 every two months", "agencies": "None found for builders. Some serve pickleball clubs and brands", "note": "Outscraper searches: tennis court construction company, pickleball court builder.\nBuilders often travel across a whole state, so check several towns.", "source": "https://homeguide.com/costs/pickleball-court-cost", "value": "yes", "crowd": "yes"}'::jsonb),
('geothermal-installers', 'Geothermal heating installers', false, '{"service": "geothermal heat pump installation", "headline": "Be the geothermal installer homeowners find first.", "intro": "People who want geothermal search for weeks before they call anyone. We help installers show up on the map and in the answers people get while they are still deciding.", "job_value": "A home geothermal system usually costs $15,000 to $40,000.", "job_source": "https://www.carrier.com/us/en/residential/hvac-resources/cost-buying-geothermal-heat-pump/", "services": "Geothermal heat pumps\nGround loop installation\nGeothermal repair\nSystem replacement\nHeating and cooling design", "questions": "Who installs geothermal heat pumps near me?\nHow much does a geothermal system cost?\nIs geothermal worth it where I live?", "look_for": "Whether geothermal is listed as a service on the Google profile"}'::jsonb, '{"status": "active", "job": "$15,000 to $40,000", "covers": "1 a month", "agencies": "None found for geothermal only. Many sell to heating and cooling firms", "note": "Outscraper search: geothermal heating contractor.\nChoose firms where geothermal is a main service. General heating and cooling companies already get many calls from agencies.", "source": "https://www.carrier.com/us/en/residential/hvac-resources/cost-buying-geothermal-heat-pump/", "value": "yes", "crowd": "yes"}'::jsonb),
('timber-frame-builders', 'Timber frame and log home builders', false, '{"service": "timber frame home construction", "headline": "Be the timber frame builder people find while they are still dreaming.", "intro": "A timber or log home starts with months of searching. We help builders show up on the map and in AI answers early, before the shortlist is made.", "job_value": "A finished custom timber frame home often costs $250 to $450 a square foot.", "job_source": "https://timberframehq.com/how-much-does-a-timber-frame-cost/", "services": "Timber frame homes\nLog homes\nTimber frame barns\nPavilions and porches\nLog home repair", "questions": "Who builds timber frame homes near me?\nHow much does a timber frame home cost?\nWho builds log cabins in my state?", "look_for": "Whether finished homes on the website say which town they are in"}'::jsonb, '{"status": "active", "job": "$250 to $450 a square foot for a finished home", "covers": "1 or 2 a year", "agencies": "None found for this trade only. Some general builder agencies list it", "note": "Outscraper searches: log home builder, timber frame builder.\nFew jobs, each worth a lot. Price the fee over a whole year. Skip firms that only sell kits across the country.", "source": "https://timberframehq.com/how-much-does-a-timber-frame-cost/", "value": "yes", "crowd": "yes"}'::jsonb),
('horse-barn-and-arena-builders', 'Horse barn and riding arena builders', false, '{"service": "horse barn and riding arena construction", "headline": "Be the barn and arena builder horse owners find first.", "intro": "Horse owners ask around, then they search. We help barn and arena builders show up on the map across every county they build in.", "job_value": "An indoor riding arena costs about $150,000 on average.", "job_source": "https://homeadvisor.com/cost/additions-and-remodels/indoor-riding-arena", "services": "Horse barns\nIndoor riding arenas\nOutdoor arenas and footing\nRun-in sheds\nFencing", "questions": "Who builds horse barns near me?\nHow much does an indoor riding arena cost?\nWho builds riding arenas in my state?", "look_for": "Whether the website has a page for riding arenas"}'::jsonb, '{"status": "active", "job": "About $150,000 on average for an indoor arena", "covers": "1 or 2 a year", "agencies": "None found for builders. A few serve horse businesses in general", "note": "Outscraper searches: horse barn builder, riding arena builder.\nSome firms here also build pole barns. Check the lead list first so nobody is contacted twice.", "source": "https://homeadvisor.com/cost/additions-and-remodels/indoor-riding-arena", "value": "yes", "crowd": "yes"}'::jsonb),
('house-lifting-contractors', 'House lifting contractors', false, '{"service": "house lifting", "headline": "Be the house lifter people find when the water comes.", "intro": "After a flood, or when a new flood map comes out, owners search for someone who can raise a home safely. We help house lifters show up on the map all along the coast and the river.", "job_value": "Raising a home above a flood zone usually costs $20,000 to $80,000.", "job_source": "https://angi.com/articles/how-much-does-it-cost-raise-house.htm", "services": "House lifting\nFlood elevation\nHouse moving\nNew foundations and piers\nHouse leveling", "questions": "Who raises houses near me?\nHow much does it cost to raise a house?\nWho lifts homes above the flood level in my area?", "look_for": "Whether the website has a page for flood elevation"}'::jsonb, '{"status": "active", "job": "$20,000 to $80,000 above a flood zone", "covers": "1 a month", "agencies": "One found that targets this trade", "note": "Outscraper searches: house lifting contractor, structural mover.\nStart with coastal and river towns. Some jobs wait on grants, so ask how long a job takes to get paid.", "source": "https://angi.com/articles/how-much-does-it-cost-raise-house.htm", "value": "yes", "crowd": "yes"}'::jsonb)
on conflict (slug) do nothing;

-- Water wells and home elevators move up to "Selling now", unless their decision was already changed
update public.niches set sales = sales || '{"status": "active"}'::jsonb
  || case when sales ->> 'note' = 'Add in month two, after the first two industries.' then '{"note": "Outscraper search: well drilling contractor.\nThe smallest job of the ten, so choose drillers who cover several counties."}'::jsonb else '{}'::jsonb end
where slug = 'water-well-drillers' and sales ->> 'status' = 'next';

update public.niches set content = '{"headline": "Be the home elevator installer families find first.", "intro": "People look for a home elevator when the stairs become hard, or when they plan a home to grow old in. We help installers show up on the map and in AI answers when that search starts.", "job_value": "A home elevator usually starts at about $30,000 installed.", "job_source": "https://www.savaria.com/news/how-much-is-a-home-elevator", "services": "Home elevators\nStair lifts\nWheelchair lifts\nElevator repair\nElevator servicing", "questions": "Who installs home elevators near me?\nHow much does a home elevator cost?\nWho repairs home elevators in my area?"}'::jsonb || content, sales = sales || '{"status": "active"}'::jsonb
  || case when sales ->> 'note' like 'In reserve because few people search for them.%' then '{"note": "Outscraper search: home elevator installer.\nFew people search for them: the biggest local search term gets about 1,600 searches a month across the US. Choose installers who cover a whole state."}'::jsonb else '{}'::jsonb end
where slug = 'home-elevator-installers' and sales ->> 'status' = 'reserve';

-- Neutral wording in the playbook notes. Only these exact phrases change, so wording edited by hand stays. Spoken lines are not touched.
do $n$ declare p jsonb; begin
  for p in select * from jsonb_array_elements($j$[
    ["Check it yourself today.", "Look at it again today."],
    ["because you can’t see anyone’s calls", "because nobody can see another business’s calls"],
    ["Call during their business hours, not yours.", "Call during their business hours."],
    ["Only say this if it’s true. If the number came from their website, say that.", "Say this only when it’s true. If the number came from their website, say that."],
    ["Put the time in Next action before you do anything else.", "Put the time in Next action straight away."],
    ["Write down two real things you noticed, so your questions are about their business.", "Write down two real things from them, so the questions are about their business."],
    ["You need time to run the audit first.", "The audit has to be made first."],
    ["They should talk more than you do.", "They should do most of the talking."],
    ["You can use it on the second call.", "It helps on the second call."],
    ["Get two names. You need them for the audit.", "Get two names. The audit needs them."],
    ["Let them correct you. Fix the answers before you go on.", "Let them correct it. Fix the answers before going on."],
    ["before you hang up", "before hanging up"],
    ["while you’re still on the call", "while still on the call"],
    ["Decide whether you’ll take", "Decide whether to take"],
    ["the distance they gave you", "the distance they gave"],
    ["Open their website on your phone", "Open their website on a phone"],
    ["Each one needs a number or a fact you can show. Use only the gaps you really found.", "Each one needs a number or a fact that can be shown. Use only gaps that were really found."],
    ["You’ll compare them on day 30.", "They are compared on day 30."],
    ["Paste the link from your audit tool", "Paste the link from the audit tool"],
    ["You want to send both", "Both are sent"],
    ["Never share your whole screen. This page has your private notes on it.", "Never share the whole screen. This page has private notes on it."],
    ["so say when you checked", "so say the date of the check"],
    ["You use them next.", "They are used next."],
    ["Once you have a real before and after map", "Once there is a real before and after map"],
    ["Your written playbook says", "The written playbook says"],
    ["Decide it with your lawyer", "Decide it with a lawyer"],
    ["Send the proposal while you’re still talking", "Send the proposal while still on the call"],
    ["matches what you searched", "matches the search"]
  ]$j$::jsonb) loop
    update public.playbook set title = case when kind = 'check' then replace(title, p ->> 0, p ->> 1) else title end,
      body = case when kind = 'check' then replace(body, p ->> 0, p ->> 1) else body end, tip = replace(tip, p ->> 0, p ->> 1)
    where (kind = 'check' and (position(p ->> 0 in title) > 0 or position(p ->> 0 in body) > 0)) or position(p ->> 0 in tip) > 0;
  end loop;
  update public.playbook set title = 'Why we called' where kind = 'say' and title = 'Why you called';
end $n$;

-- One email can be recorded as sent only once for each lead, even if two people press Send now at the same moment. Counts from now on.
do $u$ begin
  execute format('create unique index activities_email_once_idx on public.activities (lead_id, body) where kind = ''email'' and created_at > %L::timestamptz', now());
end $u$;
