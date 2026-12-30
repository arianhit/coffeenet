# Coffeenet website alignment review

Reviewed locally on 19 October 2026; the approved changes were subsequently deployed the same day. The historical local review notes below describe implementation stages. Current release: SEO-DEPLOYMENT.md. All 40 local tests and live desktop/mobile verification passed; production account and data were preserved.

## Current visit and homepage update

The primary CTA is restored to “Request a Free Business Visit” and opens the preselected visit enquiry form. The form includes the new assessment, project and optional support offers. Pricing appears immediately after How We Work on the homepage and has a header link on desktop and mobile. Solutions was removed from the homepage and navigation. Shared offer cards keep the homepage and pricing page consistent; assessment and project links open the corresponding preselected enquiry. Call booking remains a secondary option. Build, functional checks and five viewport checks pass locally. This supersedes the conversation-led primary CTA below.

## Later marketing update

The primary CTA now reads “Book a free business improvement conversation” and opens the existing call booking system. The pricing page has three offers: free initial conversation, fixed assessment from £99 and tailored project from £199. Optional monthly support from £29 appears below. This supersedes the visit-led primary CTA described in the earlier review below. Visit requests remain available. The new build and 16 focused tests pass, with mobile, tablet and desktop layout checks. All changes are local.

## Positioning used

Coffeenet visits workplaces in South Yorkshire, understands daily operations, identifies opportunities and helps implement practical improvements. Any business or industry is welcome. The initial business visit is free; detailed assessments, implementation and continuing support are agreed and priced separately. Websites, automation and AI are possible solutions rather than the main product.

## Changes

- Replaced the old website-package pricing page with the free initial visit, paid assessment, practical implementation and optional continuing support. Website estimate enquiries remain available.
- Changed shared service-page calls to action to Request a Free Business Visit. Clarified that a visit request is arranged after contact, while the retained call booking page confirms an actual available call slot.
- Positioned automation examples around observed operational needs and separately scoped workflows.
- Labelled the work collection as demonstration websites, with any industry welcome. Retained all six demos, their subpages, ordering/booking demonstrations and design-specific real enquiry links. Return links now lead to the homepage Industries section or the website examples collection.
- Explained the optional role of the website picker, draft studio and free website review. Added links back to business visits and to the custom website concept tool.
- Updated footer navigation so pricing, automation examples, website examples and website reviews remain discoverable.
- Renamed the private owner page Enquiry inbox. Search now includes industry, location and requested help as well as business, contact and message. Existing accounts, availability tools and records were preserved.
- Updated page metadata, privacy data inventory and service descriptions in the terms. Removed the conflicting policy-page title override. The custom studio has a descriptive title and remains excluded from indexing.
- Replaced the missing-page milestone placeholder with a useful explanation and homepage route.

## Verification

- TypeScript build and Vite static page generation pass. Existing bundle-size advisory remains.
- 51 routes and page variants were checked at 390px and 1440px. Each finished rendering a heading, with no horizontal overflow, broken images or JavaScript page errors. All internal page destinations found during that scan are included; five additional links are local photography credit files.
- Screenshots were visually checked for the changed pricing, automation and website-picker pages. The retained enquiry flow also has 320px coverage in the browser suite.
- The full browser run passed 35 tests and exposed five tests using superseded form steps or sign-out labels. Those tests were updated; the focused rerun passed all 14 tests, including all five previously failing journeys, enquiry search and SEO. All 40 unique suite tests now have a passing result across these runs.
- The final automation, website picker and custom studio pages also fit 320px, 768px and 1440px. Custom studio metadata, website-specific enquiry routing and all photography credit files were verified.
- Functional browser verification uses an isolated temporary test database, not the development or production data. Tests cover business and website enquiries, free review delivery, owner access, availability, call booking, website studio/PDF, all six examples and metadata.

## Existing publication detail

The legal pages retain their existing draft notice because the operator’s trading status still needs confirmation. This review updates factual service and form descriptions; it does not finalise that business detail or certify legal compliance.

## Route inventory

- /
- /about
- /pricing
- /automation
- /work
- /website-studio
- /website-studio/custom
- /free-review
- /enquiry
- /enquiry?type=visit
- /enquiry?type=website
- /contact
- /book-a-call
- /privacy
- /terms
- /cookies
- /inbox
- /quote-inbox
- /websites
- /this-page-does-not-exist
- /preview/barber
- /preview/barber/services
- /preview/barber/gallery
- /preview/barber/book
- /preview/coffee
- /preview/coffee/menu
- /preview/coffee/story
- /preview/coffee/visit
- /preview/construction
- /preview/construction/projects
- /preview/construction/services
- /preview/construction/about
- /preview/construction/contact
- /preview/garage
- /preview/garage/services
- /preview/garage/book
- /preview/garage/about
- /preview/restaurant
- /preview/restaurant/menu
- /preview/restaurant/offers
- /preview/restaurant/basket
- /preview/restaurant/checkout
- /preview/restaurant/confirmation
- /preview/restaurant/website
- /preview/salon
- /preview/salon/treatments
- /preview/salon/book
- /preview/salon/salon
- /preview/construction/projects/woodland-house
- /preview/construction/projects/a-room-to-gather
- /preview/construction/projects/inside-out

Audit details and screenshots: test-results/alignment/. Repeatable read-only audit: .local/audit-pages.cjs.
