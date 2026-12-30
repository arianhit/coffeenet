# MT decoration quote request email alerts

Enabled locally on 30 October 2026 and in production on 1 November 2026.

Production sends through the existing server-side Gmail credential with admin links at https://coffeenet.uk/painting/admin. Painting requests stay separate from CoffeeNet’s main inbox and mail queue. Gmail accepted a labelled production test to the configured recipient at 17:23 UK time on 1 November 2026. See [MOJI-DEPLOYMENT.md](MOJI-DEPLOYMENT.md) for the backup and verification record.

- From: **coffenetad@gmail.com**
- To: **mtavana24@gmail.com**
- Trigger: a newly submitted MT decoration quote request or contact enquiry.

Gmail authenticated and accepted one clearly labelled setup test at 13:28 UK time on 30 October 2026. No customer record or booking was created for this test. Provider acceptance is recorded; inbox receipt has not been independently checked. That October test was local; production activation is recorded below.

The alert includes the request reference, customer contact details, service, location, work description and a link to the private enquiry workspace. The customer's email is Reply-To only. Sender and recipient are fixed on the server; visitor input cannot override them. Private tracking tokens, internal notes and attachments are excluded. Customer confirmation emails and SMS are separate and remain unconfigured.

## Owner controls

Open `/painting/admin/settings` and find **Quote email alerts**. The owner can pause sending, replace the Gmail app password or send a labelled test email. The panel shows the configured addresses, pending/sent/retrying counts and latest test result. Team users cannot change the sending credential or send setup tests.

The app password is stored only as an encrypted value in private `App_Data/painting-email.json`. A separate persistent Data Protection key ring under `App_Data/painting-email-keys` uses Windows DPAPI protection. These files are excluded from source control, builds, public responses and business record exports. Do not place Gmail credentials in frontend files or ordinary environment examples.

For a separately configured server, `PaintingEmail__Password` may supply the app password through host secrets. A matching `BookingEmail__Username`/`Password` can also supply the existing sender credential. `PaintingEmail__Enabled` controls the default; saved owner settings take precedence. Real sending always uses authenticated Gmail SMTP with STARTTLS on port 587 and normal certificate validation. `PaintingEmail__PublicBaseUrl` determines the admin link; local default is `http://localhost:5173`.

## Delivery

`painting_email_outbox` is added to the existing SQLite database. Creating a public request and queuing its notification use one transaction. Sending happens in the background, with retries capped at one hour. Pausing or missing credentials leaves requests saved and notifications pending. Manual owner-created jobs/enquiries, reviews and project edits do not generate quote emails. Existing records are not backfilled. Deleting a project removes its queue row.

The quote and contact forms retain a request UUID in memory across submission retries, preventing duplicate records and queue entries after a lost response. Reusing a UUID with different content is rejected. Replacing a customer's tracking link invalidates replay access to that original response. Retried deliveries retain their Message-ID. A process interruption after SMTP acceptance but before recording success can still result in another SMTP attempt.

Existing CoffeeNet call and general enquiry alerts retain their original configuration and recipients.

## Validation

`node scripts/test-painting-email.mjs` uses an isolated database and loopback SMTP relay. It covers fixed addressing, Unicode/plain-text details, Reply-To, persistence, failure/retry, duplicate submission protection, credential encryption and restart decryption, test messages, tracking revocation, privacy deletion and owner-only configuration. It sends no Internet mail. Existing CoffeeNet SMTP regression tests and the 37 painting API checks also pass. Browser checks cover private settings, blank password redisplay, mobile layout and safe quote retries.
