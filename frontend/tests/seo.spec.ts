import { expect, test } from '@playwright/test'

test('production responses contain crawlable content and page-specific metadata', async ({ request }) => {
  for (const [path, title] of [['/', 'Small Business Improvement in South Yorkshire'], ['/pricing', 'Business Improvement Pricing'], ['/about', 'About Coffeenet'], ['/automation', 'Business Automation'], ['/work', 'Website Design Examples'], ['/website-studio', 'Website Previews'], ['/free-review', 'Website Review'], ['/enquiry', 'Free Business Visit'], ['/book-a-call', 'Business Improvement Call'], ['/privacy', 'Privacy Policy'], ['/terms', 'Terms'], ['/cookies', 'Cookie Policy']]) {
    const response = await request.get(path)
    expect(response.status(), path).toBe(200)
    const html = await response.text()
    expect(html).toContain(title)
    expect(html).toContain('<h1')
    expect(html).toContain(`rel="canonical" href="https://coffeenet.uk${path}"`)
    expect(html).toContain('name="robots" content="index, follow')
    expect(html).toContain('application/ld+json')
  }
  const alias = await request.get('/contact')
  expect(await alias.text()).toContain('rel="canonical" href="https://coffeenet.uk/enquiry"')
  const contactRedirect = await request.get('/contact?type=assessment', { maxRedirects: 0 })
  expect(contactRedirect.status()).toBe(301)
  expect(contactRedirect.headers().location).toBe('/enquiry?type=assessment')
  const robots = await request.get('/robots.txt')
  expect(robots.status()).toBe(200)
  expect(await robots.text()).toContain('Sitemap: https://coffeenet.uk/sitemap.xml')
  const sitemap = await request.get('/sitemap.xml')
  expect(sitemap.status()).toBe(200)
  const xml = await sitemap.text()
  expect(xml).toContain('<loc>https://coffeenet.uk/</loc>')
  expect(xml).not.toMatch(/\/inbox|\/preview|\/contact|\/website-studio\/custom/)
  const listed = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(match => match[1])
  expect(new Set(listed).size).toBe(14)
  for (const url of listed) {
    const page = await request.get(new URL(url).pathname)
    expect(page.status(), url).toBe(200)
    const content = await page.text()
    expect(content).toContain('rel="canonical" href="' + url + '"')
    expect(content).toContain('name="robots" content="index, follow')
  }
  expect(listed).not.toContain('https://coffeenet.uk/solutions')
  for (const path of ['/inbox', '/website-studio/custom', '/preview/coffee']) {
    const response = await request.get(path)
    expect(response.status()).toBe(200)
    expect(response.headers()['x-robots-tag']).toContain('noindex')
    expect(await response.text()).toContain('name="robots" content="noindex, follow"')
  }
  const missing = await request.get('/this-page-does-not-exist')
  expect(missing.status()).toBe(404)
  expect(missing.headers()['x-robots-tag']).toContain('noindex')
  const redirect = await request.get('/websites', { maxRedirects: 0 })
  expect(redirect.status()).toBe(301)
  expect(redirect.headers().location).toBe('/website-studio')
})

test('pre-rendered pages hydrate and navigation updates SEO without duplicate tags', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  for (const path of ['/pricing', '/about', '/automation', '/work', '/website-studio', '/free-review', '/enquiry', '/book-a-call', '/privacy', '/terms', '/cookies']) {
    await page.goto(path)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://coffeenet.uk${path}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    // Interactivity, metadata effects and hydration must all finish before navigation.
    await expect(page.getByRole('main')).toHaveAttribute('tabindex', '-1')
  }
  await page.goto('/')
  await expect(page).toHaveTitle('Small Business Improvement in South Yorkshire | Coffeenet')
  await page.getByRole('navigation', { name: 'Main navigation', exact: true }).getByRole('link', { name: 'About', exact: true }).click()
  await expect(page).toHaveTitle('About Coffeenet | Business Improvement in South Yorkshire')
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://coffeenet.uk/about')
  await expect(page.locator('meta[name="description"]')).toHaveCount(1)
  await expect(page.locator('meta[name="robots"]')).toHaveCount(1)
  await expect(page.locator('#coffeenet-schema')).toHaveCount(1)
  await page.goto('/enquiry?design=coffee')
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://coffeenet.uk/enquiry')
  expect(errors).toEqual([])
})

test('home content is available without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Small business improvement')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('in South Yorkshire.')
  await expect(page.locator('#request-visit a[href="/enquiry"]')).toBeVisible()
  await expect(page.locator('#request-visit a[href="/book-a-call"]')).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Main navigation', exact: true }).getByRole('link', { name: 'About', exact: true })).toHaveAttribute('href', '/about')
  await page.goto('/about')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Better business starts')
  await context.close()
})


test('public offer markup uses current starting prices and stays in sync after navigation', async ({ page, request }) => {
  for (const route of ['/', '/pricing']) {
    const html = await (await request.get(route)).text()
    const raw = html.match(/<script id="coffeenet-schema" type="application\/ld\+json">(.*?)<\/script>/s)?.[1]
    expect(raw).toBeTruthy()
    const graph = JSON.parse(raw!)['@graph']
    const catalog = graph.find((item: any) => item['@type'] === 'OfferCatalog')
    expect(catalog.itemListElement.map((offer: any) => offer.priceSpecification.minPrice)).toEqual([0, 99, 199, 29])
    expect(catalog.itemListElement.every((offer: any) => offer.priceSpecification.priceCurrency === 'GBP')).toBe(true)
    expect(catalog.itemListElement[3].priceSpecification.referenceQuantity).toMatchObject({ value: 1, unitCode: 'MON' })
    expect(catalog.itemListElement.map((offer: any) => offer.itemOffered['@type'])).toEqual(['Service', 'Service', 'Service', 'Service'])
    expect(raw).not.toMatch(/aggregateRating|reviewCount|priceValidUntil|plannedStandardPrice/)
    await page.goto(route)
    await expect(page.locator('[data-nosnippet] del')).toHaveCount(3)
    await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute('content', '1800')
    await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute('content', '1013')
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image')
    await expect(page.locator('meta[name="twitter:image:alt"]')).toHaveAttribute('content', 'Illustrative workplace photograph: a trades professional reviewing building plans')
    await expect.poll(async () => JSON.parse(await page.locator('#coffeenet-schema').textContent() || '{}')['@graph']?.find((item: any) => item['@type'] === 'OfferCatalog')?.itemListElement.length).toBe(4)
  }
  await page.getByRole('navigation', { name: 'Main navigation', exact: true }).getByRole('link', { name: 'About', exact: true }).click()
  await expect.poll(async () => JSON.parse(await page.locator('#coffeenet-schema').textContent() || '{}')['@graph']?.some((item: any) => item['@type'] === 'OfferCatalog')).toBe(false)
  await expect(page.locator('#coffeenet-schema')).toHaveCount(1)
})
