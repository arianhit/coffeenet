# MT decoration inside CoffeeNet

MT decoration is a working painting, decorating and property care business section within CoffeeNet. It shares the codebase and database and has its own enquiries and team access. Owner quote alerts send from coffenetad@gmail.com to mtavana24@gmail.com. See [PAINTING-EMAIL.md](PAINTING-EMAIL.md) for delivery details and [MOJI-DEPLOYMENT.md](MOJI-DEPLOYMENT.md) for the original 1 November 2026 release.

On 10 November 2026 the live site adopted the MT decoration name and brighter paint palette. The quote form now includes parquet and laminate flooring, property maintenance and handyman jobs. Project descriptions are optional and the photo step offers a camera option and file upload. Deployment preserved production records, accounts and email settings. The server backup and verification receipt are in `/opt/coffeenet-backup-mt-20261110-141958`.

The admin also offers English and فارسی on the sign-in screen and in the workspace header. The browser remembers the language choice. The Persian workspace reads right to left, and its calendar uses a Monday-first week and UK time. On phones and tablets, the navigation starts closed. The static frontend rollout and verification receipt are in `/opt/coffeenet-backup-mt-fa-20261110-144602`.

## Where it lives

| Area | Route |
| --- | --- |
| Business website | `/painting` |
| Services / gallery / reviews | `/painting/services`, `/painting/work`, `/painting/reviews` |
| Contact / quote request | `/painting/contact`, `/painting/quote` |
| Customer project | `/painting/track/<private-token>` |
| Owner workspace | `/painting/admin` |
| Enquiries / jobs / calendar | `/painting/admin/enquiries`, `/painting/admin/jobs`, `/painting/admin/calendar` |
| Customers / reviews / business settings | `/painting/admin/customers`, `/painting/admin/reviews`, `/painting/admin/settings` |
| Account and password | `/painting/admin/account` |
| Owner-only team management | `/painting/admin/users` |

The homepage's industry examples, Our Work page and website selector link to the application. CoffeeNet's website enquiry form also recognises `painting-v1`, and the existing inbox links to the painting workspace.

The application is served from `frontend/public/painting/`, alongside CoffeeNet's React frontend. Its API is implemented by `backend/CoffeeNet.Api/PaintingBusiness.cs` under `/api/painting/`. There is no separate server, database, owner account or hosting service.

`PaintingStore` uses the existing configured `DataDirectory/coffeenet.db`. Additive tables `painting_records` and `painting_media` hold records and image bytes. Existing CoffeeNet enquiries, bookings and credentials are preserved. Back up the whole SQLite database using the existing backup process.

## Run locally

From the project root:

```powershell
npm run build --prefix frontend
dotnet build backend/CoffeeNet.Api --no-restore
dotnet run --project backend/CoffeeNet.Api --no-build --urls http://localhost:5188
```

Then open `http://localhost:5188/painting`. Sign in at `/painting/admin` with the existing CoffeeNet owner username and password. If this is a fresh Development installation, CoffeeNet creates local credentials in the private `backend/CoffeeNet.Api/App_Data/admin-login.txt`; do not publish that file.

`/painting/admin` is the single owner login entry. Opening a protected subpage while signed out returns to this URL; signing in opens the weekly calendar. If already signed in, the same URL opens the weekly calendar directly. Requests, Jobs and Customers remain accessible from the sidebar on desktop and a visible top navigation on smaller screens. The optional statistics overview is at `/painting/admin/overview`.

For normal development, run `npm run dev --prefix frontend` from the project root and open `http://localhost:5173/painting`. Vite serves all clean painting URLs and starts the API on port 5080 if it is not already running. It restarts its API process if that process exits, preventing the quote form from becoming unavailable when only the frontend remains running. Existing healthy APIs are reused. API logs are in `.local/dev-api.log`. Initial dependency setup requires `npm install --prefix frontend` and `dotnet restore backend/CoffeeNet.Api`. The build-and-run commands above remain an alternative standalone preview.

## Owner setup and workflow

