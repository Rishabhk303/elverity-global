# Demo on Vercel (free plan)

A copy of the site for showing to friends. It has no database, and forms don't send or save anything.

- The project's `NEXT_PUBLIC_DEMO_MODE` variable is `true`. It takes effect when the site is built.
- Search engines are asked not to list it, but anyone with the link can open it.
- Vercel's free plan is for personal, non-commercial use. Before inviting real customers, move to a paid plan or see [RENDER.md](RENDER.md).

## Going live later

Remove `NEXT_PUBLIC_DEMO_MODE`, set `DATABASE_URL`, run the migrations and create an admin as described in [NETLIFY.md](NETLIFY.md) section 1, then redeploy and finish the "Before launch" list in [DEPLOYMENT.md](DEPLOYMENT.md).
