# Coffeenet legal pages: owner review and operations

The Privacy, Website Terms and Cookies pages are implemented in `frontend/src/pages/LegalPage.tsx`. They currently carry a draft notice because the full operator details have not been confirmed. Do not describe them as a compliance certification.

## Details needed for final publication

- Confirm Arian Dehghani's trading status. If a limited company operates the site, use that company's exact name, registration number, registered office and jurisdiction instead of a personal trading identity.
- Confirm a complete geographic/postal address. The supplied “23 Apartments, S61 2LJ” is incomplete.
- Create and test a contact mailbox before publishing its address. An existing working email can be used while domain email is being arranged.
- Confirm VAT status and ensure pricing displays clearly explain any applicable tax before customers agree to pay.

## Operating the notices

- Review closed enquiries regularly and remove personal information when follow-up, contractual, legal or dispute purposes no longer require it. The inbox's closed status does not delete records. The current app has no retention scheduler or deletion UI; a private database process is required to action erasure. Do not promise automatic expiry until implemented and verified.
- Decide and document concrete review intervals and retention periods for enquiries, customer records, server diagnostics and backups. Replace the notice's retention criteria with confirmed periods where possible.
- Maintain a record of rights requests and complaints, verify identity proportionately and respond within applicable deadlines. No dedicated privacy mailbox is currently configured.
- Check whether an ICO data protection fee is payable, using the ICO's self-assessment. Assess and document lawful bases and legitimate interests.
- Review the IONOS processing terms, exact EU hosting location, subprocessors and any overseas support access. Confirm applicable transfer arrangements. Add any email provider, adviser or backup supplier when actually used.
- Establish private backups, test restoration and define backup expiry. Backups are not automatically configured by these frontend pages. Protect the SQLite database, account file and session keys; keep them outside the public directory.
- Issue a written project agreement covering scope, price/taxes, stages, revisions, ownership/licences, hosting, support, cancellation and client responsibilities before accepting a paid project. Website-use terms do not replace that contract.
- Confirm customer status (business/consumer) and supply applicable cancellation information and forms before a consumer distance contract. Obtain the appropriate express request/acknowledgements before starting during a cancellation period.
- Keep the cookie inventory current. Optional trackers are absent in the reviewed code. Assess new storage technologies and provide required controls before enabling them.

## Reference guidance checked

- ICO: https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/individual-rights/right-to-be-informed/
- ICO storage/cookies: https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guide-to-pecr/cookies-and-similar-technologies/
- ICO international transfers: https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/international-transfers/
- GOV.UK distance selling: https://www.gov.uk/online-and-distance-selling-for-businesses/distance-selling
- GOV.UK statutory service rights: https://www.gov.uk/unfair-terms-in-sales-contracts/implied-rights

Reviewed 3 October 2026. Recheck when the service or applicable requirements change.