1. Open Business settings. Add the real telephone number, email, service area, working hours, descriptions and consented project photographs. Edit gallery titles/categories, choose a cover and pair uploaded before/after photographs. Publishing consent can be withdrawn while the owner retains private access. The supplied business name is **MT decoration**. Initial photographs are explicitly illustrative inspiration. No customer reviews or customer records are invented.
2. Share `/painting/quote`. A guided journey asks one or two details per screen: decorating choice, work description, optional photographs, optional location/timing, and name plus a preferred contact method. It ends with an editable summary. Back and Change controls preserve answers and photographs. Budget, measurements, surface condition and other detailed trade questions have been removed from this initial request.
3. The confirmation gives a reference and private tracking link. Copy the link and share it using the agreed contact method. Local confirmations do not claim that an email or SMS was sent.
4. Review the saved enquiry, keep private notes and enter quotation information. Convert it into a job, choose applicable progress stages and confirm dates separately for the customer.
5. Use month, week, day or agenda calendar views for jobs, appointments, personal events and unavailable time. Recurring entries have a finite end. Overlaps require the owner's explicit choice. Linked job/event dates update together.
6. Completing a job enables its private review form. Customers can leave any honest 1–5 rating, choose a display name, consent to publication and correct their review. Corrections return to checks. A job has one review.
7. Review moderation checks spam, abuse and personal information. Low ratings are not a removal reason. Published eligible reviews supply the public average and distribution. Photo publication requires separate owner approval.

Owner notifications are saved in the workspace when enabled; opening notifications marks them read. Manual projects can include private photographs. Owner quote email alerts are now configured locally as described in PAINTING-EMAIL.md. Customer email confirmations and SMS are not configured. Existing CoffeeNet booking/enquiry email delivery is unchanged. Email alerts exclude private notes and tracking tokens; customer quotations and date updates are not sent automatically.

## Privacy and local boundaries

- Owner access reuses CoffeeNet's HttpOnly session cookie, authentication, rate limiting and CSRF protection. Public visitors cannot open owner records or private photograph URLs.
- A random, revocable token authorises only its own customer project. The tracking response omits internal notes, contact details, addresses and prices. Only confirmed dates appear.
- Customer photographs are stored as database BLOBs outside the public web root. Gallery/review media becomes public only through consented publication routes.
- Uploads accept up to eight JPEG, PNG or WebP images, at most 5 MB each. The server checks content signatures and sizes.
- Exported owner JSON contains personal data and private notes: store it privately. Deleting a project removes its uploaded photographs, review and linked events; the customer profile remains only if another project uses it.
- The section currently uses `noindex` while business details and portfolio are being prepared. The existing public CoffeeNet sitemap remains unchanged.

## Verification

```powershell
node scripts/test-painting.mjs
$env:TEST_BROWSER_CHANNEL = 'msedge'
npm run test:e2e --prefix frontend -- tests/painting.spec.ts tests/home.spec.ts tests/showcases.spec.ts
```

Tests use isolated temporary `DataDirectory` values under ignored `.local/`. They do not add test enquiries or reviews to the actual business database. The API suite exercises authentication/CSRF, photograph checks, private tracking boundaries, scheduling sync/conflicts, completed-job reviews, corrections, link revocation, restart persistence and deletion.

Verified locally on 29 October 2026: frontend production build and .NET build pass (zero .NET warnings/errors); all **31 painting API integration checks** and **13 browser tests** pass. Browser coverage includes the complete quote-to-review journey, mobile calendar/settings, before-and-after gallery publication/consent withdrawal, existing CoffeeNet homepage and retained example journeys.

### Guided quote refinement — 29 October 2026

`/painting/quote` now uses a dedicated, distraction-free six-step interface with visual decorating choices and one or two fields per screen. Optional photos and location/timing can be skipped. Contact details appear near the end, with a choice of email or phone. Customers can review and change individual answers before sending, retaining their other answers and photo previews. The final submission handles loading, validation and retry without losing the request. No draft personal information is saved in browser storage.

Source: `frontend/public/painting/quote.js` and `quote.css`, loaded by the existing public route. The API and owner workflow are unchanged. The production frontend build, JavaScript syntax checks and all **four focused painting browser tests** pass after the refinement, covering the complete customer/owner journey, mobile validation/back/edit/skip/contact choices, upload retention, failed-submission retry, calendar/settings and gallery consent. Layout overflow checks cover 320px, 390px, 726px and desktop.

