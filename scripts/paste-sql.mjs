// Prints one migration as SQL that is safe to paste into Supabase: all or nothing, and it refuses to run twice.
// Use: node scripts/paste-sql.mjs 0001_init.sql
import { readFileSync } from "node:fs";
const f = process.argv[2]; if (!/^\d{4}_\w+\.sql$/.test(f ?? "")) throw new Error("Give a file name from db/migrations");
console.log(`-- Onepad database: ${f}
begin;
create schema if not exists onepad_meta;
create table if not exists onepad_meta.migrations (name text primary key, at timestamptz not null default now());
alter table onepad_meta.migrations enable row level security;
do $$ begin
  if exists (select 1 from onepad_meta.migrations where name = '${f}') then
    raise exception 'This SQL has already been run. Nothing was changed, and you can carry on.';
  end if;
end $$;

${readFileSync(`db/migrations/${f}`, "utf8").trim()}

insert into onepad_meta.migrations (name) values ('${f}');
notify pgrst, 'reload schema';
commit;`);
