-- Onepad database. Every table has row level security. Visitors (anon) get nothing:
-- the public site reads through the server, and staff read as themselves.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  name text not null default '',
  role text not null default 'member' check (role in ('owner', 'member')),
  active boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.settings (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.settings (id) values (1);

create table public.niches (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) between 2 and 60),
  name text not null check (length(trim(name)) between 2 and 80),
  published boolean not null default false,
  archived boolean not null default false,
  content jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  niche_id uuid references public.niches (id) on delete restrict,
  business text not null check (length(trim(business)) between 1 and 160),
  contact text not null default '',
  email text not null default '',
  phone text not null default '',
  website text not null default '',
  city text not null default '',
  source text not null default 'manual' check (source in ('manual', 'import', 'website')),
  stage text not null default 'new' check (stage in ('new', 'contacted', 'discovery_booked', 'discovery_done',
    'audit_ready', 'video_booked', 'proposal_sent', 'won', 'lost')),
  do_not_contact boolean not null default false,
  next_action text not null default '',
  next_action_on date,
  video_call_at text not null default '',
  split_offered boolean not null default false,
  facts jsonb not null default '{}'::jsonb,
  discovery jsonb not null default '{}'::jsonb,
  audit jsonb not null default '{}'::jsonb,
  proposal jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index leads_stage_idx on public.leads (stage);
create index leads_niche_idx on public.leads (niche_id);
create index leads_next_idx on public.leads (next_action_on);

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  user_id uuid default auth.uid(),
  kind text not null check (kind in ('note', 'email', 'call', 'stage', 'system')),
  body text not null default '',
  created_at timestamptz not null default now()
);
create index activities_lead_idx on public.activities (lead_id, created_at desc);

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null unique references public.leads (id) on delete restrict,
  niche_id uuid references public.niches (id) on delete restrict,
  business text not null,
  status text not null default 'active' check (status in ('active', 'paused', 'ended')),
  signed_on date not null default current_date,
  started_on date,
  review_link text not null default '',
  created_at timestamptz not null default now()
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  key text not null default '',
  month int not null default 1 check (month >= 1),
  position int not null default 0,
  day int not null default 1,
  title text not null check (length(trim(title)) > 0),
  how text not null default '',
  done_when text not null default '',
  needs_approval boolean not null default false,
  sent_on date,
  done_on date,
  note text not null default '',
  created_at timestamptz not null default now()
);
create index tasks_client_idx on public.tasks (client_id, month, position);
create unique index tasks_once_idx on public.tasks (client_id, month, key) where key <> '';

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  title text not null,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete restrict,
  label text not null,
  period text not null,
  amount numeric(10, 2) not null check (amount > 0),
  due_on date,
  waits_for_delivery boolean not null default false,
  paid_on date,
  note text not null default '',
  created_at timestamptz not null default now(),
  unique (client_id, period)
);

create table public.shares (
  id uuid primary key default gen_random_uuid(),
  token text not null unique check (length(token) >= 40),
  kind text not null check (kind in ('audit', 'proposal', 'report')),
  lead_id uuid references public.leads (id) on delete cascade,
  report_id uuid references public.reports (id) on delete cascade,
  expires_at timestamptz not null,
  cancelled_at timestamptz,
  last_viewed_at timestamptz,
  created_at timestamptz not null default now(),
  check ((kind = 'report') = (report_id is not null) and (kind <> 'report') = (lead_id is not null))
);

create table public.form_hits (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  created_at timestamptz not null default now()
);
create index form_hits_idx on public.form_hits (created_at, ip_hash);

-- Who is asking
create function private.is_staff() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.profiles where id = auth.uid() and active) $$;
create function private.is_owner() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.profiles where id = auth.uid() and active and role = 'owner') $$;
revoke all on function private.is_staff(), private.is_owner() from public;
grant execute on function private.is_staff(), private.is_owner() to authenticated;

-- The first account becomes the owner. Any later account starts switched off, and only
-- works once the owner invites it, so a stray sign-up can't see anything.
create function private.new_user() returns trigger language plpgsql security definer set search_path = '' as $$
declare first boolean;
begin
  perform pg_advisory_xact_lock(724001);
  select not exists (select 1 from public.profiles) into first;
  insert into public.profiles (id, email, role, active)
  values (new.id, lower(coalesce(new.email, '')), case when first then 'owner' else 'member' end, first);
  return new;
end $$;
create trigger onepad_new_user after insert on auth.users for each row execute function private.new_user();

-- There must always be one active owner
create function private.keep_owner() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(724001);
  if old.role = 'owner' and old.active and not (new.role = 'owner' and new.active)
    and not exists (select 1 from public.profiles where id <> old.id and role = 'owner' and active) then
    raise exception 'There must be at least one owner.';
  end if;
  return new;
end $$;
create trigger onepad_keep_owner before update on public.profiles for each row execute function private.keep_owner();

-- A lead only becomes "won" by turning it into a client
create function private.guard_won() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.stage = 'won' and old.stage <> 'won'
    and not exists (select 1 from public.clients where lead_id = new.id) then
    raise exception 'Turn the proposal into a client to mark this as won.';
  end if;
  return new;
end $$;
create trigger onepad_guard_won before update of stage on public.leads for each row execute function private.guard_won();

-- The second half of a split first month falls due when every month 1 task is delivered
create function private.delivery_due() returns trigger language plpgsql security definer set search_path = '' as $$
declare c uuid := coalesce(new.client_id, old.client_id); finished boolean;
begin
  select count(*) > 0 and bool_and(done_on is not null) into finished
    from public.tasks where client_id = c and month = 1;
  update public.payments set due_on = case when finished then coalesce(due_on, current_date) end
    where client_id = c and waits_for_delivery and paid_on is null;
  return null;
