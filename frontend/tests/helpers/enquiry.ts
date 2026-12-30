import type { Page } from '@playwright/test'

export async function websiteContacts(page: Page, name = 'Example Website Business', email = 'website@example.test') {
  await page.getByLabel('Business name', { exact: true }).fill(name)
  await page.getByRole('button', { name: 'Next', exact: false }).click()
  await page.getByLabel('Your name', { exact: true }).fill('Alex Website')
  await page.getByRole('button', { name: 'Next', exact: false }).click()
  await page.getByLabel('Email address', { exact: true }).fill(email)
  await page.getByRole('button', { name: 'Next', exact: false }).click()
  await page.getByRole('button', { name: 'Next', exact: false }).click()
}

export async function businessDetails(page: Page, name = 'Example Accountants', email = 'business@example.test') {
  for (const [label, value] of [['Business name', name], ['Industry or type of business', 'Accountancy'], ['Town or postcode', 'Rotherham S61'], ['Your name', 'Alex Business'], ['Email address', email]]) {
    await page.getByLabel(label, { exact: true }).fill(value)
    await page.getByRole('button', { name: 'Next', exact: false }).click()
  }
  await page.getByRole('button', { name: 'Next', exact: false }).click()
}
