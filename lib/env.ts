// Vercel's Supabase connection has used more than one name for these over time, so accept each.
// Spaces, line breaks and quotes picked up while pasting are removed. scripts/migrate.mjs does the same.
const tidy = (v?: string) => v?.trim().replace(/^["']|["']$/g, "").trim();
const pick = (...v: (string | undefined)[]) => { const x = v.map(tidy).find(Boolean); if (!x) throw new Error("The database is not connected yet. See docs/SETUP.md."); return x; };
export const env = {
  url: () => new URL(pick(process.env.SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_URL)).origin,
  publishable: () => pick(process.env.SUPABASE_PUBLISHABLE_KEY, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, process.env.SUPABASE_ANON_KEY, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  gmail: () => tidy(process.env.GMAIL_APP_PASSWORD)?.replace(/\s/g, "") || "", // Google shows it with spaces
  outreach: () => tidy(process.env.OUTREACH_APP_PASSWORD)?.replace(/\s/g, "") || "",
  claude: () => tidy(process.env.ANTHROPIC_API_KEY) || "",
  secret: () => pick(process.env.SUPABASE_SECRET_KEY, process.env.SUPABASE_SERVICE_ROLE_KEY),
};
