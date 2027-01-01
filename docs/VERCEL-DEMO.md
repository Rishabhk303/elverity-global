# Demo and test site on Vercel (free plan)

`NEXT_PUBLIC_DEMO_MODE` in the project's settings decides what visitors get. A change needs a redeploy.

| Value | Forms | Dashboard | Notice |
|---|---|---|---|
| `true` | Save nothing | Off | "Demo website" |
| `test` | Save to the database | On | None, but hidden from search engines |
| empty | Save to the database | On | None: the real site |

Vercel's free plan is for personal, non-commercial use. Before inviting real customers, move to a paid plan or see [RENDER.md](RENDER.md).

## Database

1. In Vercel, add **Neon** to the project (Singapore region, free plan) and connect it to **Production** only.
   It sets `DATABASE_URL` and `DATABASE_URL_UNPOOLED` itself.
2. Add `SETUP_ADMIN_EMAIL` and `SETUP_ADMIN_PASSWORD` (at least 12 characters) as Secret variables for Production.
3. Set `NEXT_PUBLIC_DEMO_MODE` to `test` for Production and redeploy.
   `scripts/vercel-setup.mjs` creates the tables and the first admin. It never changes an existing account.
4. Sign in at `/admin/login`, then delete the two `SETUP_` variables.

New files in `db/migrations` are applied automatically on the next deploy. Other branches never touch the database.

## Going live

Leave `NEXT_PUBLIC_DEMO_MODE` empty, delete test records, redeploy, and finish the "Before launch" list in [DEPLOYMENT.md](DEPLOYMENT.md).
