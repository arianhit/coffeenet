import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('legacy website examples remain available in the work collection', async ({ page }) => {
  await page.goto('/work')
  const previews = page.locator('#website-previews')
  await expect(previews.getByRole('link', { name: 'Explore example website', exact: false })).toHaveCount(6)
  for (const design of ['construction', 'restaurant', 'barber', 'garage', 'salon', 'coffee']) {
    await expect(previews.locator(`a[href="/preview/${design}"]`).first()).toBeVisible()
    await expect(previews.locator(`a[href="/enquiry?design=${design}"]`)).toBeVisible()
  }
})

test('garage and barber flows work on mobile and enquiries retain the design', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  for (const design of ['barber', 'garage']) {
    await page.goto('/website-studio')
    await page.getByLabel('What type of business do you have?').selectOption(design)
    await page.getByRole('button', { name: 'Explore my website preview' }).click()
    await expect(page).toHaveURL(new RegExp(`/preview/${design}$`))
    await page.locator('img').evaluateAll(async imgs => { await Promise.all(imgs.map(img => { (img as HTMLImageElement).loading = 'eager'; return (img as HTMLImageElement).decode() })) })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.screenshot({ path: `../test-results/${design}-mobile.png`, fullPage: true })
    await page.getByRole('link', { name: 'Get a free quote' }).click()
    await page.getByLabel('Business name', { exact: true }).fill(`${design} showcase test`)
    await page.getByRole('button', { name: 'Next', exact: false }).click()
    await page.getByLabel('Your name', { exact: true }).fill(`Alex ${design}`)
    await page.getByRole('button', { name: 'Next', exact: false }).click()
    await page.getByLabel('Email address', { exact: true }).fill(`${design}@example.test`)
    await page.getByRole('button', { name: 'Next', exact: false }).click()
    await page.getByLabel('Telephone number', { exact: false }).fill('07700 900123')
    await page.getByRole('button', { name: 'Next', exact: false }).click()
    await expect(page.getByLabel('Website design preference', { exact: true })).toHaveValue(design)
    await expect(page.getByRole('link', { name: 'Your chosen inspiration', exact: false })).toHaveAttribute('href', `/preview/${design}`)
    await page.getByRole('button', { name: 'Next', exact: false }).click()
    for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Next', exact: false }).click()
    await page.getByLabel('What would you like?', { exact: false }).fill(`A website inspired by the ${design} preview.`)
    const saved = page.waitForResponse(response => response.url().endsWith('/api/quotes') && response.request().method() === 'POST')
    await page.getByRole('button', { name: 'Send enquiry & see my estimate', exact: false }).click()
    const response = await saved
    expect(response.ok()).toBe(true)
    expect(response.request().postDataJSON().designId).toBe(`${design}-v1`)
    await expect(page.getByRole('heading', { name: 'Your enquiry is in.' })).toBeVisible()
  }
  await page.goto('/preview/garage/book?service=2')
  await expect(page.getByLabel('What does your car need?')).toHaveValue('2')
  await page.getByLabel('Vehicle make & model').fill('Ford Fiesta')
  await page.getByLabel('When would suit you?').selectOption('A weekday morning')
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Try the service request' }).click()
  await expect(page.getByRole('status')).toContainText('No request was sent')
  await page.goto('/preview/barber/book?service=1')
  await expect(page.getByLabel('1. What are we doing?')).toHaveValue('1')
  await page.getByLabel('11:00', { exact: true }).check()
  await page.getByLabel('What should we call you?').fill('Alex')
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Try this booking' }).click()
  await expect(page.getByRole('status')).toContainText('No appointment has been reserved')
  await page.goto('/quote-inbox')
  await page.getByLabel('Password').fill((await readFile('../.local/e2e-admin-key.txt', 'utf8')).trim())
  await page.getByRole('button', { name: 'Open inbox' }).click()
  for (const design of ['barber','garage']) {
    const card = page.getByRole('article').filter({ hasText: `${design}@example.test` })
    await expect(card).toContainText(`Contact name: Alex ${design}`)
    await expect(card).toContainText('Telephone: 07700 900123')
    await card.getByText('View business details & chosen design').click()
    await expect(card.getByRole('link', { name: 'Open their chosen website' })).toHaveAttribute('href', `/preview/${design}`)
    await expect(card.getByRole('button', { name: 'Download business brochure' })).toBeHidden()
  }
})

test('work collection and desktop previews render without overflow', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  for (const route of ['/', '/work', '/preview/garage', '/preview/barber']) {
    await page.goto(route)
    await page.locator('img').evaluateAll(async imgs => { await Promise.all(imgs.map(img => { (img as HTMLImageElement).loading = 'eager'; return (img as HTMLImageElement).decode() })) })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    if (route === '/work') await expect(page.getByRole('link', { name: 'Explore example website', exact: false })).toHaveCount(6)
    await page.screenshot({ path: `../test-results/${route.replaceAll('/','-') || 'home'}-desktop.png`, fullPage: true })
  }
})




