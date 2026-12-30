import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router'
import App from './app/App'
export { pageSeo, seoPages, sitemapPaths, siteUrl, socialImage, structuredData } from './config/seo'

export function render(pathname: string) {
  return renderToString(<StaticRouter location={pathname}><App /></StaticRouter>)
}
