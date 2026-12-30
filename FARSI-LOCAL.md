# Farsi language support — published 20 October 2026

The website now offers **English / فارسی** at the top of the main website and every demonstration website. Published to https://coffeenet.uk/ on 20 October 2026 at the user's request, with **English as the default landing language**. Browsers configured in Persian also land in English unless the visitor has explicitly selected Farsi previously.

## Coverage

- All main public pages, pricing, business assessment and process improvement details, automation examples, About, FAQs and legal policies.
- Every website example, including nested pages, project descriptions, service/treatment menus, food menus, ingredients/allergen notes, filters, baskets, offers, demo bookings and checkout.
- Business visit/enquiry, website enquiry, free-review and call-booking journeys: questions, help, placeholders, validation, errors and confirmations.
- The website concept tool, generated preview labels, style and colour choices, quote request and downloadable Persian brochure.
- Owner login, password change, inbox controls, enquiry labels, call availability, bulk availability and follow-up controls.
- Page titles/descriptions, image descriptions, accessibility labels and loading states. Original URLs, email addresses, identifiers, prices and visitor-entered information retain their meaning. Proper brand graphics and technical identifiers are preserved.

## Behaviour

`LanguageProvider` supplies an explicit display translation function to React components. The dictionary is in `frontend/src/i18n/fa.ts` and `fa-details.ts`. No third-party translation service or DOM text replacement is used. Persian copy downloads only when requested; visitors using English do not download the translation dictionaries or Persian PDF engine.

The language choice is saved under `coffeenet-language` in browser local storage. It persists through navigation and reloads. Storage being unavailable does not prevent switching the current page. A failed translation download gives a retryable message. The cookie/storage policy includes the language preference.

Switching languages updates document `lang`/`dir` and uses right-to-left layouts and Persian-capable typography. It does not remount forms or clear answers. Select values and backend IDs remain stable when visible option labels change. Email, URL, phone, date and time fields retain appropriate left-to-right behaviour. Persian and Arabic digits in real phone fields are normalised to ASCII for the existing UK validation. Times still refer to Europe/London and the original bookable instants.

Persian calendar downloads use translated text and fold UTF-8 lines at 75 octets without splitting characters. Persian brochures are generated locally in the browser, using the self-hosted, SIL Open Font Licence Amiri font and the selected colour palette. Text is shaped and laid out correctly in the PDF. English PDFs retain their existing backend journey. The Persian PDF generator is loaded on demand; it does not send the brochure's business details to an external service.

English remains the pre-rendered default. This is a remembered visitor language preference; it does not add separate Persian URLs, hreflang declarations or new sitemap entries. Public routes and the existing canonical/indexing setup remain in place.

## Checks and review

- Production build and TypeScript checks passed.
- The final regression suite covers 48 English/Farsi tests, including all existing website tools and new tests for language persistence, preserving answers, Persian enquiry data/digits, demo select values, Persian PDF output, owner availability, real local call booking and the translated calendar.
- Read-only Farsi audits cover 49 routes and variants, including all nested demo pages. Audits inspect rendered text, image descriptions, accessibility labels and placeholders, and measure horizontal overflow. Original domains, addresses, technical storage names, brand marks and visitor data are not mistaken for untranslated interface copy.
- The final 320px and 1440px audits each passed all 49 routes/variants with no untranslated interface text, browser errors or horizontal overflow. All 48 regression tests passed; the final focused language/SEO checks also passed.
- Audit and screenshot files are under `test-results/farsi-local/`. The PDF was rendered with Poppler and visually checked for correctly joined letters, right-to-left reading order, layout and legibility.
- Dependency security audit reported zero vulnerabilities after the available source-map patch.

Open https://coffeenet.uk/ and choose **فارسی** at the top. The frontend-only release preserved the running API, owner credentials, 1 enquiry, 214 availability slots and 0 bookings. The production backup is `/opt/coffeenet-backup-20261020-083624`; deployment details are in [SEO-DEPLOYMENT.md](SEO-DEPLOYMENT.md). A new local regression confirms English defaults even with a Persian browser locale, no translation dictionaries are downloaded until requested, and switching back to English persists after reload. All 10 focused language/SEO checks passed before publication.

Live desktop and mobile audits each passed all 49 Farsi routes/variants without untranslated interface copy, browser errors or horizontal overflow. English default and remembered language switching also passed. All 14 English public pages and 32 internal link targets passed the live SEO audit. Screenshots were visually checked; no production forms were submitted. Live language reports and screenshots are in `test-results/farsi-production-20261020/`.

## Sources and licences

- Amiri: https://github.com/google/fonts/tree/main/ofl/amiri — font and licence in `frontend/public/fonts/persian/`.
- jsPDF: https://github.com/parallax/jsPDF — loaded only for the Persian PDF download; licence in `frontend/public/licenses/`.
- Arabic-script processing reference: https://parallax.github.io/jsPDF/docs/module-arabic.html.
