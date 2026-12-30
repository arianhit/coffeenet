# Coffeenet production deployment

## Latest update: 20 October 2026 — enquiry/review alerts and authorised direct Gmail copy

Published the missing owner alerts for business/visit enquiries, website enquiries and website reviews, retaining call notifications. User confirmed the info address forwards back to the sending Gmail account and explicitly authorised a direct Gmail copy. Both info and Gmail are now SMTP recipients. English/Farsi privacy copy describes these notifications and Google processing; English remains the default.

- Backup: `/opt/coffeenet-backup-20261020-101616`, including consistent data, API/frontend and private prior environment. API restarted; Caddy unchanged. Owner account and existing 2 enquiries, 214 slots and 0 bookings preserved.
- Archive `.local/coffeenet-owner-alerts-20261020.zip`; SHA-256 `45c5b4cd43facd51a9f05739682f1021f0096a833125e3d8f1328fe9226ff3dc`.
- API SHA-256 `a84c70fc4b51bb886a53b5642beda143e539913a6cf468328b9fd1df519851fb`.
- Existing missed enquiry reference `7891436f-5710-416a-b2cc-465c8cd49627` was queued once after release checks. Application worker recorded provider acceptance on attempt 1, without error. No fake production submission or call was created. The owner subsequently confirmed receiving the alert in Gmail on 20 October 2026.
- All 17 focused browser tests, original booking/general API tests and expanded local SMTP tests passed, including business and website enquiry content, phone-only reviews, both recipients, concurrent retries, SMTP recovery and restart safety.
- Server checks passed for all 14 public pages, sitemap/schema, assets, canonical routing and booking availability. Live mobile/desktop checks passed for updated bilingual privacy copy, corrected name, default English, switching and private notification status. Report: `test-results/owner-alerts-production-20261020/audit.json`.
- Gmail mailbox inspection was rejected by automatic approval review because sending credentials did not authorise reading mail; the safer server-only diagnostic was used, and no Gmail contents were accessed.
- Helper `.local/deploy-owner-alerts-20261020.py` preserves credentials, changes only the authorised CopyTo environment setting and restores API/frontend/config if release verification fails. The missed enquiry is the only historical backfill.

## Earlier update: 20 October 2026 — Gmail booking alerts enabled

Activated the installed booking notification worker using the Gmail account and app password supplied by the user. Owner alerts send to info@coffeenet.uk, retaining its existing forwarding. The configured sender uses `smtp.gmail.com:587` with STARTTLS; authentication and one clearly labelled setup email were accepted by Gmail. No production call booking or customer record was created for testing.

- Private configuration backup: `/opt/coffeenet-mail-backup-20261020-094513`.
- Test reference: `smtp-setup-20261020-094513`; subject: `TEST — Coffeenet booking email alerts setup`.
- All SMTP settings were verified in the running process. Credentials are stored only in `/etc/coffeenet.env`, owned by root with mode `0600`; no credentials were included in source, frontend, release archive or verification output.
- Application restarted to load configuration; API binary and owner account unchanged. Public/local health and booking availability passed. No Caddy or frontend changes.
- Data before/after: 1 enquiry, 214 availability slots, 0 bookings; pending/sent booking alerts 0/0. Existing owner sessions require sign-in again after restart.
- Provider acceptance is verified; final receipt through Gmail forwarding was not independently inspected. Activation helper: `.local/activate-gmail-booking-alerts-20261020.py`; it reads the password through a masked terminal and restores the old environment if activation verification fails.

## Earlier update: 20 October 2026 — booking notification queue and Farsi name correction

Published the corrected Persian name «آرین دهقانی» across the policy pages and the persistent owner call-booking email queue for info@coffeenet.uk. **Delivery is inactive until a sending provider and SMTP credentials are supplied.** New call alerts are retained pending setup; no production emails or fake bookings were sent. Setup and behavior: [BOOKING-EMAIL.md](BOOKING-EMAIL.md).

