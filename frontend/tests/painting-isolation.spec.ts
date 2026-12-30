import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('painting quote entry points and customer requests stay separate from the CoffeeNet inbox', async ({ page }) => {
  for (const route of ['/enquiry?design=painting', '/contact?design=painting-v1']) {
    await page.goto(route)
    await expect(page).toHaveURL(/\/painting\/quote$/)
    await expect(page.getByRole('heading', { name: 'What would you like help with?', exact: true })).toBeVisible()
  }
  await page.goto('/work')
  const painting=page.locator('article').filter({ hasText: 'MT decoration' })
  await expect(painting.getByRole('link', { name: 'Request a painting quote', exact: true })).toHaveAttribute('href','/painting/quote')
  const created=await page.request.post('/api/painting/enquiries',{ data:{name:'MT isolation check',email:'mt-isolation@example.test',description:'Painting request that belongs only to MT decoration.'} })
  expect(created.ok()).toBeTruthy()
  const quote=await created.json()
  await page.goto('/painting/admin')
  await page.getByLabel('Username',{exact:true}).fill('hit')
  await page.getByLabel('Password',{exact:true}).fill((await readFile('../.local/e2e-admin-key.txt','utf8')).trim())
  await page.getByRole('button',{name:'Sign in to your workspace'}).click()
  await expect(page.getByRole('heading',{name:'Your calendar',exact:true})).toBeVisible()
  await page.goto('/painting/admin/enquiries')
  await expect(page.locator('#admin-record-list')).toContainText('MT isolation check')
  const inbox=await (await page.request.get('/api/admin/quotes')).json()
  expect(JSON.stringify(inbox)).not.toContain(quote.id)
  expect(JSON.stringify(inbox)).not.toContain('mt-isolation@example.test')
  const mainEmail=await (await page.request.get('/api/admin/booking-notifications')).json()
  expect(mainEmail.pending).toBe(0)
  expect(mainEmail.sent).toBe(0)
  await page.goto('/inbox')
  await expect(page.locator('main')).not.toContainText('MT isolation check')
})
