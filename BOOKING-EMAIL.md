# Owner email notifications

Confirmed call bookings, business/visit enquiries, website enquiries and website review requests enqueue one owner email in the same SQLite transaction as their saved record. Messages go to **info@coffeenet.uk**, with the owner's explicitly authorised **direct copy to the configured Gmail account**. There are no customer confirmation emails or alerts for fictional demo bookings/orders. Visitor inputs cannot change recipients.

## Production status — 20 October 2026

**Call, enquiry and review alerts are enabled using Gmail SMTP, including the authorised direct Gmail copy.** Both recipients are in the SMTP envelope (To: info, Cc: direct owner copy). The configured Gmail account supplies sender/authentication; customers' addresses remain Reply-To only. Phone-only reviews omit Reply-To. The app password is stored only in the private server environment (`0600`), not in source or frontend files.

The user confirmed that info@coffeenet.uk forwards back to the same Gmail sender. [Google documents that mail to your own alias can remain in Sent/All Mail while mail directly to the primary account reaches Inbox](https://knowledge.workspace.google.com/admin/support/troubleshooting/messages-sent-to-email-alias-or-group-arent-in-my-inbox?hl=en). This is a likely explanation for the earlier test not appearing in Inbox; no Gmail contents were inspected. The original enquiry had a separate confirmed cause: only call bookings were queued by the earlier version.

Published the fix at `/opt/coffeenet-backup-20261020-101616`. The existing missed enquiry `7891436f-5710-416a-b2cc-465c8cd49627`, submitted at 10:04 UTC, was queued once without creating a new submission. The actual application worker recorded Gmail acceptance on its first attempt, with no error. Subject: `Coffeenet: new business enquiry`. **The owner confirmed receiving this alert in Gmail on 20 October 2026.** Delivery is verified by both server records and recipient confirmation; no mailbox inspection was needed.

The release preserved 2 enquiries, 214 availability slots, 0 bookings and owner credentials. Its consistent database/API/frontend/environment backup is private. English remains the default; all 14 public pages passed server checks. All 17 focused browser checks, existing API/booking tests and isolated SMTP tests passed. The local SMTP test verifies both recipients, enquiry details, website enquiries, phone-only reviews, concurrent retries and restart safety. Live desktop/mobile checks passed with no browser errors. Report: `test-results/owner-alerts-production-20261020/audit.json`.

An initial proposed Gmail/IMAP diagnostic was rejected by automatic approval review because the SMTP credential was provided for sending and did not authorise reading mailbox contents. That check was not executed. Diagnosis instead used a server-only read-only script containing no mailbox access or credential reads. No customer message bodies were displayed.

Initial SMTP activation was verified on 20 October 2026 at 09:45 UTC: Gmail authenticated and accepted one clearly labelled setup email to info@coffeenet.uk. Subject: `TEST — Coffeenet booking email alerts setup`; reference: `smtp-setup-20261020-094513`. This did not create a call booking or customer record. At that stage there was no direct copy, and only call alerts were enabled. The later enquiry/copy fix above supersedes that configuration.

Mail configuration backup: `/opt/coffeenet-mail-backup-20261020-094513`. The running service received all SMTP settings, application/public health and booking availability passed, the API binary and owner account were unchanged, and the existing 1 enquiry, 214 availability slots and 0 bookings were preserved. Pending/sent booking alert counts were both 0 at activation. The application restarted to load the settings, requiring owner sign-in again. The earlier application release backup remains `/opt/coffeenet-backup-20261020-085706`.

All 11 focused booking/Farsi/SEO browser checks passed, along with the isolated email test and existing booking/general API checks. Final dependency audit reported no vulnerable packages. Live desktop/mobile checks verified the corrected name «آرین دهقانی» on all three policy pages, English default, language switching, booking availability and protected notification status, with no browser errors or production submissions. Report: `test-results/booking-email-production-20261020/audit.json`.

## Delivery setup

Production uses `smtp.gmail.com`, port `587`, `Security=StartTls`, with the full Gmail address as both `Username` and `FromAddress` and a Google app password. These follow [Google's official SMTP settings](https://support.google.com/mail/answer/7104828?hl=en-uk) and [app-password instructions](https://support.google.com/accounts/answer/185833?hl=en). Incoming forwarding at info@coffeenet.uk is independent of the authenticated Gmail sender.

These server-only variables are configured in `/etc/coffeenet.env`. Placeholder example for maintenance:

```dotenv
BookingEmail__Enabled=true
BookingEmail__Host=smtp.gmail.com
BookingEmail__Port=587
BookingEmail__Security=StartTls
BookingEmail__Username=YOUR_SENDING_GMAIL_ADDRESS
BookingEmail__Password=REPLACE_ON_SERVER_ONLY
BookingEmail__FromAddress=YOUR_SENDING_GMAIL_ADDRESS
BookingEmail__CopyTo=YOUR_AUTHORISED_DIRECT_GMAIL_ADDRESS
```

Implicit TLS uses `Security=SslOnConnect` and normally port 465. Production always requires encryption, normal certificate validation and authentication. Plain SMTP is available only to loopback relays in the isolated Testing environment. Do not put credentials in source, frontend environment variables, release archives or command output. Store the environment file privately and restart `coffeenet` after changing settings.

The primary recipient is fixed in the server; only the server administrator can configure the optional authorised CopyTo address. The customer address appears only as Reply-To. Plain-text call alerts contain the booking reference, UK date/time, duration, contact details, notes and inbox link. Enquiry/review alerts include business name/type, requested help, location, contact details and submitted message, with a matching subject. The From address is the configured sender, never customer input. UK times use Europe/London including GMT/BST. Persian names and notes retain their original Unicode.

An unconfigured sender leaves notifications pending without blocking requests. The worker retries temporary errors with increasing delays capped at one hour. Pending and sent state survives restart; replaying a request does not create another notification. Old records are not automatically backfilled; the one missed enquiry was explicitly replayed during this fix. SMTP acceptance is recorded as sent; acceptance cannot guarantee inbox placement. An interruption after provider acceptance but before SQLite records it may cause a retry, as with other SMTP queues. Retries retain the same Message-ID. The existing `booking_email_outbox` table and `BookingEmail__` configuration prefix are retained for compatibility and now serve all owner alerts.

Authenticated `GET /api/admin/booking-notifications` reports aggregate call/enquiry/review `configured`, `pending`, `sent` and `retrying` status, with no credentials or customer details. Access requires the existing owner session. Logs contain only reference/error category, without message bodies, provider replies or credentials.

## Validation

Publish locally to `.local/owner-alerts-release-20261020/api`, then run `node scripts/test-booking-email.mjs` with loopback permission. It runs an isolated API/database and a local-only SMTP relay, testing calls/enquiries/reviews, both recipients, concurrent/idempotent saves, disabled sending, failed delivery, restart recovery, reply-to/phone-only input, UK times, Unicode/plain-text content, private status and no duplicate successful alerts. It does not send Internet mail.

Booking, Farsi and SEO browser regressions run against the isolated published API via `TEST_API_DLL`. Production verification must not make a fake booking. Once the provider is configured, a clearly labelled test email can verify provider acceptance without reserving a production slot.

SMTP implementation follows [MailKit's official example](https://github.com/jstedfast/MailKit). For an IONOS mailbox, confirm the account's [official outgoing mail settings](https://www.ionos.co.uk/help/index.php?id=2490); an address configured only as a forwarding destination still needs a sending account/provider.