- Archive: `.local/coffeenet-booking-email-20261020.zip`; SHA-256 `3294b3b6fcef760f0912c8fa5d52984bc7191ca4aeed2f44ebffc47e405be5d3`.
- API SHA-256: `948c9e8f4ddcd530d111bbd4910b95a92186629dd948a76ba1ddf922dfa9a973`.
- Backup: `/opt/coffeenet-backup-20261020-085706`; helper: `.local/deploy-booking-email-20261020.py`.
- API restarted for the additive outbox migration; owner credentials and session-key files preserved, but in-memory sessions require sign-in again. Caddy and its configuration were unchanged. Prior hashed assets retained.
- Data before/after: 1 enquiry, 214 availability slots, 0 bookings; 0 queued alerts at release. No historical backfill.
- Production build, 11 focused browser tests, existing booking and general API tests, and isolated SMTP failure/retry/restart checks passed. Final dependency audit: no known vulnerable packages.
- Server checks passed for all 14 public pages, canonical/sitemap/schema, booking availability and retained tools. Read-only live desktop/mobile checks passed for all three Farsi policies/name correction, English default, switching and protected notification status. Report: `test-results/booking-email-production-20261020/audit.json`.

## Earlier update: 20 October 2026 — Farsi support, English default

Published the complete English/Farsi frontend at the user's request. New visitors land in English even with a Persian browser locale. Choosing فارسی explicitly enables the translated right-to-left interface and remembers the preference; selecting English resets that preference to English. Public pre-rendered content, canonical URLs and all 14 sitemap entries remain English.

- Frontend-only release; API binary/process and owner account preserved. No service restart or Caddy changes.
- Backup: `/opt/coffeenet-backup-20261020-083624`, including the old frontend, API, owner/session files and a consistent SQLite snapshot.
- Archive: `.local/coffeenet-farsi-20261020.zip`; SHA-256 `d252c77979dadc21e854e64afabc7b6f49f34ff13b647a1ff3a2b859ecb14633`.
- Data before/after: 1 enquiry, 214 availability slots, 0 bookings. Previous hashed assets retained for open browser tabs.
- Production build and all 10 focused language/SEO tests passed. Earlier complete regression: 48 passed. New English-default regression passed with browser locale `fa-IR`.
- Server verification passed for English public HTML, all 14 sitemap pages, 25 retained routes, pricing schema, booking availability, lazy translation/PDF assets and self-hosted Persian font/licences. API SHA-256 remains `cc4e1f7900d1f8440510db647cc80960c9b9b0cfdfb262e3a2319f166f10fe8f`.
- Deployment helper: `.local/deploy-farsi-20261020.py`; it verifies archive/API checksums, backs up production and restores the previous frontend if release verification fails.
- Final read-only production browser checks passed: all 49 Farsi routes/variants at 320px and 1440px, with no untranslated interface copy, browser errors or horizontal overflow; English default and both remembered language choices verified. All 14 English pages, 32 internal links, sitemap/schema, redirects, demos and responsive layouts passed. No production forms submitted. Reports: `test-results/farsi-production-20261020/audit-320.json`, `audit-1440.json` and `test-results/seo-expansion-20261019/production/audit.json`.

## Earlier update: 19 October 2026 — service content and technical SEO

Published the researched SEO improvements described in [SEO-IMPROVEMENTS.md](SEO-IMPROVEMENTS.md): two detailed business improvement service pages, clearer homepage/automation headings, local information and internal links, service/breadcrumb metadata, representative photo previews, smaller page downloads and permanent canonical redirects. The sitemap now lists all **14** public canonical pages. The free visit, enquiries, booking, pricing order and six website demonstrations remain available.

