import { Navigate, Route, Routes } from 'react-router'
import { lazy, Suspense } from 'react'
import { utilityRoutes } from '../config/routes'
import SiteLayout from '../layouts/SiteLayout'
import HomePage from '../pages/HomePage'
import FreeReviewPage from '../pages/FreeReviewPage'
import PricingPage from '../pages/PricingPage'
import AutomationPage from '../pages/AutomationPage'
import WorkPage from '../pages/WorkPage'
import AboutPage from '../pages/AboutPage'
import BusinessTypePage from '../pages/BusinessTypePage'
import PlaceholderPage from '../pages/PlaceholderPage'
import EnquiryPage from '../pages/EnquiryPage'
import LegalPage from '../pages/LegalPage'
import BookCallPage from '../pages/BookCallPage'
import BusinessAssessmentPage from '../pages/BusinessAssessmentPage'
import ProcessImprovementPage from '../pages/ProcessImprovementPage'
import { useLanguage } from '../i18n/LanguageProvider'

// These interactive tools and demonstrations are served as noindex shells.
// Load them on demand so they do not delay the public business pages.
const WebsiteStudioPage = lazy(() => import('../pages/WebsiteStudioPage'))
const QuoteInboxPage = lazy(() => import('../pages/QuoteInboxPage'))
const CoffeeDemoPage = lazy(() => import('../pages/CoffeeDemoPage'))
const SalonDemoPage = lazy(() => import('../pages/SalonDemoPage'))
const GarageDemoPage = lazy(() => import('../pages/GarageDemoPage'))
const BarberDemoPage = lazy(() => import('../pages/BarberDemoPage'))
const ConstructionDemoPage = lazy(() => import('../pages/ConstructionDemoPage'))
const RestaurantDemoPage = lazy(() => import('../pages/RestaurantDemoPage'))

export default function AppRoutes() {
  const { t } = useLanguage()
  return (
    <Suspense fallback={<p role="status" className="p-8 text-center">{t('Loading…')}</p>}><Routes>
      <Route path="preview/coffee/*" element={<CoffeeDemoPage />} />
      <Route path="preview/salon/*" element={<SalonDemoPage />} />
      <Route path="preview/garage/*" element={<GarageDemoPage />} />
      <Route path="preview/construction/*" element={<ConstructionDemoPage />} />
      <Route path="preview/restaurant/*" element={<RestaurantDemoPage />} />
      <Route path="preview/barber/*" element={<BarberDemoPage />} />
      <Route element={<SiteLayout />}>
        <Route index element={<HomePage />} />
        <Route path="free-review" element={<FreeReviewPage />} />
        <Route path="pricing" element={<PricingPage />} />
        <Route path="automation" element={<AutomationPage />} />
        <Route path="business-assessment" element={<BusinessAssessmentPage />} />
        <Route path="process-improvement" element={<ProcessImprovementPage />} />
        <Route path="work" element={<WorkPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="websites" element={<Navigate to="/website-studio" replace />} />
        <Route path="website-studio" element={<BusinessTypePage />} />
        <Route path="website-studio/custom" element={<WebsiteStudioPage />} />
        <Route path="inbox" element={<QuoteInboxPage />} />
        <Route path="quote-inbox" element={<Navigate to="/inbox" replace />} />
        <Route path="enquiry" element={<EnquiryPage />} />
        <Route path="contact" element={<EnquiryPage />} />
        <Route path="book-a-call" element={<BookCallPage />} />
        <Route path="privacy" element={<LegalPage policy="privacy" />} />
        <Route path="terms" element={<LegalPage policy="terms" />} />
        <Route path="cookies" element={<LegalPage policy="cookies" />} />

        {utilityRoutes.filter((route) => !['free-review', 'pricing', 'automation', 'work', 'about', 'contact', 'privacy', 'terms', 'cookies'].includes(route.path)).map((route) => (
          <Route
            key={route.path}
            path={route.path}
            element={<PlaceholderPage title={route.title} description={route.description} />}
          />
        ))}

        <Route
          path="*"
          element={
            <PlaceholderPage
              title="Page not found"
              description="The page you requested does not exist or has moved."
            />
          }
        />
      </Route>
    </Routes></Suspense>
  )
}
