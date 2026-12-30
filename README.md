# Coffeenet

## MT decoration — live business application

MT decoration is live at [coffeenet.uk/painting](https://coffeenet.uk/painting), with its own [admin workspace](https://coffeenet.uk/painting/admin). Painting enquiries use the MT workspace and its dedicated email queue from coffenetad@gmail.com to mtavana24@gmail.com. The 10 November 2026 release brings the new colour palette, flooring, maintenance and handyman services, optional project details and phone camera capture to production. See [PAINTING-DECORATION.md](PAINTING-DECORATION.md) and [PAINTING-EMAIL.md](PAINTING-EMAIL.md).

## Call, enquiry and review email alerts — 20 October 2026

Owner alerts now cover real business/visit enquiries, website enquiries, website reviews and call bookings. Email goes to **info@coffeenet.uk plus the explicitly approved direct Gmail copy**, avoiding reliance on forwarding back to the sending account. The missed enquiry was sent by the application worker and accepted by Gmail on its first attempt; no fake enquiry or booking was created. **The owner confirmed receiving the alert in Gmail.** Backup: `/opt/coffeenet-backup-20261020-101616`; 2 enquiries, 214 availability slots, 0 bookings and owner credentials preserved. All 17 focused browser checks and SMTP/API regressions passed. See [BOOKING-EMAIL.md](BOOKING-EMAIL.md).

## Booking alerts and corrected Farsi name — 20 October 2026

Published the corrected spelling **آرین دهقانی** on all three Farsi policy pages, and a durable owner email notification queue for real call bookings addressed to **info@coffeenet.uk**. **Email delivery is enabled through Gmail SMTP.** Gmail accepted a clearly labelled setup test to info@coffeenet.uk; its existing forwarding remains in place. New call alerts send in the background, with saved retries on temporary failures. The confirmed booking and owner inbox work independently of email. See [BOOKING-EMAIL.md](BOOKING-EMAIL.md) for setup and validation. Application backup: `/opt/coffeenet-backup-20261020-085706`; mail configuration backup: `/opt/coffeenet-mail-backup-20261020-094513`. Existing owner credentials and data were preserved; the restart requires owner sign-in again. Mail credentials exist only in the private server environment.

## Live Farsi support — 20 October 2026

English / فارسی controls now switch the entire live website, including the demo websites, customer forms, owner tools and Persian brochure/calendar downloads. **English is the default landing language**, including for browsers configured in Persian. Visitors can explicitly choose Farsi; that preference persists. Layouts become right-to-left and existing form values are preserved. Published as a frontend-only update with the API process and production data preserved. Backup: `/opt/coffeenet-backup-20261020-083624`. See [FARSI-LOCAL.md](FARSI-LOCAL.md) for coverage and [SEO-DEPLOYMENT.md](SEO-DEPLOYMENT.md) for release details.

## Previous production update — 19 October 2026

The latest SEO expansion is live: detailed business assessment and process improvement pages, stronger local service content and links, service/breadcrumb data, representative photo previews, WOFF2 fonts and on-demand website demo/tool bundles. All 14 public pages are pre-rendered and included in the sitemap. The canonical host redirects from www, and `/contact` redirects to `/enquiry`. Full regression: 43 passed; final focused SEO/service checks: six passed. Backup: `/opt/coffeenet-backup-20261019-185246`. The API was restarted for the new routes; credentials, enquiries and booking data were preserved. See [SEO-IMPROVEMENTS.md](SEO-IMPROVEMENTS.md) for research and Google account steps, and [SEO-DEPLOYMENT.md](SEO-DEPLOYMENT.md) for release details.

The approved website, pricing, free-visit intake and navigation changes are deployed at https://coffeenet.uk/. Pricing follows How We Work; Solutions is removed. Historical local-only notes below describe stages before production publication.

## Local enquiry update — 19 October 2026

This update is local only and has not been deployed to production. `/enquiry` and `/contact` now start a business improvement enquiry for any industry, capturing help type, business name, industry, town/postcode, contact details and optional challenges. **Request a Free Business Visit** buttons open `/enquiry?type=visit` with the free initial visit selected. Any detailed assessment or further work is quoted separately. Requests use the existing validated `/api/quotes` endpoint and inbox storage without website requirements or automatic website estimates. The inbox shows the business type, location and requested help.

The website-project journey, design selections and build estimates remain available at `/enquiry?type=website` and `/enquiry?design=...`. Call booking is unchanged.

## Current milestone

**CN-001: New homepage identity** replaces the agency-first homepage with the on-site business improvement offer. The existing logo, colours, React frontend and C# API remain in use.

- The homepage leads with workplace visits and the **Request a Free Business Visit** CTA.
- Navigation links to the homepage's How We Work, Solutions, Industries and Contact sections, plus the existing About page.
- Five steps explain the approach: Visit, Observe, Identify, Improve and Measure.
- Website packages are no longer promoted on the homepage. The Industries section welcomes any business in any industry and retains all six interactive example websites, with links to each preview and its design-specific enquiry form. They are clearly labelled as demonstrations. The same collection remains available at `/work`.
- The homepage keeps the existing **Send an enquiry** form and **Book a call** system prominent, with links in the hero, contact section, mobile menu and footer. Both save to the existing API inbox; call availability is managed from the inbox. The initial workplace visit is free and is arranged separately after discussing availability and scope. Any further paid work is agreed separately. The general business intake and optional website-project path are described above.
- Homepage and About metadata, pre-rendered content and structured data use the new positioning. Workplace photography is explicitly illustrative.

Validation: `npm run build` in `frontend`, `dotnet build backend/CoffeeNet.Api --no-restore`, then `npm run test:e2e --prefix frontend -- tests/home.spec.ts tests/booking.spec.ts tests/seo.spec.ts tests/navigation.spec.ts tests/showcases.spec.ts` (set `TEST_BROWSER_CHANNEL=msedge` on Windows). These checks cover responsive navigation, enquiry and booking links, booking persistence, page metadata, hydration and the retained website previews.

## Retained website tools

The main preview journey asks only for a business type at `/website-studio`, then opens the matching construction or restaurant showcase.

The `/work` collection and business selector include the existing website previews and their **Get a free quote** buttons.
The studio carries its selected design into `/enquiry?design=construction` or `/enquiry?design=restaurant`.
`/enquiry` (also available at `/contact`) accepts general requests without a chosen design, using `general-enquiry`
in the existing quote store. The owner inbox shows these as general enquiries with business details and without an invented preview.
Both showcase headers also have **Get a free quote** links to their existing design-specific forms.

### Restaurant and takeaway showcase

**Ciao!** at `/preview/restaurant` includes a photographed menu, category filters, search, pizza size/dip choices,
a quantity-editable basket, offers, collection/delivery checkout and a demo order confirmation. The menu and prices
are in `frontend/src/features/restaurant/menu.ts`. All money calculations use integer pence.

- Pizza pairs save £4 per pair automatically. `HELLO10` saves 10% of food/drink; only the larger offer applies.
- Delivery costs £2.99, with a £15 minimum before discounts. Collection is free.
- Basket contents persist in session storage for the tab. Checkout details remain only in component memory.
- **Food orders are demonstrations only:** no order API, payment capture, kitchen notification or real delivery is involved.
  The checkout is clearly labelled, provides sample details and requires an explicit demo acknowledgement.
- The separate **Get this website** enquiry sends a real website quote request to the existing API and saves
  `restaurant-v1`, so the owner inbox links to the restaurant showcase.

Going live for an actual restaurant needs server-authoritative menu/pricing, stock/opening hours, delivery-area validation,
an order database and restaurant fulfilment workflow, verified menu/allergen information and a payment provider if required.
Those services are deliberately not simulated as real transactions in this preview.

The **Form & Field** showcase has its own visual identity, real architectural photography, home/services/about pages,
a filterable example project portfolio, individual project pages, mobile navigation and a working website-quote form.
The construction and renovation choices both open this showcase. The restaurant/takeaway choice opens Ciao!.
It is clearly labelled as a fictional company with illustrative projects, without fabricated testimonials or credentials.
Photo sources and licence information are in `frontend/public/demos/construction/credits.txt`.

Quotes from this showcase persist the `construction-v1` design reference. The owner inbox links to the actual selected
website rather than rendering the old generic concept. The database adds a `template_id` column on startup and preserves
existing quotes and their original retry fingerprints.

The earlier business concept editor and brochure tool remain available at `/website-studio/custom`;
they are no longer the default preview experience.

Included:

- React + TypeScript
- Vite
- Tailwind CSS
- React Router
- Coffeenet logo asset
- Brand design tokens based on the logo
- Responsive navigation and footer
- Conversion-focused homepage
- Reusable layout and UI components
- Centralised navigation, routes and site configuration
- Centralised homepage content data
- Feature-based homepage sections
- Placeholder routes for future pages
- One-question business picker and a complete, navigable construction showcase
- Optional legacy editor at `/website-studio/custom`, with desktop/mobile previews and matching brochure designs
- ASP.NET Core 10 API with server-side validation, rate limits, SQLite quote storage and idempotent submissions
- PDF brochure downloads with embedded, open-licensed fonts and automatic pagination
- Private quote inbox at `/inbox`, including saved business concepts and enquiry status

## Requirements

Use Node.js 22.22.0 or newer with the current package versions.
The backend requires the .NET 10 SDK.

## Run locally

For initial dependency setup, run from the repository root:

```powershell
npm install --prefix frontend
dotnet restore backend/CoffeeNet.Api
```

Then start the local website with one command:

```powershell
npm run dev --prefix frontend
```

Vite builds and starts the local API on port 5080 when needed, and restarts its process if it exits while the frontend is running. A healthy API that was already running is reused and is not stopped when Vite closes. API build/runtime logs are in `.local/dev-api.log`; occupied ports are left untouched. SSR pre-rendering does not start the API. Vite proxies `/api` to `http://localhost:5080`. Open the Vite URL for the business improvement homepage, `/painting/quote` for MT decoration's local quote form, or `/website-studio` for the retained website previews.
No API key or paid generation provider is needed. Concepts use curated layouts and the customer's own wording;
this version does not call an AI model, write new marketing claims, upload images, or publish generated websites.

For the owner inbox, visit `/inbox` and sign in with your username and password. In Development, the first startup creates a random owner password in `backend/CoffeeNet.Api/App_Data/admin-login.txt` and saves only its PBKDF2 hash in `admin-account.json`. Keep the login file private; do not commit it. The old access-key login is disabled. The inbox uses an HttpOnly, SameSite=Strict session cookie, expires after 30 minutes, and requires CSRF tokens for login, logout and status updates. Signing out revokes the session; server restarts also sign everyone out. Login is limited to five attempts per five minutes per direct client IP.

Quotes are saved in `backend/CoffeeNet.Api/App_Data/coffeenet.db`, outside the served frontend directory. Requests are available in the inbox immediately and queue an owner email to info@coffeenet.uk plus the authorised direct Gmail copy.

The business details, selected style, palette, email and message are saved together. Repeated requests with
the same request ID and content return the original reference; changing the content under that ID returns HTTP 409.
The PDF endpoint processes business information in memory and does not save it. Draft inputs are kept only
in the current React page and are cleared by a reload or navigation away.

## Build

### Change the owner password

Sign in to `/inbox`, select **Change password**, enter your current password and a new password of at least 8 characters, confirm it, and select **Save new password**. All owner sessions are revoked immediately; sign in again with the new password. The username stays unchanged.

The new password hash is atomically saved in the private `App_Data/admin-account.json` file. This account file takes precedence over the initial `Admin__Username`, `Admin__Password` and `Admin__PasswordHash` bootstrap settings on later restarts. Include it in private server backups. `admin-login.txt` records the initial password only and becomes outdated after a password change. Never edit that text file to reset an account.

```powershell
npm run build
```

Run that command in `frontend`, then build the API from the repository root:

```powershell
dotnet build backend/CoffeeNet.Api
```

## Verification

### Search engine visibility

`npm run build` now pre-renders the marketing and legal pages into HTML, using the same React components as the interactive website. Titles, descriptions, canonical URLs, social previews, Organization/WebSite/WebPage structured data, `robots.txt` and `sitemap.xml` are generated from `frontend/src/config/seo.ts`. The API serves the matching HTML for each public route. The contact alias canonicals to `/enquiry`; owner tools, custom studio and fictional previews are not indexed. Unknown website paths return HTTP 404.

Deploy the frontend and API together for this update. The frontend build requires no browser installation. Keep the public route allowlist in `Program.cs` in sync when adding pages to `seoPages`. Check with `npx playwright test tests/seo.spec.ts tests/navigation.spec.ts` after building the frontend and backend (use `TEST_BROWSER_CHANNEL=msedge` on Windows).

After deployment, add the **Domain property** `coffeenet.uk` in [Google Search Console](https://search.google.com/search-console), then add Google's supplied TXT verification record to the domain's DNS. Do not change existing website or email DNS records. Once ownership is verified:

1. Submit `https://coffeenet.uk/sitemap.xml` in **Sitemaps**.
2. Inspect `https://coffeenet.uk/`, run **Test live URL**, and select **Request indexing** if available.
3. Check **Page indexing** for Google's reasons for excluding pages; inspect `/about`, `/pricing` and `/automation` if needed.
4. Keep business name, URL and service descriptions consistent on genuine business profiles and relevant directories. Add only real projects, testimonials and social profile links. Business Profile eligibility must be checked before creating a profile.

Search Console registration and indexing requests require the owner's Google and DNS access. A sitemap and SEO changes help discovery but do not guarantee indexing or rankings. Search for the specific brand and service (for example, “Coffeenet website design”) as well as the broader shared brand name.

After both builds, run the API integration checks from the repository root:

```powershell
node scripts/test-api.mjs
```

This starts a temporary server on port 5091 with a separate database and checks validation, authentication,
body limits, durable storage, concurrent retry deduplication, status changes, PDF output and rate limiting.
It writes sample PDFs under ignored `test-results/` for visual inspection.

Browser tests start a separate server on port 5093 and use a separate database too:

```powershell
cd frontend
npx playwright install chromium
npm run test:e2e
```

On Windows with Edge installed, use `$env:TEST_BROWSER_CHANNEL = 'msedge'` instead of installing Chromium.
The tests cover real PDF downloads, quote delivery, the private inbox, mobile layout, editing, and network-error recovery.
`TEST_BASE_URL` and `TEST_ADMIN_KEY` can point tests at an explicitly selected test environment; do not use production.
Temporary test databases and keys live in ignored `.local/` directories.

## Deploying the studio and API

### Call bookings

Public contact buttons now open `/book-a-call`; the owner's personal telephone number is removed from the public configuration and legal pages. Sign in at `/inbox` and select **Manage available call times** to add individual dates, UK start times (Europe/London, including GMT/BST) and durations. No availability is published until the owner adds slots. Slots must be in the future and within 180 days; missing/ambiguous daylight-saving times and overlaps are rejected.

Customers choose a published time and submit their name, email, telephone number and optional notes. Successful bookings are confirmed immediately, saved as `call-booking` entries in the private inbox, and offer an `.ics` calendar download. Customer email confirmations, SMS and reminders are not sent. Owner email alerts to info@coffeenet.uk are queued persistently and sent through the configured Gmail sender, with retries for temporary errors. The screen instructs customers to email for cancellation or changes. Booked slots remain reserved even if the enquiry is closed; removal is supported only for unbooked slots.

**Add multiple dates & times** supports date ranges, weekday selection, individual extra dates and multiple start times. **Fill this time range** generates consecutive calls using the selected duration; unwanted times can be removed before saving. The preview shows dates × start times. One protected request adds up to 200 slots transactionally. Exact existing slots are kept (including reserved ones); any other overlap rejects the entire batch. Repeating the same batch safely skips identical slots. Bulk API: `POST /api/admin/call-slots/bulk` with `{ dates: ["yyyy-MM-dd"], times: ["HH:mm"], minutes: 30 }`.

SQLite stores `call_availability`, `call_bookings` and `booking_email_outbox` alongside enquiries. Reserving a slot, saving its inbox entry and enqueueing its owner notification use one transaction; unique slot/request constraints and content fingerprints protect concurrent requests and retries. Availability, bookings and notification state survive restarts. Protect and back up the database as described below.

Routes: public `GET /api/call-slots`, `POST /api/call-bookings`; authenticated `GET/POST/DELETE /api/admin/call-slots`, with existing CSRF protection for mutations. Run `node scripts/test-bookings.mjs` after publishing locally to `.local/deploy/api` for isolated API checks. Existing API checks can target that published DLL using `TEST_API_DLL`.

Authenticated `GET /api/admin/booking-notifications` reports configuration/pending/sent/retry counts without exposing credentials or customer details. See [BOOKING-EMAIL.md](BOOKING-EMAIL.md) and `scripts/test-booking-email.mjs` for the isolated SMTP failure/retry/restart checks.

Build the frontend and publish the API:

```powershell
dotnet publish backend/CoffeeNet.Api -c Release -o output/api
```

Copy `frontend/dist` alongside the published API, then configure these server environment variables:

| Variable | Purpose |
| --- | --- |
| `Admin__Username` | Owner login username (defaults to owner). |
| `Admin__PasswordHash` | Production owner password hash in ASP.NET Identity format. |
| `Admin__Password` | Alternative to the hash: a password of at least 8 characters stored in the host secret store, never in frontend configuration. |
| `DataDirectory` | Absolute path to a persistent, private directory for the SQLite database. |
| `FrontendDirectory` | Absolute path to the built `frontend/dist` directory. |
| `ASPNETCORE_URLS` | Internal listening address appropriate for your hosting environment. |
| `AllowedHosts` | Your public website hostname(s). |
| `ReverseProxy__Enabled` | Set to `true` behind a local Caddy proxy. Only loopback proxies can forward the client IP and HTTPS scheme. Bind the API to `127.0.0.1`. |

Run the published `CoffeeNet.Api.dll` behind HTTPS on a single application instance. It serves the frontend
and API from one origin; no cross-origin API configuration is needed. Keep `DataDirectory` outside the public
web root, restrict it to the service account, and back up SQLite using its backup API or while the server is stopped
(a live database also has WAL sidecar files). A disposable or read-only hosting disk will not preserve enquiries.

The private inbox uses one owner account. Set `Admin__Username` and `Admin__PasswordHash` (or `Admin__Password`) in host secrets to change credentials, then restart the server to revoke sessions. Production login requires HTTPS. Configure trusted proxy forwarding if HTTPS terminates at a reverse proxy. Keep the persistent `session-keys` directory private; Windows production keys use DPAPI. Development/test session keys exist only in memory. Business/website enquiry, review and call alerts use the persistent Gmail SMTP queue described in BOOKING-EMAIL.md; the private inbox remains the source record. Define a retention/deletion process and finalise the existing privacy policy before public launch.

Public quote/PDF endpoints accept at most 20 requests per minute per direct client IP; admin routes allow 60.
The API does not trust forwarded IP headers. When deploying behind a reverse proxy, configure trusted proxy
forwarding and matching edge rate limits for the actual host; otherwise clients behind that proxy share a bucket.
For multiple application instances, replace local SQLite and in-process rate limiting with shared services.

### API routes

| Route | Behaviour |
| --- | --- |
| `GET /api/health` | Process readiness response. |
| `POST /api/brochures` | Accepts a business object and returns an A4 PDF download. |
| `POST /api/quotes` | Accepts `{ requestId, email, message, business }`; returns `{ ok: true, id }` after the SQLite write. |
| `POST /api/reviews` | Accepts `{ requestId, email, phone, website, businessName, address }`; requires email or phone, saves to the private inbox and returns `{ ok: true, id }`. |
| `POST /api/estimates` | Accepts `{ existing, pages, features, support }`; validates choices and returns `{ name, low, high }` in GBP. |
| `GET /api/admin/quotes?offset=0` | Returns 25 newest saved quotes; requires the owner session cookie. |
| `PATCH /api/admin/quotes/{id}` | Accepts `{ status: "new" | "contacted" | "closed" }`; requires the owner session cookie and `X-CSRF-TOKEN` header. |

Business fields: `name` (80 characters), `industry` (60), `offer` (450), `location` (80),
`services` (360, up to 6 lines of 80), `contact` (200), `style` (`clean`, `bold`, `elegant`),
and `colour` (`forest`, `ocean`, `clay`). The first three fields and the two design choices are required.
Quote email is limited to 254 characters; the optional message to 2,000. Request bodies are limited to 32 KiB.
The guided quote form also sends an optional `requirements` object with the same fields as `/api/estimates`.
For these requests, free text is limited to 1,200 characters to leave space for the requirements and price summary.
The server calculates and saves the estimate; client-provided price strings are not used for calculation.

The PDF renderer embeds Noto Sans and Noto Serif from [Google's Noto fonts repository](https://github.com/notofonts/noto-fonts).
Their SIL Open Font License is included in `backend/CoffeeNet.Api/Fonts/LICENSE.txt`.
Font coverage is suitable for Latin, Greek and Cyrillic business copy; full multilingual shaping and emoji support
are not implemented. PDF text wrapping and font resolution follow [PDFsharp's documentation](https://docs.pdfsharp.net/).

## Frontend structure

The /free-review page now posts to the built-in POST /api/reviews endpoint. It accepts an email or phone number, with optional website, business name and town/area. Server-side validation, rate limits and idempotent request IDs protect delivery. Review requests persist in SQLite alongside quotes and appear in /inbox, including a phone link for phone-only requests. No external receiving service or VITE_REVIEW_ENDPOINT setting is needed.

The guided quote form posts structured website requirements to /api/quotes. The API validates the selected requirements, recalculates the indicative Start/Grow/Pro range, and saves the requirements and server-calculated estimate in the inbox message. POST /api/estimates also returns { name, low, high } for valid requirements. Estimates cover the website build; hosting, domains, paid services and ongoing maintenance are separate.

```text
src/
  app/                 Application composition and routing
  components/
    layout/            Global layout components
    ui/                Reusable presentation components
  config/              Site configuration, navigation and routes
  data/                Typed page content and business data
  features/
    home/
      components/      Components used by the home feature
      sections/        Independent homepage sections
  layouts/             Route layouts
  pages/               Route-level page components
  styles/              Global styles and design tokens
  types/               Shared TypeScript types
```

## Why this structure

Route-level pages stay small and compose feature sections.

Business copy and package data do not live inside large JSX files, so they can be reused by the Pricing and Services pages later.

Navigation is defined once and shared by the navbar and footer.

Brand colours are defined as Tailwind theme tokens in `src/styles/index.css`, so a future brand change can be made in one place.

The logo lives in `public/brand`, which gives us a predictable URL for the navbar, footer, favicon and future metadata.

## Next milestone

Configure production hosting, the private owner key, database backups and final privacy copy before opening the studio to customers.
Optional later additions include enquiry email notifications, image uploads and AI-assisted copy generation.

### Business showcases

The homepage now uses illustrative workplace photography. The reusable showcase carousel is retained in source but is no longer mounted on the homepage. `/work` presents the six interactive concepts; `/website-studio` opens the chosen business type directly.

New previews: `/preview/barber` (services, gallery, local booking demo) and `/preview/garage` (services, about, local service-request demo). Booking demos do not send requests or take payment. The separate prominent website-enquiry buttons use `/enquiry?design=barber` or `garage`; the existing quote backend stores `barber-v1` and `garage-v1`, and the private inbox links to the chosen showcase.

Showcase browser checks: `npm run test:e2e --prefix frontend -- showcases.spec.ts` (set `TEST_BROWSER_CHANNEL=msedge` on Windows). Tests cover the retained preview collection, mobile forms, persisted enquiry design IDs and desktop layouts. Images are local under `frontend/public/demos/`; credits are beside the assets.

### Beauty salon showcase

`/preview/salon` adds Bloom & Ritual: a distinct salon design with local photography, a category-filtered treatment menu, salon information and a local-only booking demonstration. The business selector and Our Work link to it. Real website enquiries use `salon-v1` and appear in the existing private inbox with a link to the selected preview. `frontend/tests/salon.spec.ts` covers filtering, booking state, mobile layout, image loading and saved enquiries.

### Coffee shop showcase

`/preview/coffee` adds The Daily Fold café with a filterable example menu, story and visit pages. It is included in the six-business selector and Our Work collection. Website enquiries persist as `coffee-v1` and link to the café in the private inbox. No café orders are submitted. Local photography credits are in `frontend/public/demos/coffee/credits.txt`. `frontend/tests/coffee.spec.ts` checks menu filters, mobile layout, navigation and enquiry persistence.




## Local all-pages alignment review — 19 October 2026

The retained website pages now follow the local business improvement offer, with free initial visits and separately agreed paid work. See [WEBSITE-ALIGNMENT-REVIEW.md](WEBSITE-ALIGNMENT-REVIEW.md) for changes, route coverage and checks. Booking, enquiries, website reviews, the custom studio and all six examples remain available. These changes have not been deployed.

## Local marketing and pricing update — 19 October 2026

The primary CTA is now “Book a free business improvement conversation” and uses the existing call booking page. Pricing presents a free initial conversation, fixed assessment from £99, and tailored implementation project from £199. Optional monthly support from £29 appears below the three offers. The homepage, About page, shared CTAs, booking introduction, FAQ and metadata follow this message. Workplace visit requests and both enquiry journeys remain available. Build and 16 focused browser tests pass; changed pages fit 320, 390, 768, 1280 and 1440px. Production has not been updated.

## Current homepage and visit flow — 19 October 2026

The primary CTA is restored to “Request a Free Business Visit” at /enquiry?type=visit. Its form explains the free initial visit, assessments from £99, tailored projects from £199 and optional monthly support from £29. Pricing appears immediately after How We Work on the homepage, and is linked in both header menus. The Solutions section and navigation item were removed. Homepage and pricing-page cards share one offer component and data source. Assessment and project links preselect their own enquiry type, while call booking remains available separately. Build and focused journey checks pass; all entry links and layouts were checked at 320, 390, 768, 1280 and 1440px. No deployment was made.

## Introductory offers and future standard prices — 19 October 2026

Both shared pricing sections show introductory assessment and project prices of £99 and £199, with optional support from £29/month. The user confirmed intended future standard starting prices of £149, £750 and £99/month. These are displayed crossed out and explicitly labelled as planned future standard rates, rather than previous Coffeenet selling prices or equivalent competitor quotes. No expiry date or percentage saving is claimed. The free visit remains the primary CTA. Build and both-page checks at five viewport widths pass locally. Production is unchanged.

## Published sitemap — 19 October 2026

The live sitemap includes all 12 current public canonical pages. Its explicit route list and build validation prevent accidental inclusion of private, alias or missing pages and detect omitted public metadata routes. The sitemap-only production update and rollback file are recorded in SEO-DEPLOYMENT.md.
