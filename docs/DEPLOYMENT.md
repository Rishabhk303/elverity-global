# Deployment

The app is one container plus PostgreSQL, so any server that runs Docker works. A small virtual server is enough to start.

## Steps

1. Point your domain at the server and copy the project there.
2. Create `.env` from `.env.example`:
   - `SITE_URL=https://www.your-domain.com` (used in links, the sitemap and sign-in cookies)
   - a new `POSTGRES_PASSWORD`
   - `TRUST_PROXY=true`, because the reverse proxy below sets the visitor's address
   - SMTP settings and `INTERNAL_NOTIFY_EMAIL`
3. Run `docker compose up -d --build`. Migrations run at start-up. `SITE_URL` is built into some pages, so rebuild if it changes.
4. Put an HTTPS reverse proxy in front. The app listens on `127.0.0.1:3000` only. With Caddy:

   ```
   www.your-domain.com {
       reverse_proxy 127.0.0.1:3000
   }
   ```

   The rate limiter uses the **last** address in `X-Forwarded-For`. If a CDN sits in front of the proxy, configure the proxy to pass on the real visitor address.
5. Create your admin account (see README) and confirm that demo data was never added.

## Backups

```sh
docker compose exec -T db pg_dump -U elverity -Fc elverity > elverity-$(date +%F).dump
```

Schedule it daily, store copies off the server, and test a restore with `pg_restore`. The files contain customer details, so protect them.

## Render or Netlify instead

See [RENDER.md](RENDER.md) or [NETLIFY.md](NETLIFY.md).

## Other managed hosting

The app also runs on hosts that build a Dockerfile, with a managed PostgreSQL database. Set `DATABASE_URL` and the variables above.

## Before launch

- [ ] Contact details and legal entity in `src/config/site.ts`
- [ ] Privacy, Terms and Sample Terms reviewed by a lawyer; retention periods set; draft notice removed from `src/components/legal.tsx`
- [ ] Eligible countries and a shipping budget agreed
- [ ] Trademark and domain checks for the brand name
- [ ] Supplier-confirmed specifications and real product photos where available
- [ ] SMTP tested; SPF, DKIM and DMARC set for the sending domain
- [ ] Backups running and a restore tested
- [ ] `docs/TESTING.md` completed on the live domain
