-- Makes barndominium builders their own niche, and updates the scripts for the PDF that goes out before the first call.
-- Words you have already changed yourself are kept as they are.

-- 1. The new niche. It copies the pole barn page's on or off setting.
insert into public.niches (slug, name, published, archived, content, sales)
select 'barndominium-builders', 'Barndominium builders', n.published, false, $j${
  "service": "barndominium construction",
  "headline": "Be the barndominium builder your county finds first.",
  "intro": "When a family decides to build a barndominium, they search on their phone and call the names at the top of the map. We help barndominium builders become one of those names.",
  "services": "Barndominium homes\nShop houses\nShell and dry-in packages\nMetal building homes\nFloor plans and design",
  "questions": "Who builds barndominiums near me?\nHow much does it cost to build a barndominium?\nHow long does it take to build a barndominium?\nWho is the best barndominium builder in my county?",
  "job_value": "A barndominium costs about $230,000 to build on average.",
  "job_source": "https://www.angi.com/articles/barndominium-cost.htm",
  "look_for": "No page just for barndominiums, or finished homes shown with no town or size"
}$j$::jsonb, $j${
  "status": "active", "value": "yes", "crowd": "yes",
  "job": "About $230,000 for a barndominium",
  "agencies": "One works mainly with barn and barndominium builders",
  "reviews": "About 7 to 31 in Tennessee, far more for some in Texas",
  "source": "https://www.angi.com/articles/barndominium-cost.htm",
  "note": "Made its own niche on 1 January 2027. Check five cities on Google Maps before ticking the map test, because reviews vary a lot by state. Some names that come up only sell plans or kits, so look for finished homes."
}$j$::jsonb
from public.niches n where n.slug = 'pole-barn-builders'
on conflict (slug) do nothing;

-- 2. The pole barn niche goes back to pole barns only.
update public.niches set
  name = case when name = 'Pole barn and barndominium builders' then 'Pole barn builders' else name end,
  content = content
    || case when content ->> 'headline' = 'Be the barn and barndominium builder your county finds first.'
      then '{"headline": "Be the pole barn builder your county finds first."}'::jsonb else '{}'::jsonb end
    || case when content ->> 'intro' = 'When someone two towns over decides to build a barn or a barndominium, they search on their phone and call the names at the top of the map. We help builders become one of those names.'
      then '{"intro": "When someone two towns over decides to build a barn, they search on their phone and call the names at the top of the map. We help pole barn builders become one of those names."}'::jsonb else '{}'::jsonb end
    || case when content ? 'services' then jsonb_build_object('services', (select coalesce(string_agg(x, E'\n' order by i), '') from regexp_split_to_table(content ->> 'services', E'\r?\n') with ordinality as t(x, i) where trim(x) <> 'Barndominiums')) else '{}'::jsonb end
    || case when content ? 'questions' then jsonb_build_object('questions', (select coalesce(string_agg(x, E'\n' order by i), '') from regexp_split_to_table(content ->> 'questions', E'\r?\n') with ordinality as t(x, i) where trim(x) not in ('Who builds barndominiums near me?', 'How much does it cost to build a barndominium?'))) else '{}'::jsonb end,
  sales = sales
    || case when sales ->> 'job' = '$36,000 to $96,000 for a 40x60 barn. About $230,000 for a barndominium'
      then '{"job": "$36,000 to $96,000 for a 40x60 barn"}'::jsonb else '{}'::jsonb end
    || case when sales ? 'note' then jsonb_build_object('note', (select coalesce(string_agg(x, E'\n' order by i), '') from regexp_split_to_table(sales ->> 'note', E'\r?\n') with ordinality as t(x, i) where x not like 'Barndominium builders added on 31 December 2026.%')) else '{}'::jsonb end
where slug = 'pole-barn-builders';

-- 3. Leads that are clearly barndominium builders move across. Clients stay where they are.
update public.leads l set niche_id = b.id from public.niches p, public.niches b
where p.slug = 'pole-barn-builders' and b.slug = 'barndominium-builders' and l.niche_id = p.id and l.stage <> 'won'
  and concat_ws(' ', l.business, l.website, l.facts ->> 'service', l.info ->> 'type') ~* 'barndo';

-- 4. The barndominium lines in the playbook move to the new niche.
update public.playbook x set niche_id = b.id from public.niches p, public.niches b
where p.slug = 'pole-barn-builders' and b.slug = 'barndominium-builders' and x.niche_id = p.id
  and x.title in ('Barndominium builder? Use the right search words', 'Check that they really build', 'Barns or homes', 'We only build a few homes a year', 'Our buyers find us on Facebook', 'Buyers can’t get a loan for a barndominium');
update public.playbook x set archived = true from public.niches b
where b.slug = 'barndominium-builders' and x.niche_id = b.id and x.title = 'Barndominium builder? Use the right search words' and x.body like '%change Service to “barndominium construction”%';
update public.playbook x set title = 'Homes or shells', body = 'Do you build the whole home, or the shell for someone else to finish? Which would you like more of?', tip = 'This changes the profit figure. Use the profit on the kind they want more of.'
from public.niches b where b.slug = 'barndominium-builders' and x.niche_id = b.id and x.title = 'Barns or homes' and x.body = 'Do you build barndominiums as well as barns? Which would you like more of?';