end $$;
create trigger onepad_delivery_due after insert or update of done_on or delete on public.tasks
  for each row execute function private.delivery_due();

-- Turn a lead into a client in one step. Safe to click twice.
create function public.win_lead(p_lead uuid, p_tasks jsonb, p_split boolean, p_price numeric, p_deposit numeric)
returns uuid language plpgsql security definer set search_path = '' as $$
declare l public.leads; c uuid;
begin
  if not private.is_staff() then raise exception 'Not allowed'; end if;
  select * into l from public.leads where id = p_lead for update;
  if l.id is null then raise exception 'Lead not found'; end if;
  select id into c from public.clients where lead_id = p_lead;
  if c is not null then return c; end if;
  if p_split and not l.split_offered then raise exception 'The split was not offered on this lead.'; end if;
  insert into public.clients (lead_id, niche_id, business) values (l.id, l.niche_id, l.business) returning id into c;
  insert into public.tasks (client_id, key, month, position, day, title, how, done_when, needs_approval)
    select c, coalesce(t ->> 'key', ''), 1, i::int, (t ->> 'day')::int, t ->> 'title', coalesce(t ->> 'how', ''),
      coalesce(t ->> 'done_when', ''), coalesce((t ->> 'needs_approval')::boolean, false)
    from jsonb_array_elements(p_tasks) with ordinality as x(t, i);
  if p_split then
    insert into public.payments (client_id, label, period, amount, due_on, waits_for_delivery) values
      (c, 'Month 1, to start', '1a', p_deposit, current_date, false),
      (c, 'Month 1, on delivery', '1b', p_price - p_deposit, null, true);
  else
    insert into public.payments (client_id, label, period, amount, due_on) values (c, 'Month 1', '1', p_price, current_date);
  end if;
  update public.leads set stage = 'won', next_action = '', next_action_on = null where id = p_lead;
  insert into public.activities (lead_id, kind, body) values (p_lead, 'stage', 'Won. Client created.');
  return c;
end $$;
revoke all on function public.win_lead(uuid, jsonb, boolean, numeric, numeric) from public, anon;
grant execute on function public.win_lead(uuid, jsonb, boolean, numeric, numeric) to authenticated;

-- Access rules
do $$ declare t text; begin
  foreach t in array array['profiles', 'settings', 'niches', 'leads', 'activities', 'clients', 'tasks', 'reports', 'payments', 'shares', 'form_hits'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
  foreach t in array array['niches', 'leads', 'activities', 'clients', 'tasks', 'reports', 'shares'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy staff on public.%I for all to authenticated using ((select private.is_staff())) with check ((select private.is_staff()))', t);
  end loop;
end $$;
grant select, update on public.profiles, public.settings to authenticated;
grant select, insert, update, delete on public.payments to authenticated;
create policy read on public.profiles for select to authenticated using (id = (select auth.uid()) or (select private.is_staff()));
create policy owner_edit on public.profiles for update to authenticated using ((select private.is_owner())) with check ((select private.is_owner()));
create policy read on public.settings for select to authenticated using ((select private.is_staff()));
create policy owner_edit on public.settings for update to authenticated using ((select private.is_owner())) with check ((select private.is_owner()));
create policy owner_only on public.payments for all to authenticated using ((select private.is_owner())) with check ((select private.is_owner()));

-- Starting niches from the playbook
insert into public.niches (slug, name, published, content) values
('pole-barn-builders', 'Pole barn builders', true, '{
  "service": "pole barn construction", "headline": "Be the pole barn builder your county finds first.",
  "intro": "When someone two towns over decides to build a barn, they search on their phone and call the names at the top of the map. We help pole barn builders become one of those names.",
  "job_value": "A 40x60 pole barn usually costs $36,000 to $96,000. For most builders, one extra job every couple of months is worth chasing.",
  "job_source": "https://homeguide.com/costs/40x60-pole-barn-cost",
  "services": "Horse barns\nWorkshops and garages\nFarm and equipment storage\nBarndominiums\nCommercial post-frame buildings",
  "questions": "Who builds pole barns near me?\nHow much does a 40x60 pole barn cost?\nWho is the best post-frame builder in my county?",
  "look_for": "Your Google review count against the competitor who shows up first"}'),
('dock-and-seawall-builders', 'Dock and seawall builders', true, '{
  "service": "dock and seawall construction", "headline": "Be the dock and seawall builder the whole shoreline finds.",
  "intro": "Waterfront owners search when a storm takes a dock or a seawall starts to lean. We help marine builders show up on the map all along the water, not only near the yard.",
  "job_value": "A dock costs about $15,000, and a seawall usually runs $15,000 to $60,000.",
  "job_source": "https://homeguide.com/costs/seawall-cost",
  "services": "New docks\nDock repair\nSeawall construction\nSeawall repair\nBoat lifts and pilings",
  "questions": "Who repairs seawalls near me?\nHow much does a new dock cost?\nWho installs boat lifts in my area?",
  "look_for": "Whether your website has a page for seawall repair"}'),
('water-well-drillers', 'Water well drillers', false, '{
  "service": "water well drilling", "headline": "Be the well driller people find before the tap runs dry.",
  "intro": "A new build needs a well, or an old pump stops on a Sunday. Either way, the search starts on a phone. We help well drillers show up on the map across every county they serve.",
  "job_value": "A drilled well costs about $9,200.",
  "job_source": "https://homeguide.com/costs/well-drilling-cost",
  "services": "New water wells\nWell pump repair\nWell inspection\nWater testing\nPressure tanks",
  "questions": "Who drills water wells near me?\nHow much does it cost to drill a well?\nWho can fix a well pump today?",
  "look_for": "Whether your Google profile lists well pump repair as a service"}');
