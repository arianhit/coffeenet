import { test, expect } from '@playwright/test'
import { getEstimate, type Requirements } from '../src/features/enquiry/estimate'
import { websiteContacts } from './helpers/enquiry'

test('ranges reflect package scope and support is quoted separately', () => {
  const base: Requirements = { existing: 'new', pages: 'small', features: [], support: 'no' }
  expect(getEstimate(base)).toMatchObject({ name: 'Start', low: 349, high: 599 })
  expect(getEstimate({ ...base, features: ['booking'] })).toMatchObject({ name: 'Grow', low: 699, high: 1199 })
  expect(getEstimate({ ...base, pages: 'medium' })).toMatchObject({ name: 'Grow', low: 699, high: 1199 })
  expect(getEstimate({ ...base, pages: 'large', features: ['payments', 'automation'] })).toMatchObject({ name: 'Pro', low: 2499, high: 3299 })
  expect(getEstimate({ ...base, support: 'yes', existing: 'refresh' })).toEqual(getEstimate(base))
})

test('website requirements can be edited before sending and the estimate follows the saved requirements', async ({ page }) => {
  let payload: any
  await page.route('**/api/quotes', async route => { payload = route.request().postDataJSON(); await route.fulfill({ json: { ok: true } }) })
  await page.goto('/enquiry?type=website')
  await websiteContacts(page)
  await page.getByRole('button', { name: 'Next', exact: false }).click()
  await page.getByRole('button', { name: 'Next', exact: false }).click()
  await page.getByRole('radio', { name: '6–10 pages', exact: false }).check()
  await page.getByRole('button', { name: 'Next', exact: false }).click()
  await page.getByRole('checkbox', { name: 'Online payments or a shop', exact: false }).check()
  await page.getByRole('button', { name: 'Next', exact: false }).click()
  await page.getByRole('radio', { name: 'I’d like ongoing support', exact: false }).check()
  await page.getByRole('button', { name: 'Next', exact: false }).click()
  await expect(page.locator('.enquiry-estimate')).toHaveCount(0)
  expect(payload).toBeUndefined()
  await page.getByRole('button', { name: 'Back', exact: false }).click()
  await page.getByRole('button', { name: 'Back', exact: false }).click()
  await page.getByRole('checkbox', { name: 'Online payments or a shop', exact: false }).uncheck()
  await page.getByRole('checkbox', { name: 'Bookings or quote requests', exact: false }).check()
  await page.getByRole('button', { name: 'Next', exact: false }).click()
  await page.getByRole('button', { name: 'Next', exact: false }).click()
  await page.getByRole('button', { name: 'Send enquiry & see my estimate', exact: false }).click()
  await expect(page.getByRole('heading', { name: 'Your enquiry is in.' })).toBeVisible()
  await expect(page.locator('.enquiry-estimate')).toContainText('£699–£1,199')
  expect(payload.requirements.pages).toBe('medium')
  expect(payload.requirements.features).toEqual(['booking'])
  expect(payload.requirements.support).toBe('yes')
})
