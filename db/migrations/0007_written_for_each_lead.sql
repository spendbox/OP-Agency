-- Files for one lead (the gap check PDF, the team list, Local Falcon reports), and the emails and calls written from them.
alter table public.leads add column written jsonb not null default '{}'::jsonb;

create table public.lead_files (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  kind text not null check (kind in ('check', 'team', 'scan')),
  name text not null check (length(name) between 1 and 200),
  type text not null check (type in ('application/pdf', 'image/png', 'image/jpeg', 'text/csv')),
  size integer not null check (size between 1 and 3670016),
  data text not null check (length(data) <= 4900000), -- the file itself, as base64
  created_at timestamptz not null default now()
);
create index lead_files_lead_idx on public.lead_files (lead_id, kind, created_at);
create index lead_files_age_idx on public.lead_files (created_at);

-- Invited staff only. Visitors get nothing.
alter table public.lead_files enable row level security;
revoke all on public.lead_files from anon, authenticated;
grant all on public.lead_files to service_role;
grant select, insert, delete on public.lead_files to authenticated;
create policy staff on public.lead_files for all to authenticated using ((select private.is_staff())) with check ((select private.is_staff()));

-- Checklist steps that describe the old way. A step you changed yourself is kept.
update public.playbook p set title = n.title, body = n.body
from (values
  ('contact', 'Search for them on Google Maps', 'Put it in “What you found” on the Messages tab.',
   'Make the gap check', E'Open the lead’s Gap check tab and copy the prompt into Claude or ChatGPT. It makes two PDFs.\nUpload both, and let Claude read them.'),
  ('contact', 'Finish the team list before the PDF goes out', 'Open the Gap check tab. Work through “Check before sending”',
   'Check the facts before the PDF goes out', E'Work through the team list and open every link in the PDF.\nCorrect anything that is wrong under “Check the facts”, then press Save, these are right. The team list is never sent to the business.'),
  ('first', 'Read the questions for their industry', 'They are marked with the industry’s name',
   'Write the call for this business', 'Press Write the first call. It fits the questions to what the gap check found. Read them through once before you dial.'),
  ('audit', 'Run the map scan', 'Scan the client and both competitors on the same points.',
   'Run the map scan', E'Use Local Falcon, with their main service and the distance they gave.\nIn the report, find their Share of Local Voice and the competitor’s. Save the report as a PDF or a picture.'),
  ('audit', 'Ask the AI tools 10 customer questions', 'Ask ChatGPT, Gemini and Perplexity the same 10 questions.',
   'Run the AI scan', E'In Local Falcon, scan the same search on one AI tool. Save that report too. It shows how often the tool names them.\nNo credits left? Ask the AI tools 10 customer questions yourself, and type the counts on this page.'),
  ('audit', 'Fill in “The audit” on this page', 'Paste the link from the audit tool',
   'Upload the report and check the numbers', E'Add the Local Falcon report on this page and press Read it and write the call.\nThen compare every number with the report. The script and the proposal use them.')
) as n(stage, was, marker, title, body)
where p.niche_id is null and p.kind = 'check' and p.stage = n.stage and p.title = n.was and position(n.marker in p.body) > 0;

insert into public.playbook (stage, kind, title, body, tip, position)
select 'contact', 'check', 'Write the emails from the gap check', 'Open the Emails tab and press Write emails 1 to 4. Read each one before it goes out.', '',
  (select coalesce(max(position), 0) + 10 from public.playbook where stage = 'contact' and kind = 'check');

-- An AI scan asks one question from many places, so the old line would not be true for it.
update public.playbook set body = replace(body, 'We asked {{ai_asked}} questions your customers would ask.', 'We asked AI tools {{ai_asked}} times, the way your customers would.')
where kind = 'say' and position('We asked {{ai_asked}} questions your customers would ask.' in body) > 0;
