import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('phone-only review is delivered to the private inbox and can be marked contacted', async ({ page }) => {
  await page.goto('/free-review')
  await page.getByLabel('Website address', { exact: false }).fill('example.test')
  await page.getByRole('button', { name: 'Next', exact: false }).click()
  await page.getByLabel('Business name', { exact: false }).fill('Review Browser Test')
  await page.getByRole('button', { name: 'Next', exact: false }).click()
  await page.getByLabel('Town or area', { exact: false }).fill('Sheffield')
  await page.getByRole('button', { name: 'Next', exact: false }).click()
  await page.getByRole('radio', { name: 'Call me' }).check()
  await page.getByLabel('Phone number', { exact: true }).fill('07861 677035')
  await page.getByRole('button', { name: 'Submit my free review request' }).click()
  await expect(page.getByRole('heading', { name: 'Your request is in.' })).toBeVisible()
  await page.goto('/quote-inbox')
  const key = process.env.TEST_ADMIN_KEY || (await readFile('../.local/e2e-admin-key.txt', 'utf8')).trim()
  await page.getByLabel('Password').fill(key)
  await page.getByRole('button', { name: 'Open inbox' }).click()
  const review = page.getByRole('article').filter({ hasText: 'Review Browser Test' })
  await expect(review).toContainText('https://example.test/')
  await expect(review.getByRole('link', { name: '07861 677035' })).toHaveAttribute('href', 'tel:07861677035')
  await review.getByLabel('Request status').selectOption('contacted')
  await page.getByRole('button', { name: 'Refresh', exact: true }).click()
  await expect(review.getByLabel('Request status')).toHaveValue('contacted')
  await review.getByText('View business details & chosen design').click()
  await expect(review.getByRole('button', { name: 'Download business brochure' })).toBeHidden()
})

