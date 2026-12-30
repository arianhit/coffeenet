import { expect, test } from '@playwright/test'

const sections = [
  ['How We Work', 'how-we-work'],
  ['Industries', 'industries'],
  ['Contact', 'request-visit'],
] as const

test('homepage keeps the existing enquiry form and booking journey accessible', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/')
  const main = page.getByRole('main')
  const heading = main.getByRole('heading', { level: 1 })
  await expect(heading).toContainText('Small business improvement')
  await expect(heading).toContainText('in South Yorkshire.')
  await expect(main).toContainText('find and fix the processes that waste their time and money')
  await expect(main).toContainText(/Sheffield/)
  await expect(main).toContainText(/Rotherham/)
  await expect(main).not.toContainText(/£349|£699|£1,199/)
  await expect(main.locator('#pricing a[href="/pricing"]')).toBeVisible()
  await expect(main.locator('#pricing')).toContainText('From £99')
  await expect(main.locator('#pricing')).toContainText('From £199')
  await expect(main.locator('#pricing')).toContainText('Optional monthly support from £29')
  const examples = page.locator('#industries #website-previews')
  await expect(page.locator('#industries')).toContainText('Any business. Any industry.')
  await expect(examples.getByRole('link', { name: 'Explore example website', exact: false })).toHaveCount(6)
  for (const design of ['barber', 'construction', 'restaurant', 'garage', 'salon', 'coffee']) {
    await expect(examples.locator(`a[href="/preview/${design}"]`)).toHaveCount(2)
    await expect(examples.locator(`a[href="/enquiry?design=${design}"]`)).toHaveCount(1)
  }

  const heroVisit = main.locator('section').first().getByRole('link', { name: /Request a Free Business Visit/i })
  await expect(heroVisit).toHaveAttribute('href', '/enquiry?type=visit')
  await heroVisit.click()
  await expect(page).toHaveURL(/\/enquiry\?type=visit$/)
  await expect(page.getByRole('form', { name: 'Send a business enquiry' })).toBeVisible()
  await expect(page.getByRole('radio', { name: 'A free business visit', exact: false })).toBeChecked()
  await page.goto('/#request-visit')
  const request = page.locator('#request-visit')
  await expect(request).toBeFocused()
  await expect(request.getByRole('heading', { level: 2 })).toContainText('Request a Free Business Visit')
  await expect(request.getByRole('link', { name: 'Request a Free Business Visit', exact: false })).toHaveAttribute('href', '/enquiry?type=visit')
  await request.getByRole('link', { name: 'Send an enquiry', exact: false }).click()
  await expect(page).toHaveURL(/\/enquiry$/)
  await expect(page.getByRole('form', { name: 'Send a business enquiry' })).toBeVisible()
  await page.goto('/#request-visit')
  await request.getByRole('link', { name: 'Book a call', exact: true }).click()
  await expect(page).toHaveURL(/\/book-a-call$/)
  await expect(page.getByRole('heading', { name: 'Book a free business improvement conversation', exact: true })).toBeVisible()
})

test('homepage section links work from other pages and clear the sticky header', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  for (const [label, id] of sections) {
    await page.goto('/about')
    await page.getByRole('navigation', { name: 'Main navigation', exact: true }).getByRole('link', { name: label, exact: true }).click()
    await expect(page).toHaveURL(new RegExp(`/#${id}$`))
    const section = page.locator(`#${id}`)
    await expect(section).toBeFocused()
    await expect.poll(async () => {
      const target = await section.boundingBox()
      const header = await page.locator('header').boundingBox()
      return Boolean(target && header && target.y >= header.y + header.height - 1 && target.y < 1000)
    }).toBe(true)
  }
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://coffeenet.uk/')
})

for (const width of [320, 390, 768, 1280, 1440]) {
  test(`homepage fits ${width}px and navigation stays usable`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    const menu = page.locator('button[aria-controls="mobile-navigation"]')
    if (width < 1280) {
      await expect(menu).toBeVisible()
      await menu.click()
      await expect(menu).toHaveAttribute('aria-expanded', 'true')
      const navigation = page.getByRole('navigation', { name: 'Mobile navigation', exact: true })
      await expect(navigation.getByRole('link', { name: 'Send an enquiry', exact: true })).toHaveAttribute('href', '/enquiry')
      await expect(navigation.getByRole('link', { name: 'Request a Free Business Visit', exact: false })).toHaveAttribute('href', '/enquiry?type=visit')
      await expect(navigation.getByRole('link', { name: 'Industries', exact: true })).toBeVisible()
      await expect(navigation.getByRole('link', { name: 'Pricing', exact: true })).toHaveAttribute('href', '/pricing')
      await page.keyboard.press('Escape')
      await expect(menu).toHaveAttribute('aria-expanded', 'false')
      await expect(menu).toBeFocused()
      await menu.click()
      await navigation.getByRole('link', { name: 'Industries', exact: true }).click()
      await expect(page).toHaveURL(/\/#industries$/)
      await expect(menu).toHaveAttribute('aria-expanded', 'false')
      await expect(page.locator('#industries')).toBeFocused()
    } else {
      await expect(menu).toBeHidden()
      const navigation = page.getByRole('navigation', { name: 'Main navigation', exact: true })
      for (const [label, id] of sections) await expect(navigation.getByRole('link', { name: label, exact: true })).toHaveAttribute('href', `/#${id}`)
      await expect(navigation.getByRole('link', { name: 'Pricing', exact: true })).toHaveAttribute('href', '/pricing')
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
}
