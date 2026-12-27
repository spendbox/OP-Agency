# Putting Onepad online

Do these in order. It takes four accounts at most, and you already have GitHub.

## 1. Vercel and the database
1. Go to vercel.com and sign up with **Continue with GitHub**. Choose the **Pro** plan ($20 a month). The free plan doesn't allow business use.
2. Click **Add New**, then **Project**, and import **OP-Agency**.
3. Before you deploy, or right after a first deploy that fails, open the project's **Storage** tab and add **Supabase** from the marketplace. Pick a region in the eastern United States and connect it to this project for all environments. This adds the keys by itself.
4. Open **Deployments**, choose the latest one, then **Redeploy**. The database sets itself up during this step.

If the deployment says no database is connected, the connection didn't add its keys. Send Claude a picture of the names (not the values) under **Settings, Environment Variables**.

## 2. Your owner login
1. From the Storage tab, open the Supabase dashboard.
2. Go to **Authentication**, then **Users**, then **Add user**. Create a user with your email and a strong password. If there is an auto-confirm box, tick it.
3. The first account made becomes the owner, so do this before you share the web address.
4. In the Authentication settings, turn off **Allow new users to sign up**. Even if this stays on, a stranger's account can't see anything.
5. Open your Vercel web address, add `/login`, and log in.

## 3. Fill in Settings
Add your name, postal address, contact email, and the day your 90 days start. Emails stay blocked until the name and address are in.

## 4. onepad.site
1. In Vercel open **Settings**, then **Domains**, and add `onepad.site` and `www.onepad.site`.
2. Vercel shows the exact records to add. Copy them into the DNS page of the company where you bought the domain.
3. Remove old A or AAAA records for `onepad.site` if Vercel tells you to. Leave MX records alone, because they carry your email.

## 5. Before you add real leads
Move Supabase to its **Pro** plan ($25 a month). The free plan has no automatic backups and pauses after about a week without use.
