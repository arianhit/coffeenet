import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from './app/App'
import './styles/index.css'

const app = (
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
)
const root = document.getElementById('root')!
// Query-selected forms can differ from the generic pre-rendered page.
if (root.hasChildNodes() && !window.location.search) hydrateRoot(root, app)
else createRoot(root).render(app)