### Calendar-first workspace — 29 October 2026

The admin landing page now opens a Google Calendar-style weekly planner rather than the statistics overview. Monday–Sunday columns align events against a 24-hour timeline with half-hour creation slots. The initial view scrolls to 08:00; all-day and multi-day entries appear above the timeline. Colour distinguishes jobs, appointments, unavailable time and personal entries. Overlapping events are placed in separate lanes. Click a slot to add an event, click an existing event to edit, drag an event to move it, and drag its bottom edge to change duration. The resize handle also supports click/keyboard changes of 30 minutes.

Day, month and agenda views remain available, with Today, previous/next, date selection and entry-type filters. Overlap warnings preserve the original schedule until the owner explicitly accepts a conflict. The existing API continues synchronising linked job dates and confirmed customer tracking dates.

The main navigation and event editor are simplified; optional project links, repeats and private notes are grouped under More options. Asset versions are shared consistently across the painting entry point, styles and JavaScript imports so refresh loads the updated interface instead of a cached older admin module.

Validation: production frontend build and JavaScript syntax checks pass. All **six painting browser workflows** pass in isolated databases, split into planner/login checks and the retained customer, mobile calendar/settings, gallery and guided-quote checks. The planner checks cover click creation, persisted duration changes, drag movement, both rejection and intentional acceptance of overlaps, separate overlap lanes, refresh persistence and visible navigation on mobile.

### Account settings — 29 October 2026

Account & security is available from the sidebar and the Account link in the top bar. Its Change password form uses the existing authenticated, CSRF-protected `POST /api/auth/password` endpoint. The current password is required, the new password must contain 8–512 characters, and confirmation must match. Success clears entered values, ends existing owner sessions and returns to the login page with a confirmation. This is the shared CoffeeNet owner account, so changing its password affects both CoffeeNet and MT decoration. The implementation does not change the actual owner's password during development.

The existing CoffeeNet owner account remains the only account with access to CoffeeNet's other private admin tools. Separate MT-only team accounts are now available through Users, as described below. Customer tracking links continue to work without customer accounts.

Validation: the frontend production build and JavaScript syntax checks pass. A focused browser test in `frontend/tests/painting-account.spec.ts` passes using an isolated temporary database. It checks mismatched confirmation, an incorrect current password, CSRF enforcement, other-session revocation, old-password rejection, new-password login and restoring the isolated test password. No production or actual local owner credentials were modified.

### Separate MT-only team accounts — 29 October 2026

Sign in with the existing owner account, then open **Users** at `/painting/admin/users` or **Account → Manage users**.

1. Select **Add user**, enter the person's name, a unique username and a temporary password, then confirm that password.
2. Share `/painting/admin`, the username and temporary password privately. This local setup does not send invitation emails.
3. On first sign-in, the person must replace the temporary password with their own password before the server allows access to business records.
4. The owner can disable/re-enable accounts, reset temporary passwords or remove users. Disable, reset and removal revoke that person's active sessions. Re-enabling an account does not revive old sessions. Removing a user preserves customer records, jobs and calendar entries.

Team users can manage all MT decoration business records, including customer contact details, private project notes, jobs, calendars, reviews and business settings. They cannot access CoffeeNet's enquiry inbox, call-booking administration or notification status, and cannot manage user accounts. User management is enforced by an owner-only server policy; hiding its navigation is only a convenience.

Accounts are stored in a new additive `painting_users` table in the existing `coffeenet.db`. Passwords use ASP.NET Identity hashing with 210,000 iterations. User list/create/update responses omit passwords and hashes. The business JSON export also excludes account credentials. Full SQLite backups preserve team accounts.

The shared authentication cookie now carries an owner or painting scope and a per-account session subject. Every authenticated request checks the account's enabled state and current credential hash. Password changes revoke only that account's sessions; a teammate changing their password does not sign out the owner. The existing owner username and password are preserved.

Validation: .NET and frontend builds pass, with zero .NET warnings/errors. All **30 team-account API checks**, **31 existing painting API checks**, the existing CoffeeNet API regression suite and **two account/team browser workflows** pass using isolated test databases. These cover scope boundaries, CSRF, first-login password setup, owner-only user management, password resets, session revocation, disable/re-enable, deletion, restart persistence and retention of business records. No real team accounts were created during development.

