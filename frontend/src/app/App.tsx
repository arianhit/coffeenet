import AppRoutes from './AppRoutes'
import Seo from './Seo'
import { LanguageProvider } from '../i18n/LanguageProvider'

export default function App() {
  return <LanguageProvider><AppRoutes /><Seo /></LanguageProvider>
}
