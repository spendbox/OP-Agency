-- Adds barndominium builders to the pole barn industry, on the website and in the playbook.
-- Words you have already changed yourself are kept as they are.

update public.niches set
  name = case when name = 'Pole barn builders' then 'Pole barn and barndominium builders' else name end,
  content = content
    || case when content ->> 'headline' = 'Be the pole barn builder your county finds first.'
      then '{"headline": "Be the barn and barndominium builder your county finds first."}'::jsonb else '{}'::jsonb end
    || case when content ->> 'intro' = 'When someone two towns over decides to build a barn, they search on their phone and call the names at the top of the map. We help pole barn builders become one of those names.'
      then '{"intro": "When someone two towns over decides to build a barn or a barndominium, they search on their phone and call the names at the top of the map. We help builders become one of those names."}'::jsonb else '{}'::jsonb end
    || case when coalesce(content ->> 'services', '') !~* 'barndominium'
      then jsonb_build_object('services', concat_ws(E'\n', nullif(content ->> 'services', ''), 'Barndominiums')) else '{}'::jsonb end
    || case when coalesce(content ->> 'questions', '') !~* 'barndominium'
      then jsonb_build_object('questions', concat_ws(E'\n', nullif(content ->> 'questions', ''), 'Who builds barndominiums near me?', 'How much does it cost to build a barndominium?')) else '{}'::jsonb end,
  sales = sales
    || case when sales ->> 'job' = '$36,000 to $96,000 for a 40x60 barn'
      then '{"job": "$36,000 to $96,000 for a 40x60 barn. About $230,000 for a barndominium"}'::jsonb else '{}'::jsonb end
    || case when coalesce(sales ->> 'note', '') !~* 'barndominium'
      then jsonb_build_object('note', concat_ws(E'\n', nullif(sales ->> 'note', ''), 'Barndominium builders added on 31 December 2026. The review and agency numbers here are for pole barn builders. For barndominiums, check five cities on Google Maps first: directories showed about 7 to 31 reviews in Tennessee, and far more for some builders in Texas. One agency we found works mainly with barn and barndominium builders. Average price: https://www.angi.com/articles/barndominium-cost.htm')) else '{}'::jsonb end
where slug = 'pole-barn-builders';

-- Each line: stage, kind, title, words, private note
insert into public.playbook (stage, kind, niche_id, title, body, tip, position)
select e ->> 0, e ->> 1, n.id, e ->> 2, e ->> 3, coalesce(e ->> 4, ''),
  coalesce(
    -- The new question goes right after "Buyers and sizes", in the middle of the call and not after the goodbye.
    (select min(p.position) + 5 from public.playbook p where e ->> 1 = 'ask' and p.niche_id = n.id and p.stage = 'first' and p.kind = 'ask' and p.title = 'Buyers and sizes'),
    (select coalesce(max(p.position), 0) from public.playbook p where p.stage = e ->> 0 and p.kind = e ->> 1) + x.i * 10)
from public.niches n, jsonb_array_elements($book$[
["contact","check","Barndominium builder? Use the right search words","Search for “barndominium builder” near their town, not “pole barn”.\nOn the Messages tab, change Service to “barndominium construction” so every email and script matches what you searched."],
["contact","check","Check that they really build","Some names that come up only sell plans or kits. Look for finished homes in their own photos first."],
["first","ask","Barns or homes","Do you build barndominiums as well as barns? Which would you like more of?","If it’s homes, change Service on the Messages tab and use the profit on one home."],
["first","answer","We only build a few homes a year","Then you don’t need a lot of calls, only a few of the right ones. Roughly what does one finished home bring you in profit?\n\nIf it covers the fee: Then one or two more a year could matter. Shall I check who shows up when people near you search for one?","Our price is monthly, so work it out over the whole year with them. If it doesn’t cover it, say so."],
["first","answer","Our buyers find us on Facebook","Keep doing that. When someone sees one of your homes there and looks you up on Google, what do they find? That’s what I’d like to check for you."],
["first","answer","Buyers can’t get a loan for a barndominium","That’s one for their lender, so I won’t guess. What do you tell people who ask? If you have a clear answer, it’s worth putting on your website, because it’s a question buyers are likely to have.","We don’t give advice about loans."]
]$book$::jsonb) with ordinality as x(e, i)
where n.slug = 'pole-barn-builders';
