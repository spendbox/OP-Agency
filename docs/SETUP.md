# Putting Onepad online

The owner has the same steps as a page with Copy buttons.

## 1. Database (supabase.com)
1. Sign up, click **New project**, name it `onepad`, choose an **East US** region, and save the database password somewhere safe. Leave the Data API on.
2. Open **SQL Editor**, paste the setup SQL (made with `node scripts/paste-sql.mjs 0001_init.sql`), and press **Run**. Then do the same with every later file in `db/migrations`, in order (`0002_playbook.sql` is next).
3. **Authentication, Users, Add user**: create your own login. The first account becomes the owner.
4. In the Authentication settings, turn off **Allow new users to sign up**.

## 2. Variables
| Name | Where the value is |
|---|---|
| `SUPABASE_URL` | **Connect** button at the top of the project. `https://….supabase.co`, nothing after it |
| `SUPABASE_PUBLISHABLE_KEY` | **Settings, API Keys**. Starts `sb_publishable_` |
| `SUPABASE_SECRET_KEY` | **Settings, API Keys**. Starts `sb_secret_`. Never share it |

Optional, to be emailed when someone sends the form: `GMAIL_APP_PASSWORD`. Turn on 2-Step Verification in the Gmail account, then make an app password at myaccount.google.com/apppasswords. It is 16 letters. Then put that Gmail address in Settings, New request alerts, and press **Send me a test email**. Changing the Google password cancels it, so make a new one after that.

## 3. Website (vercel.com)
1. Sign up with GitHub and choose **Pro** (the free plan doesn't allow business use).
2. **Add New, Project**, import **OP-Agency**, open **Environment Variables**, add the three, then **Deploy**.
3. To change one later: open the project, **Environment Variables**, edit it, then **Deployments** and **Redeploy**.
4. Open the web address, add `/login`, log in, and fill in **Settings**.

Optional, added to **Environment Variables** the same way, followed by **Redeploy**:
- `ANTHROPIC_API_KEY`: turns on the gap check. From console.anthropic.com, API keys. Starts `sk-ant-`. Add credit there and set a monthly limit.
- `OUTREACH_APP_PASSWORD`: turns on Send now. Made like `GMAIL_APP_PASSWORD`, but in the Google mailbox saved as the contact email in Settings.

If a deployment fails, the build log has a line starting `ONEPAD SETUP:` that says what to fix.

## 4. onepad.site
In Vercel open **Settings, Domains**, add `onepad.site` and `www.onepad.site`, and copy the records it shows into the DNS page where you bought the domain. Leave MX records alone.

## 5. Before real leads
Move Supabase to **Pro** ($25 a month). The free plan has no automatic backups and pauses when unused.
