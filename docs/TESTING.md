# Testing

## Automated

Type check and unit tests:

```powershell
docker build --target test -t elverity-test .
docker run --rm elverity-test
```

Live API and security checks. Use on a **local** stack only: it clears rate limits and its own test records.

```powershell
Get-Content tests/api-check.mjs -Raw | docker compose exec -T app sh -c "cat > /tmp/c.mjs; ln -sf /app/node_modules /tmp/node_modules; node /tmp/c.mjs"
```

## Manual checklist

**Public site**
- [ ] Every page at phone, tablet and desktop widths
- [ ] Menu opens, closes and works by keyboard
- [ ] Coming Soon cards have no order or sample buttons
- [ ] Product buttons open Contact with the product filled in

**Sample form**
- [ ] A 4th product can't be selected; 51 pieces can't continue
- [ ] Each step names what is missing and moves focus to it
- [ ] A Gmail address shows the manual review note and is accepted
- [ ] Editing from the confirmation step keeps earlier answers
- [ ] The confirmation shows Pending Verification

**Dashboard**
- [ ] Wrong password is refused; `/admin` redirects when signed out
- [ ] Reviewer can't approve, reject or ship
- [ ] Approval is refused without all three checks
- [ ] A second request from the same business can't be approved
- [ ] Dispatch is refused without courier and tracking number
- [ ] Search, status and country filters

**Email (after SMTP is set)**
- [ ] Acknowledgement, internal alert, approval and tracking emails arrive and are not marked as spam