-- 5. The scripts now fit a PDF that arrives before the first call. Only untouched wording changes.
update public.playbook x set body = n.b, tip = coalesce(n.t, x.tip) from (values
  ('contact', 'say', 'Why we called',
   E'We help {{niche}} show up higher on the map and on AI tools like ChatGPT. I’m not asking you to buy anything today.\n\nI’d like 15 minutes to ask you a few questions, then I’ll prepare a free check of where you show up against your competitors. Is Tuesday at 10 or Wednesday at 2 better for you?',
   E'We help {{niche}} show up higher on the map and on AI tools like ChatGPT, in their own town and the towns around it. I’m not asking you to buy anything today.\n\nI’ve put together a short PDF on how easy {{business}} is to find, and what I’d fix first. It’s yours to keep. I’d like 15 minutes to go through it and ask you a few questions. Is Tuesday at 10 or Wednesday at 2 better for you?',
   'The only goal is the 15-minute call. Send the PDF before you hang up, if it hasn’t gone yet.'),
  ('contact', 'say', 'If it goes to voicemail',
   E'Hello {{first_name}}, my name is {{your_name}}, from {{agency}}. I searched for {{service}} in {{area}} on Google Maps, and I’d like to show you what I found.\n\nI’ll send you a short email with my number. Thank you.',
   E'Hello {{first_name}}, my name is {{your_name}}, from {{agency}}. I searched for {{service}} in {{area}} on Google Maps, and I’ve put what I found about {{business}} in a short PDF.\n\nI’ll email it to you now, with my number. Thank you.',
   'Then send Email 1 with the PDF the same day.'),
  ('contact', 'say', 'When they agree to a time',
   E'Thank you, {{first_name}}. I’ll send the invite now. Which email should I use?\n\nIs there anyone else who helps you decide on marketing? They’re welcome to join.',
   E'Thank you, {{first_name}}. I’ll send the invite and the PDF now. Which email should I use?\n\nIs there anyone else who helps you decide on marketing? They’re welcome to join.', null),
  ('first', 'say', 'Open',
   'Thank you for making time, {{first_name}}. I’ll ask a few questions about the business, then tell you what I’d check for you. We should be done in 15 minutes. Is that okay?',
   E'Thank you for making time, {{first_name}}. Did you get a chance to look at the PDF I sent? What stood out to you?\n\nI’ll ask a few questions about the business, then tell you what I’d look at next. We should be done in 15 minutes. Is that okay?',
   'If they haven’t opened it, send it again now and go through the first page together. They should do most of the talking.'),
  ('first', 'say', 'Book the second call',
   E'I’ll check where you show up on the map across {{area}}, your profile and reviews against {{competitors}}, and what ChatGPT says when people ask for {{want}}.\n\nIt will be ready in two days. Can we meet on video this week? Kindly bring the other decision maker along, so you both see it at once.',
   E'The PDF looked at your website and a few searches. Next I’ll do the full check: where you show up on the map from many points across {{area}}, your profile and reviews against {{competitors}}, and what ChatGPT says when people ask for {{want}}.\n\nIt will be ready in two days. Can we meet on video this week? Kindly bring the other decision maker along, so you both see it at once.', null)
) as n(stage, kind, title, was, b, t)
where x.niche_id is null and x.stage = n.stage and x.kind = n.kind and x.title = n.title and replace(x.body, E'\r', '') = n.was;

insert into public.playbook (stage, kind, title, body, tip, position)
select v.stage, v.kind, v.title, v.body, v.tip, (select coalesce(max(position), 0) from public.playbook p where p.stage = v.stage and p.kind = v.kind) + v.i * 10
from (values
  (1, 'contact', 'check', 'Finish the team list before the PDF goes out', E'Open the Gap check tab. Work through “Check before sending”, and open every link in the PDF.\nTake out anything you can’t see for yourself. The team list is never sent to the business.', ''),
  (2, 'first', 'answer', 'How did you put this PDF together?', 'We use software to go through your website and the search results, then one of us checks each point before it goes out. Every point has a link, so you can see it for yourself. Was anything in it wrong?', 'Always be straight about this. If something is wrong, thank them and fix it.')
) as v(i, stage, kind, title, body, tip);

-- 6. If the emails were ever saved in Settings with the old Email 1, let the new one show.
update public.settings set data = jsonb_set(data, '{templates}', (
  select coalesce(jsonb_agg(t), '[]'::jsonb) from jsonb_array_elements(data -> 'templates') t
  where not (t ->> 'key' = 'email1' and position('then prepare a free check of where you show up across {{city}}' in t ->> 'body') > 0)))
where id = 1 and jsonb_typeof(data -> 'templates') = 'array';
