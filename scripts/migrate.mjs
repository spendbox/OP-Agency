// Runs before each build. Applies any new file in db/migrations once, in order.
import { readdirSync, readFileSync } from "node:fs";
import postgres from "postgres";
const url = process.env.POSTGRES_URL_NON_POOLING || process.env.DATABASE_URL || process.env.POSTGRES_URL;
if (!url) {
  if (process.env.VERCEL) { console.error("No database is connected to this Vercel project. See docs/SETUP.md."); process.exit(1); }
  console.log("No database address set, so database updates were skipped."); process.exit(0);
}
const clean = new URL(url); clean.search = "";
const local = ["127.0.0.1", "localhost"].includes(clean.hostname);
const sql = postgres(clean.toString(), { max: 1, prepare: false, ssl: local ? false : "require", onnotice() {} });
try {
  await sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(724000)`;
    await tx`create schema if not exists onepad_meta`;
    await tx`create table if not exists onepad_meta.migrations (name text primary key, at timestamptz not null default now())`;
    await tx`alter table onepad_meta.migrations enable row level security`;
    const done = new Set((await tx`select name from onepad_meta.migrations`).map((r) => r.name));
    for (const f of readdirSync("db/migrations").filter((f) => f.endsWith(".sql")).sort()) {
      if (done.has(f)) continue;
      await tx.unsafe(readFileSync(`db/migrations/${f}`, "utf8"));
      await tx`insert into onepad_meta.migrations (name) values (${f})`;
      console.log("Database updated:", f);
    }
    await tx`notify pgrst, 'reload schema'`;
  });
} finally { await sql.end(); }
