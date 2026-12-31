# Elverity Global

B2B packaging sourcing website with a sample box programme and a private team dashboard.

**Stack:** Next.js, TypeScript, Tailwind CSS and PostgreSQL, run with Docker Compose. It has its own containers, network and database (`elverity-global`) and does not touch other Docker projects.

## Run it

You need Docker Desktop. Node.js is not required.

1. Copy `.env.example` to `.env` and set `POSTGRES_PASSWORD` to a long random value (letters and digits).
2. Start it from this folder:

   ```powershell
   docker compose up -d --build
   ```

3. Open <http://localhost:3000>. The dashboard is at <http://localhost:3000/admin>.

Stop with `docker compose down`. Data stays in the `elverity-global_db_data` volume; adding `-v` deletes it.

## Create a dashboard account

```powershell
docker compose exec app node scripts/create-admin.mjs --email you@company.com --name "Your Name" --role admin
```

The password is generated and shown once. Run it again for the same email to reset it.

| Role | Can do |
|---|---|
| `reviewer` | View requests, record verification checks, add notes, move between Pending Verification and Under Review, handle enquiries |
| `admin` | All of that, plus approve, reject, ship, change dispatch status and email buyers |

## Demo data

Fictional records, marked as demo. The script only adds them when `SITE_URL` is local.

```powershell
docker compose exec app node scripts/seed-demo.mjs
```

Sign in as `admin@demo.test` or `reviewer@demo.test` with `DEMO_ADMIN_PASSWORD` from `.env`. Remove records and accounts with:

```powershell
docker compose exec app node scripts/seed-demo.mjs --remove
```

## Common changes

| To change | Edit |
|---|---|
| Brand name, contact details, legal entity | `src/config/site.ts` |
| Products, categories, confirmed specifications | `src/data/catalogue.ts` |
| Sample limits | `src/config/site.ts` **and** the matching checks in a new `db/migrations/` file |
| Process steps | `src/data/process.ts` |
| Colours | `src/app/globals.css` |
| Email wording | `src/lib/email.ts` |
| Free or shared email and website domains | `src/lib/business.ts` |

Rebuild after editing: `docker compose up -d --build app`. For live reload:

```powershell
docker compose -f compose.yaml -f compose.dev.yaml up --build
```

**Images** are illustrative 3D renders, not supplier photographs. Replace one by saving a photo under the same name in `public/images`. To regenerate them, see `tools/render/render.py`. Update the render notes in the footer, product page and Terms once real photos are in place.

## How sample requests work

1. The server revalidates everything: up to 3 products, up to 50 pieces, all required details.
2. It saves the request as **Pending Verification** and adds review hints, such as a free email provider or a possible duplicate. Hints never approve or reject anything.
3. A team member ticks three checks: company, website and address.
4. An admin approves. The business is then registered by email, domain and name plus country, and the database refuses a second approval for any of them.
5. Dispatch needs a courier and tracking number, and emails the tracking details to the buyer.

The limits, checks and tracking rule are also database constraints (`db/migrations/001_init.sql`).

## Email

Fill in the SMTP settings in `.env` and restart. Until then each email is recorded on the request in the dashboard and **not sent**. Failed emails are recorded with the error.

## More

- [Deployment](docs/DEPLOYMENT.md)
- [Demo on Vercel](docs/VERCEL-DEMO.md)
- [Hosting on Render](docs/RENDER.md)
- [Hosting on Netlify](docs/NETLIFY.md)
- [Testing checklist](docs/TESTING.md)
- [Shopify plan](docs/SHOPIFY.md)
