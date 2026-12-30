# Putting Onepad online

The owner has the same steps as a page with Copy buttons.

## 1. Database (supabase.com)
1. Sign up, click **New project**, name it `onepad`, choose an **East US** region, and save the database password somewhere safe. Leave the Data API on.
2. Open **SQL Editor**, paste the setup SQL (made with `node scripts/paste-sql.mjs 0001_init.sql`), and press **Run**.
3. **Authentication, Users, Add user**: create your own login. The first account becomes the owner.
4. In the Authentication settings, turn off **Allow new users to sign up**.

## 2. Variables
| Name | Where the value is |
|---|---|
| `SUPABASE_URL` | **Connect** button at the top of the project. `https://….supabase.co`, nothing after it |
| `SUPABASE_PUBLISHABLE_KEY` | **Settings, API Keys**. Starts `sb_publishable_` |
| `SUPABASE_SECRET_KEY` | **Settings, API Keys**. Starts `sb_secret_`. Never share it |

Optional, for the automatic audit check: `ANTHROPIC_API_KEY`, made at platform.claude.com under API keys. It starts `sk-ant-`. Add credit and a monthly spending limit there. A Claude chat subscription doesn’t include it.

Optional, to be emailed when someone sends the form: `RESEND_API_KEY`, made at resend.com under API Keys. It starts `re_`. Sign up there with the address that should get the alerts, because without a verified domain Resend only sends to that one. Then use Settings, New request alerts, **Send me a test email**.

## 3. Website (vercel.com)
1. Sign up with GitHub and choose **Pro** (the free plan doesn't allow business use).
2. **Add New, Project**, import **OP-Agency**, open **Environment Variables**, add the three, then **Deploy**.
3. To change one later: open the project, **Environment Variables**, edit it, then **Deployments** and **Redeploy**.
4. Open the web address, add `/login`, log in, and fill in **Settings**.

If a deployment fails, the build log has a line starting `ONEPAD SETUP:` that says what to fix.

## 4. onepad.site
In Vercel open **Settings, Domains**, add `onepad.site` and `www.onepad.site`, and copy the records it shows into the DNS page where you bought the domain. Leave MX records alone.

## 5. Before real leads
Move Supabase to **Pro** ($25 a month). The free plan has no automatic backups and pauses when unused.
