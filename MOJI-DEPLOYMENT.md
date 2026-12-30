# Moji decoration production deployment — 1 November 2026

- Website: https://coffeenet.uk/painting
- Quote form: https://coffeenet.uk/painting/quote
- Separate business workspace: https://coffeenet.uk/painting/admin

The painting application is deployed in CoffeeNet's existing codebase and database. Its enquiries, customers, jobs, calendar events, reviews and team users use their own tables/records. The CoffeeNet owner account was preserved byte-for-byte; existing production credentials still apply, and owners can create Moji-only logins under Users. The API restart ended existing sessions.

Painting quote entry points go directly to `/painting/quote`. Old `/enquiry?design=painting` and `/contact?design=painting-v1` links redirect there. The CoffeeNet quote endpoint rejects `painting-v1` submissions, and its inbox listing excludes that template. Painting requests do not enter the CoffeeNet quote store or its email queue. The separate Moji email queue sends from **coffenetad@gmail.com** to **mtavana24@gmail.com**. Customer addresses are Reply-To only.

Only public Moji business settings/services were seeded. Local customer/test enquiries, reviews, jobs, users and credentials were excluded from the release. Production begins with an empty Moji customer workspace. Existing CoffeeNet enquiries, availability and mail records stay in place.

## Release and recovery

- Production backup: `/opt/coffeenet-backup-moji-20261101-172057`.
- Local package: `.local/coffeenet-moji-20261101.zip`.
- Package SHA-256: `88e65bdfb6d88db7f8626b020e81c8250f725620d7ff82239de46a8713813319`.
- Server installer: `.local/deploy-moji-20261101.py` / `/root/deploy-moji-20261101.py`.
- Server receipts: `release.json`, `verification.json` and `email-verification.json` inside the production backup.

The installer verified the previous API/homepage checksums, staged and checked every file, backed up SQLite consistently after stopping the service, preserved the owner/session files and environment, retained old hashed assets, and swapped API/frontend directories. It adds only `PaintingEmail__Enabled=true` and `PaintingEmail__PublicBaseUrl=https://coffeenet.uk` to the environment, reusing the existing matching SMTP sender credential. The original CoffeeNet SMTP configuration and Caddy configuration were unchanged. Windows-only encrypted local settings were not copied to Linux.

If automatic verification fails, the installer restores the prior API, frontend and environment and restarts the service. It leaves the live database in place; restoring an old database snapshot would lose subsequent customer requests. The new schema is additive and can remain during an application rollback.

## Verification

At deployment, the preserved production counts were **2 CoffeeNet enquiries, 342 availability slots, 0 call bookings and 1 existing CoffeeNet mail record**. The new Moji configuration was the only seeded painting record; team and email queues started empty. No fake production enquiries or appointments were submitted.

The production build passed 37 painting API checks, 30 team-access checks, general CoffeeNet API checks, existing booking/bulk-availability checks, both SMTP suites and 26 browser workflows. Coverage includes inbox/email isolation, legacy entry points, quote retries, private media/tracking, verified review publication, all-day/repeating events, calendar dragging/resizing/conflicts and the retained CoffeeNet homepage/navigation/SEO/examples.

The installer verified 14 existing public pages, the Moji public/admin pages, required assets, call availability, protected admin APIs, legacy painting redirects, record counts and unchanged owner/mail settings. Independent HTTPS checks passed. The live browser verified the quote form's first two steps without submitting it, absence of horizontal overflow at its normal 742px viewport, the canonical admin sign-in entry and no browser errors. Screenshot: `test-results/moji-production-live.png`.

Gmail authenticated with the existing production sender and accepted one labelled **TEST — Moji decoration production email alerts** message to mtavana24@gmail.com at **17:23 UK time on 1 November 2026**. This test created no customer or booking record. SMTP acceptance was verified; recipient inbox placement was not independently inspected.
