# Deploying to Render

`render.yaml` describes the website. The database is separate, so it can outlive the free hosting.

## Free plan limits (checked 31 December 2026)

- The website sleeps after 15 minutes without visitors. The next visitor waits about a minute.
- 750 hours, 5 GB of traffic and 500 build minutes a month. Render suspends free sites that run out.
- Render's docs say not to use free services for production.
- **Render's free database expires 30 days after creation and is deleted 14 days later, with no backups.** Use it for a trial only. Neon's free database has no expiry.
- Email on ports 25, 465 and 587 is blocked. Use a provider that accepts port 2525 (`SMTP_PORT=2525`, `SMTP_SECURE=false`).

## Steps

1. **Database.** Create a Neon project in the Singapore region. Under **Connect**, turn connection pooling **off** and copy the string.
   For a short trial, create a free Render Postgres in Singapore instead and use its **Internal Database URL**.
2. **Website.** In Render choose **New → Blueprint**, connect GitHub with access to only this repository, and select it.
   Paste the database string when asked for `DATABASE_URL`, then apply. **This makes the site public.**
   The tables are created automatically at start-up.
3. **Address.** Under **Environment**, set `SITE_URL` to the address Render shows (later, your own domain) and let it redeploy.
   Some pages have the address built in, so links shared on social media need this.
4. **Admin account.** Free services have no shell, so run this on your own computer with Docker running.
   For a Render database use its **External Database URL** with `?sslmode=require` at the end.

   ```powershell
   docker exec -e DATABASE_URL="DATABASE_STRING" elverity-global-app-1 node scripts/create-admin.mjs --email you@company.com --name "Your Name" --role admin
   ```

   Save the password it prints. Never run `seed-demo.mjs` against this database.
5. Add the email variables from `.env.example` when email is ready, and work through `docs/TESTING.md`.

## Good to know

- Every push to `main` publishes.
- Leave `TRUST_PROXY` unset. Render does not document which forwarded address can be trusted, so spam limits are shared by all visitors instead of counted per visitor. The limit per email address still applies.
- Finish the "Before launch" list in `docs/DEPLOYMENT.md` before sharing the address.