- Backup: `/opt/coffeenet-backup-20261019-185246`.
- Archive: `.local/coffeenet-seo-expansion-20261019.zip`; SHA-256 `056bfaac16eb3d7ecfcd4cb8a99e1469501dbf064b0869740d93f874aca7c30c`.
- API restarted for the new route allowlist; owner credentials and all records preserved. In-memory owner sessions require signing in again.
- Data before/after: 1 enquiry, 214 availability slots, 0 booked calls.
- Frontend build, release publish, 43 regression tests and six final focused SEO/service tests passed. Read-only server release verification passed for all 14 public pages, sitemap, assets, canonical host, pricing schema, booking availability and retained tools.
- Final production browser audit passed: all 14 public pages, 32 internal link targets, mobile/desktop layouts, retained demo/owner tools, service forms, 308/301 redirects and asset caching. No browser errors or production submissions. Release record: `.local/seo-expansion-release-20261019/DEPLOYED.md`; audit: `test-results/seo-expansion-20261019/production/audit.json`.

## Earlier update: 19 October 2026 — sitemap

Regenerated and published all 12 current public canonical pages at https://coffeenet.uk/sitemap.xml. The user explicitly chose to include supporting public pages as well as the main Coffeenet pages. Page order reflects business pages, supporting tools and legal pages. Build checks now validate the curated list against generated pages and canonical metadata, and detect missing public pages.

- Sitemap-only atomic update; application and private data unchanged.
- Backup: `/opt/coffeenet-sitemap-backup-20261019-182743.xml`.
- SHA-256: `e741fc987719ab76df47c8a755c405715b7700b6e3110d9f96165cd5d24d6df2`.
- Build and four SEO browser tests passed. All 12 live targets and the published file checksum were verified.
- Record: `.local/sitemap-release-20261019/DEPLOYED.md`.

## Earlier release: 19 October 2026 — SEO refresh

Published page titles/descriptions for the business improvement offer and South Yorkshire coverage, current service/pricing structured data, richer social metadata and snippet exclusions for planned future rates. Canonicals, the sitemap and private/demo indexing exclusions were verified.

- Archive: `.local/coffeenet-seo-refresh-20261019.zip`, SHA-256 `6eda5da8f49e60e97e311ad81ce93f4e4746157f39e4b08fc29e3f7bd3ac322b`.
- Backup: `/opt/coffeenet-backup-20261019-181817`. Frontend-only change; API, owner account and all records preserved (1 enquiry, 214 availability slots, 0 bookings).
- Build, 15 focused tests and the final four SEO tests passed. Live checks passed for 13 public variants, 12 sitemap URLs, canonical/robots metadata, 301/404 responses, social image and visit intake.
- Record: `.local/seo-refresh-release-20261019/DEPLOYED.md`; live audit: `test-results/seo-production-20261019/audit.json`.
- No Search Console indexing request was submitted. Search engines choose when to recrawl and update their listings.

## Earlier release: 19 October 2026 — marketing, pricing and visit intake

The current approved website is published at https://coffeenet.uk/. Pricing now follows How We Work on the homepage and appears in the header; Solutions was removed. The free business visit form and all retained website, enquiry and booking tools are live. Introductory prices and clearly labelled planned future standard rates appear on both pricing sections.

- Archive: `.local/coffeenet-marketing-20261019.zip` (SHA-256 `b16ed0504bb692dd6b059e7ad2260599323c3643ad40e6d6713c7db54cde7c22`).
- Backup: `/opt/coffeenet-backup-20261019-181046` with prior frontend/API and a consistent private data snapshot.
- Frontend-only deployment; API process, owner account and live data preserved.
- Data before/after: 1 enquiry, 214 availability slots, 0 booked calls.
- All 40 local browser tests passed. Live desktop/mobile verification passed, including pricing, visit intake, examples, booking availability, public pages and private inbox protection. No production form submissions were made.
- Release record: `.local/marketing-release-20261019/DEPLOYED.md`.

## Earlier release: 19 October 2026

Published at https://coffeenet.uk/: the local business improvement homepage, shared navigation and About updates, retained enquiry and call-booking links, and six industry cards combining practical opportunities with example websites.

