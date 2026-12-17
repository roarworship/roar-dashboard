// Applies supabase/migrations/*.sql in order, once each. Runs during the Vercel production build.
import postgres from "postgres";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const url = process.env.POSTGRES_URL_NON_POOLING_IPV4 || process.env.POSTGRES_URL;
if (!url) {
  console.log("[migrate] No database URL; skipping.");
  process.exit(0);
}
const sql = postgres(url.replace(/[?&]supa=[^&]*/, ""), { ssl: "require", prepare: false, max: 1, onnotice: () => {} });
const dir = join(process.cwd(), "supabase", "migrations");
try {
  await sql`create table if not exists public._migrations (name text primary key, applied_at timestamptz default now())`;
  await sql`alter table public._migrations enable row level security`;
  const done = new Set((await sql`select name from public._migrations`).map((r) => r.name));
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    if (done.has(f)) continue;
    console.log(`[migrate] applying ${f}`);
    await sql.begin(async (tx) => {
      await tx.unsafe(readFileSync(join(dir, f), "utf8"));
      await tx`insert into public._migrations (name) values (${f})`;
    });
  }
  console.log("[migrate] up to date");
} finally {
  await sql.end();
}
