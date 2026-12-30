import { createServer } from 'vite'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

// Render the same React pages for every visitor; this is not bot-specific content.
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
try {
  const { render, pageSeo, seoPages, sitemapPaths, siteUrl, socialImage, structuredData } = await server.ssrLoadModule('/src/entry-server.tsx')
  const template = await readFile('dist/index.html', 'utf8')
  const escape = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  function html(path, content = '') {
    const seo = pageSeo(path)
    const meta = (name, value, property = false) => `<meta ${property ? 'property' : 'name'}="${name}" content="${escape(value)}" />`
    const head = [
      meta('robots', seo.robots), `<link rel="canonical" href="${escape(seo.canonical)}" />`,
      ...Object.entries({ 'og:title': seo.title, 'og:description': seo.description, 'og:url': seo.canonical, 'og:type': 'website', 'og:site_name': 'Coffeenet', 'og:locale': 'en_GB', 'og:image': socialImage.url, 'og:image:secure_url': socialImage.url, 'og:image:width': String(socialImage.width), 'og:image:height': String(socialImage.height), 'og:image:type': socialImage.type, 'og:image:alt': socialImage.alt }).map(([key, value]) => meta(key, value, true)),
      ...Object.entries({ 'twitter:card': 'summary_large_image', 'twitter:title': seo.title, 'twitter:description': seo.description, 'twitter:image': socialImage.url, 'twitter:image:alt': socialImage.alt }).map(([key, value]) => meta(key, value)),
      `<script id="coffeenet-schema" type="application/ld+json">${JSON.stringify(structuredData(path)).replaceAll('<', '\\u003c')}</script>`,
    ].join('\n    ')
    return template.replace(/<title>.*?<\/title>/s, `<title>${escape(seo.title)}</title>`)
      .replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/>/, meta('description', seo.description))
      .replace('</head>', `${head}\n  </head>`).replace('<div id="root"></div>', `<div id="root">${content}</div>`)
  }
  await mkdir('dist/pages', { recursive: true })
  for (const path of Object.keys(seoPages)) {
    await writeFile(path === '/' ? 'dist/index.html' : `dist/pages/${path.slice(1)}.html`, html(path, render(path)))
  }
  await writeFile('dist/pages/inbox.html', html('/inbox'))
  await writeFile('dist/pages/website-studio-custom.html', html('/website-studio/custom'))
  // Demo routes receive their exact metadata in the browser, without a wrong canonical in the shell.
  await writeFile('dist/shell.html', html('/preview/demo').replace(/<link rel="canonical"[^>]*\/>/, '').replace(/<script id="coffeenet-schema".*?<\/script>/s, ''))
  await writeFile('dist/404.html', html('/not-found', render('/not-found')))
  await writeFile('dist/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`)
  const paths = [...sitemapPaths]
  if (new Set(paths).size !== paths.length) throw new Error('Duplicate sitemap page.')
  const publicPaths = Object.entries(seoPages).filter(([, page]) => !page.noindex && !page.canonical).map(([path]) => path)
  if (publicPaths.some(path => !paths.includes(path))) throw new Error('A public canonical page is missing from the sitemap.')
  for (const path of paths) {
    const page = seoPages[path]
    if (!page || page.noindex || page.canonical || /[?#]/.test(path)) throw new Error('Sitemap entry must be a public canonical page: ' + path)
    const file = path === '/' ? 'dist/index.html' : 'dist/pages/' + path.slice(1) + '.html'
    const content = await readFile(file, 'utf8')
    if (!content.includes('<h1') || !content.includes('rel="canonical" href="' + siteUrl + path + '"')) throw new Error('Sitemap entry has no matching rendered page: ' + path)
  }
  await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map(path => `  <url><loc>${siteUrl}${path}</loc></url>`).join('\n')}\n</urlset>\n`)
  console.log(`Pre-rendered ${Object.keys(seoPages).length} pages with metadata, structured data and sitemap.`)
} finally {
  await server.close()
}
