import { test, expect } from '@playwright/test'
import { businessDetails } from './helpers/enquiry'

test('business intake validates, preserves answers and retries with the same request ID', async ({ page }) => {
  const payloads: any[] = []
  await page.route('**/api/quotes', async route => {
    payloads.push(route.request().postDataJSON())
    await route.fulfill({ status: payloads.length === 1 ? 503 : 200, json: payloads.length === 1 ? { detail: 'Try again.' } : { ok: true } })
  })
  await page.goto('/enquiry')
  await page.getByRole('button', { name: 'Next', exact: false }).click()
  await expect(page.getByRole('alert')).toContainText('Choose what you would like help with')
  await page.getByRole('radio', { name: 'Simpler processes and less admin', exact: false }).check()
  await page.getByRole('button', { name: 'Next', exact: false }).click()
  await page.getByRole('button', { name: 'Next', exact: false }).click()
  await expect(page.getByLabel('Business name', { exact: true })).toBeFocused()
  await businessDetails(page)
  await page.getByRole('button', { name: '+ Enquiries and follow-ups get missed.', exact: true }).click()
  await page.getByRole('button', { name: 'Back', exact: false }).click()
  await expect(page.getByLabel('Telephone number', { exact: false })).toHaveValue('')
  await page.getByLabel('Telephone number', { exact: false }).fill('123')
  await page.getByRole('button', { name: 'Next', exact: false }).click()
  await expect(page.getByRole('alert')).toContainText('valid telephone number')
  await page.getByLabel('Telephone number', { exact: false }).fill('07700 900123')
  await page.getByRole('button', { name: 'Next', exact: false }).click()
  await expect(page.getByLabel('Your challenges or questions', { exact: false })).toHaveValue('Enquiries and follow-ups get missed.')
  await page.getByRole('button', { name: 'Send my enquiry', exact: false }).click()
  await expect(page.getByRole('alert')).toContainText('Your details are still here')
  await page.getByRole('button', { name: 'Send my enquiry', exact: false }).click()
  await expect(page.getByRole('heading', { name: 'Your enquiry is in.' })).toBeVisible()
  expect(payloads).toHaveLength(2)
  expect(payloads[1].requestId).toBe(payloads[0].requestId)
  expect(payloads[1].business.contact).toContain('07700 900123')
  expect(payloads[1].business.industry).toBe('Accountancy')
  expect(payloads[1].requirements).toBeUndefined()
})

test('the website option opens the retained website journey', async ({ page }) => {
  await page.goto('/enquiry')
  await page.getByRole('radio', { name: 'A website project', exact: false }).check()
  await page.getByRole('button', { name: 'Next', exact: false }).click()
  await expect(page).toHaveURL(/\/enquiry\?type=website$/)
  await expect(page.getByRole('form', { name: 'Send a website enquiry' })).toBeVisible()
  await page.getByRole('link', { name: 'Looking for a workplace visit', exact: false }).click()
  await expect(page.getByRole('form', { name: 'Send a business enquiry' })).toBeVisible()
})

for (const width of [320, 390, 1440]) {
  test('business enquiry steps and success fit ' + width + 'px', async ({ page }) => {
    await page.route('**/api/quotes', route => route.fulfill({ json: { ok: true } }))
    await page.setViewportSize({ width, height: 1000 })
    await page.goto('/enquiry?type=visit')
    await page.getByRole('button', { name: 'Next', exact: false }).click()
    await businessDetails(page)
    await page.screenshot({ path: '../test-results/business-enquiry-' + width + '.png', fullPage: true })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.getByRole('button', { name: 'Send my enquiry', exact: false }).click()
    await expect(page.getByRole('heading', { name: 'Your enquiry is in.' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
}
