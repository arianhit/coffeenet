import { expect, test } from '@playwright/test'

test('service pages expose useful content, matching structured data and enquiry choices without JavaScript', async ({ browser, request }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  for (const [path, heading, price, choice] of [
    ['/business-assessment', 'Business improvement assessment.', 99, 'assessment'],
    ['/process-improvement', 'Business process improvement.', 199, 'project'],
  ] as const) {
    const response = await page.goto(path)
    expect(response?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1 })).toContainText(heading)
    await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Home')
    await expect(page.locator('main')).toContainText('Sheffield')
    await expect(page.locator('main')).toContainText('Rotherham')
    await expect(page.locator('main')).toContainText('Barnsley')
    await expect(page.locator('main')).toContainText('Doncaster')
    await expect(page.locator(`main a[href="/enquiry?type=${choice}"]`)).toBeVisible()
    await expect(page.locator('main a[href="/enquiry?type=visit"]')).toBeVisible()
    const graph = JSON.parse(await page.locator('#coffeenet-schema').textContent() || '{}')['@graph']
    const service = graph.find((item: any) => item['@type'] === 'Service')
    expect(service.offers.priceSpecification.minPrice).toBe(price)
    expect(service.url).toBe('https://coffeenet.uk' + path)
    expect(graph.find((item: any) => item['@type'] === 'BreadcrumbList').itemListElement[1].item).toBe(service.url)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', service.url)
    expect((await request.get(path + '/')).status()).toBe(200)
  }
  await page.goto('/')
  await expect(page.locator('#how-we-work a[href="/business-assessment"]')).toBeVisible()
  await expect(page.locator('#how-we-work + section')).toHaveAttribute('id', 'pricing')
  const graph = JSON.parse(await page.locator('#coffeenet-schema').textContent() || '{}')['@graph']
  expect(graph.find((item: any) => item['@id'] === 'https://coffeenet.uk/#webpage').primaryImageOfPage.url).toContain('/planning.jpg')
  await context.close()
})

test('service navigation hydrates and carries the chosen service into the existing form', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  for (const [path, link, choice] of [
    ['/business-assessment', 'Ask about an assessment', 'A practical improvement plan'],
    ['/process-improvement', 'Discuss an improvement project', 'Putting an improvement into practice'],
  ]) {
    await page.goto(path)
    await page.getByRole('link', { name: link, exact: false }).click()
    await expect(page.getByRole('radio', { name: choice, exact: false })).toBeChecked()
    await expect(page.locator('#coffeenet-schema')).toHaveCount(1)
    await expect(page.getByRole('form', { name: 'Send a business enquiry' })).toBeVisible()
  }
  expect(errors).toEqual([])
})
