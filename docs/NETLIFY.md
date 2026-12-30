# Deploying to Netlify with a Neon database

The build settings are in `netlify.toml`. Secrets are entered in Netlify, never in this repository.

## 1. Database (Neon)

1. Create a project at neon.com.
2. In **Connect**, copy two connection strings:
   - **direct** (pooling off): for the setup commands below
   - **pooled** (host contains `-pooler`): for the website
3. With Docker running locally, create the tables and your admin account using the **direct** string:

   ```powershell
   docker compose exec -e DATABASE_URL="DIRECT_STRING" app node scripts/migrate.mjs
   docker compose exec -e DATABASE_URL="DIRECT_STRING" app node scripts/create-admin.mjs --email you@company.com --name "Your Name" --role admin
   ```

   Save the password it prints. Never run `seed-demo.mjs` against this database.

Netlify does not run migrations. When a new file appears in `db/migrations`, run the first command again **before** publishing the matching code.

## 2. Site (Netlify)

1. **Add new project → Import from GitHub**, and give Netlify access to only this repository.
2. Keep the detected build settings. Add these environment variables **before** the first deploy:

   | Name | Value |
   |---|---|
   | `DATABASE_URL` | the **pooled** Neon string (mark it as a secret) |
   | `SITE_URL` | only once you have your own domain, for example `https://www.your-domain.com` |
   | `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM`, `MAIL_REPLY_TO`, `INTERNAL_NOTIFY_EMAIL` | when email is ready |

   Leave `TRUST_PROXY` unset: the visitor's address comes from Netlify itself.
3. Deploy, then check `/api/health` and work through `docs/TESTING.md`.

Without `SITE_URL`, the site uses the address Netlify gives it. Changing any variable needs a new deploy.

## Good to know

- Every push to `main` publishes. Other branches and pull requests are skipped, so they cannot touch live data or use credits.
- The free plan has a monthly credit limit. When it runs out, the site pauses until the next month.
- Backups: use `pg_dump` with the direct string; see `docs/DEPLOYMENT.md`. Do not rely on the free database plan alone.
- Finish the "Before launch" list in `docs/DEPLOYMENT.md` before sharing the address.
