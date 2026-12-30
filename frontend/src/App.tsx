import { Route, Routes } from 'react-router'
import SiteLayout from './layouts/SiteLayout'
import HomePage from './pages/HomePage'
import PlaceholderPage from './pages/PlaceholderPage'

export default function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route index element={<HomePage />} />
        <Route path="websites" element={<PlaceholderPage title="Websites" />} />
        <Route path="automation" element={<PlaceholderPage title="Automation" />} />
        <Route path="pricing" element={<PlaceholderPage title="Pricing" />} />
        <Route path="work" element={<PlaceholderPage title="Our Work" />} />
        <Route path="about" element={<PlaceholderPage title="About" />} />
        <Route path="contact" element={<PlaceholderPage title="Contact" />} />
        <Route path="free-review" element={<PlaceholderPage title="Free Website Review" />} />
        <Route path="privacy" element={<PlaceholderPage title="Privacy Policy" />} />
        <Route path="terms" element={<PlaceholderPage title="Terms" />} />
        <Route path="cookies" element={<PlaceholderPage title="Cookie Policy" />} />
        <Route path="*" element={<PlaceholderPage title="Page not found" />} />
      </Route>
    </Routes>
  )
}