- Archive: `.local/coffeenet-production-20261019.zip` (SHA-256 `3dcdc48a09bfeaa53f06b9bb69dc001607f5b03eccd6c458858443e7d0c699e0`).
- Server backup: `/opt/coffeenet-backup-20261019-171856`, containing the previous frontend and API, owner/session files, and a consistent SQLite backup.
- Only the frontend was replaced: the published API exactly matched the current backend build, so the API process and existing sessions stayed running.
- The production owner account, 1 enquiry, 138 availability slots and 0 booked calls were verified preserved. The local password reset did not affect production credentials.
- Frontend build, API publish and 15 local browser checks passed. Read-only live browser checks passed at desktop and mobile sizes, including all six industry examples, preview/enquiry navigation, booking availability and protected inbox access.
- Previous hashed assets are retained for visitors who loaded the old page before deployment.

Private release and verification records are saved in the server backup directory and `.local/production-release-20261019/DEPLOYED.md`. The deployment helper is `.local/deploy-production-20261019.py`; it verifies checksums and restores the previous frontend if its live verification fails.

## Previous full-stack SEO deployment procedure

This update includes both frontend and backend changes. The package is `.local/coffeenet-seo-deploy.zip`. It preserves the navigation fix and adds pre-rendered HTML, route metadata, canonicals, structured data, robots.txt, a sitemap, private/demo noindex responses, redirects and 404 responses.

## Windows PowerShell

Upload the package and connect to the existing server. Enter your server password when prompted; the characters will not display. If SSH asks to confirm a new fingerprint, compare it with your hosting provider's record first.

```powershell
scp "E:\CoffeeNet\coffeenet\.local\coffeenet-seo-deploy.zip" root@217.160.143.108:/opt/coffeenet/
ssh root@217.160.143.108
```

## Ubuntu server

Stop the application and make backups. Run these lines first, and continue only if they succeed:

```bash
systemctl stop coffeenet
seo_backup="/opt/coffeenet-backup-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$seo_backup"
cp -a /opt/coffeenet/api /opt/coffeenet/frontend /var/lib/coffeenet "$seo_backup/"
```

Then extract the release and start the application:

```bash
unzip -o /opt/coffeenet/coffeenet-seo-deploy.zip -d /opt/coffeenet
chmod -R a+rX /opt/coffeenet/api /opt/coffeenet/frontend
systemctl start coffeenet
systemctl is-active coffeenet
curl -fsS https://coffeenet.uk/api/health
curl -fsS https://coffeenet.uk/robots.txt
curl -fsS https://coffeenet.uk/sitemap.xml
```

Expected: `active`, `{"ok":true}`, a robots file naming the sitemap, and an XML sitemap of the public pages. If startup fails, inspect `journalctl -u coffeenet -n 50 --no-pager`. Your backup is in the directory printed by `echo "$seo_backup"`; do not delete it while checking the release.

Refresh the site with Ctrl+F5. Use **View page source** on the homepage and `/pricing`: their HTML should contain the actual page text, different titles, descriptions and canonical URLs. Opening a nonexistent URL should return 404. Sign back into the inbox after the server restart.

## Google Search Console

1. Open https://search.google.com/search-console using your Google account.
2. Choose **Add property → Domain** and enter `coffeenet.uk` (without https).
3. Copy Google's verification TXT record and add it in the DNS manager where the domain's authoritative DNS is managed. Follow Google's exact hostname/value instructions and keep existing DNS records. Then click **Verify** in Search Console. DNS changes may need time to propagate.
4. Open **Sitemaps** and submit `https://coffeenet.uk/sitemap.xml`.
5. Use **URL inspection** for `https://coffeenet.uk/`, choose **Test live URL**, then **Request indexing** if available.
6. Check **Page indexing** for exclusion reasons and inspect important pages such as `/about`, `/pricing` and `/automation`.

Google controls crawling, indexing and rankings. The code improvements and sitemap make the site easier to discover and understand, but cannot guarantee a ranking for the shared name “Coffeenet”. Use “Coffeenet business improvement South Yorkshire” when checking branded discovery too.

Official guidance: https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics and https://support.google.com/webmasters/answer/9012289
