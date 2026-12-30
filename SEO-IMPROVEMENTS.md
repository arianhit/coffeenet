# Coffeenet SEO improvements — 19 October 2026

## Research and approach

The priority is to help a small business owner understand the service, compare the next steps and make contact. Google recommends useful, original content that answers the reader's needs, descriptive headings and clear authorship. It does not recommend producing many similar pages just to capture searches. See [Google's helpful content guidance](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) and [SEO Starter Guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide).

These changes target relevant intent around small business improvement, business improvement assessments, process improvement and practical business automation in South Yorkshire. No keyword-volume or ranking forecasts have been made; Search Console query data is needed to establish actual demand and results.

## Implemented content

- The homepage heading explicitly identifies **small business improvement in South Yorkshire**. The supporting copy retains the central promise: find and fix processes wasting time and money.
- `/business-assessment` explains the difference between a free initial visit and a paid assessment, the agreed scope, the improvement plan, preparation, an explicitly illustrative example and next steps. Introductory starting price: £99.
- `/process-improvement` explains the service in ordinary language, compares common workflow problems and possible changes, describes implementation and measurement, and explains project pricing from £199.
- `/automation` now explicitly identifies small business automation, explains when it is appropriate, checks needed before implementation, human responsibility and possible third-party charges.
- About and service pages explain workplace visits across Sheffield, Rotherham, Barnsley and Doncaster. They link to the relevant service detail pages.
- Homepage process and pricing sections and the shared footer provide descriptive, crawlable links to the new pages. The main navigation and the user's preferred homepage order are preserved: How We Work, then Pricing, then Industries.
- The free business visit, booking, general enquiry and website-project journeys remain available. All six demonstration websites remain clearly labelled as examples. Prices and planned future rates remain as approved; hypothetical scenarios are not presented as customer results.

The two new pages serve different needs: choosing and understanding an assessment, and understanding implementation. There are no copied town pages, invented offices, testimonials, credentials or claimed customer savings.

## Technical improvements

- Added unique page titles, descriptions, canonical URLs, visible breadcrumbs and matching `BreadcrumbList` markup for the service pages. [Google's breadcrumb documentation](https://developers.google.com/search/docs/appearance/structured-data/breadcrumb) explains the required structure. Structured data does not guarantee a search feature.
- Added service-specific structured data with the current introductory minimum prices and links to the corresponding service pages. The existing homepage/pricing offer catalogue retains £0 / £99 / £199 / £29. Planned future rates are excluded from this data.
- Replaced the generic two-logo social preview with the existing, representative workplace photograph. Its verified dimensions are 1800 × 1013. The homepage's `primaryImageOfPage` identifies that visible photo, while the organisation retains its actual logo. The photograph remains labelled illustrative. [Google's image guidance](https://developers.google.com/search/docs/appearance/google-images) explains these preferred-image hints; Google's thumbnail selection remains automated.
- Pre-rendered all public pages, so their full main content, links and metadata are available without JavaScript. The API explicitly serves the two new routes.
- Regenerated the sitemap with **14 public canonical pages**, including all retained public website tools and legal pages. Demo pages, the private inbox, the custom concept tool and redirect aliases remain excluded and noindexed where appropriate. Unknown pages continue to return a genuine 404.
- `/contact` permanently redirects to `/enquiry`, preserving query parameters. `www.coffeenet.uk` permanently redirects to `coffeenet.uk`, preserving paths, queries and HTTP methods with status 308. Consistent canonical signals help consolidate duplicate URLs. See [Google's canonicalisation guidance](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls).
- Demo websites, the inbox and the custom concept tool load their JavaScript and styles when opened. They are no longer downloaded as part of the main homepage bundle. Public pages remain pre-rendered and hydrate normally.
- Converted the six existing self-hosted fonts to WOFF2, retaining the full character mappings, licences, original TTF fallbacks and `font-display: swap`. WOFF2 font files total 284,080 bytes versus 1,158,896 bytes for the TTF originals, a reduction of about 75.5%. See [web.dev's font optimisation guidance](https://web.dev/learn/performance/optimize-web-fonts). No external font provider or tracking was added.
- The reverse proxy caches content-hashed assets and WOFF2 files for a year. Their names change when content changes; API responses retain their existing no-store behaviour. Existing gzip/Zstandard compression remains enabled. Previous hashed assets are retained on deployment for already open tabs.

## Validation

- Frontend production build and .NET release publish passed.
- Full browser regression: **43 tests passed**, covering existing forms, booking, login, all demos, the studio/PDF tool, responsive navigation, SEO and the new service pages.
- After the final contact redirect, all six focused SEO/service tests passed.
- A separate read-only audit checks all 14 public pages without JavaScript, unique titles/descriptions, canonicals, structured data, the complete sitemap and 32 internal link targets. It checks layouts at 320, 390, 768 and 1440 pixels, service preselection, all lazy-loaded demos/tools, 404 and private-page noindex behaviour. It submits no production enquiries or bookings.
- Visual screenshots and audit output: `test-results/seo-expansion-20261019/`. Deployment checks and the server backup are recorded separately in `SEO-DEPLOYMENT.md`.

The initial JavaScript build falls from 510,369 bytes to 377,175 bytes, plus an 8,430-byte shared runtime. Main CSS falls from 149,262 to 78,221 bytes. These are build/file-size comparisons, not Google field Core Web Vitals or a promise of ranking improvement. Actual live transfer measurements are captured in the production audit.

Final live browser verification passed for all 14 public pages, 32 internal link targets, four viewport widths and the retained tools, with no browser errors or production form submissions. A cold homepage navigation on the same device/browser downloaded 532,426 resource bytes after release versus 1,160,720 before, about **54.1% less** (excluding HTML). This is a single unthrottled lab observation, not a field performance score. Details: `.local/seo-expansion-release-20261019/performance-comparison.json`.

## Google account work and evidence still needed

1. In the verified Search Console property for `https://coffeenet.uk/`, submit or resubmit `sitemap.xml`. Inspect the homepage, `/business-assessment`, `/process-improvement` and `/automation`, run the live test and request indexing. Google chooses when to crawl/index and which title/image to display. [Google's indexing request instructions](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl).
2. Update and verify the real Google Business Profile: accurate business name, the closest accurate available category, website, service area, hours and service descriptions. A business visiting customers should describe its real service area; do not invent public offices. Add genuine business/workplace photos and ask actual customers for honest reviews. [Google's local ranking guidance](https://support.google.com/business/answer/7091) identifies relevance, distance and prominence; website changes alone do not control local placement.
3. Publish genuine case studies when there is completed work and permission: the starting problem, what changed, how it was measured, the period observed and a named author with accurate experience. Add real team/owner information and photos when supplied. No results or identities have been manufactured for this release.
4. Use Search Console's Performance report to compare relevant query impressions, clicks and landing pages over time, filtering local/service terms. Monitor indexing and Core Web Vitals reports. Revise content in response to actual queries and customer questions. No ranking timeline is promised.

Google account changes require the owner's verified account access. This website release does not claim that a Business Profile, Search Console submission or indexing request has been completed.