A consistent local SQLite backup and owner-account backup were saved before updating the running application. Its restart signs out existing browser sessions; sign in again with the current owner password to manage users.


## Job progress, customer visits and calendar downloads

Open a request or job from **Requests** or **Jobs**. The project now has a visible status selector with **Save status**, **Schedule job / Change job dates**, **Start work**, and **Add appointment** actions.

- **Schedule job** opens the linked job reservation. Saving its dates adds it to the workspace calendar and marks the project **Job Scheduled**. An existing **Work in Progress** or **Completed** status is preserved when dates change.
- **Start work** marks the project **Work in Progress** immediately. Other stages, including completion, can be saved using the status selector. The customer's existing private tracking link shows these status changes.
- In the event editor, **Linked project** is visible above the advanced settings. A linked appointment or job defaults to sharing its title and dates on that project's private tracking page. The **Show this title and appointment time…** checkbox can keep it private. Shared job reservations also confirm the project's customer dates; private job reservations hide them. Personal and unavailable entries stay private regardless of any submitted sharing flag. Private event notes, customer contacts, prices and unrelated events are never included in the tracking projection.
- Existing calendar entries without a sharing flag are not retroactively published. Open an entry and save it with sharing selected to show it to its customer.
- **Add job to my calendar** in project details, or **Add to my calendar** in a saved event, downloads an `.ics` file for importing into Google Calendar, Outlook or Apple Calendar. Exports use Europe/London daylight-saving rules and contain only the title and date range. This is an import, not ongoing two-way calendar synchronisation. Repeating appointments are separate saved occurrences and export individually.

The shared theme uses a darker forest palette, a system sans-serif for readable body text, stronger field borders, larger labels and buttons, and clearer job controls across public pages, tracking, the quote form and the owner workspace. The new tracking appointments section shows UK dates and times explicitly.

Validation: frontend and backend builds; 37 isolated API integration checks; the new browser scheduling workflow covers scheduling, starting work, linked visit sharing/withdrawal, safe `.ics` downloads, customer dates and mobile layouts. Retained planner and customer browser workflows are also checked after the theme change. Test data stays in temporary databases under `.local/`.


## Home page reviews

The second section of the public home page, directly below the hero, shows the three most recent published customer reviews with a link to all reviews. The section remains visible with a clear empty state when no reviews are published. Reviews are ordered by their submission date, without filtering out low ratings.

Submitting feedback saves it as **Awaiting checks**. To publish an eligible review, open **Admin → Reviews → Review & respond**, choose **Publish eligible review** under Publication status, and save. Customer consent and a completed project are required; photographs have a separate approval checkbox. Pending reviews stay out of both public sections. The existing browser journey checks this approval transition, the home section order and mobile overflow.


## Calendar event editor corrections

**All day** switches the start/end inputs to date-only **Start date** and **Last day** controls. Both dates are included, so a single-day event uses the same date in both fields. The editor converts the last day to the calendar's exclusive midnight end only when saving. Existing all-day reservations display their actual final day when reopened; toggling back to a timed event restores its chosen clock times. Moving the start shifts the end while retaining the duration.

Saving an event focuses the calendar on its saved date and resets the type filter so the event remains visible. Linked job reservations lock their type and project association; selecting a project that already has a job reservation offers **Edit existing job dates** instead of permitting a duplicate. Linked customers are matched automatically. Personal and unavailable entries hide the project/sharing controls and remain private. Repeat end dates appear only for a new repeated event, and existing series clearly edit one occurrence at a time. Date-only job reservations still synchronise inclusive customer project dates. Unchanged event notes retain their IDs and original dates.

Overlap errors retain all entered values and list the conflicting events, with an explicit overlap checkbox for intentional bookings. The editor uses the HTML hidden state consistently so inactive controls and unrelated buttons do not remain visible through CSS display rules.

Validation covers single-day and multi-day all-day bookings, UK clock-change dates, time/date toggles, retained duration, calendar focus/filter visibility, repeat occurrence edits, private-note preservation, overlaps and linked job/customer controls on desktop and mobile. No database migration or server restart is needed for these frontend changes.
