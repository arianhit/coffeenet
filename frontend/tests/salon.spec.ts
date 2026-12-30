import { websiteContacts } from './helpers/enquiry'
import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('salon discovery, filtered treatments and private demo booking work on mobile', async ({ page }) => {
  await page.setViewportSize({ width:390, height:844 })
  await page.goto('/website-studio')
  await page.getByLabel('What type of business do you have?').selectOption('salon')
  await page.getByRole('button', {name:'Explore my website preview'}).click()
  await expect(page).toHaveURL(/\/preview\/salon$/)
  await expect(page.getByRole('heading', {level:1})).toContainText('All for you.')
  await page.locator('img').evaluateAll(async imgs => { await Promise.all(imgs.map(img => { (img as HTMLImageElement).loading='eager'; return (img as HTMLImageElement).decode() })) })
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({path:'../test-results/salon-mobile.png',fullPage:true})
  await page.getByRole('navigation', {name:'Salon navigation'}).getByRole('link',{name:'Treatments'}).click()
  await page.getByRole('button',{name:'Nails',exact:true}).click()
  await expect(page.locator('.salon-treatments>a')).toHaveCount(2)
  await page.getByRole('button',{name:'Skin',exact:true}).click()
  await expect(page.locator('.salon-treatments>a')).toHaveCount(1)
  await page.locator('.salon-treatments>a').click()
  await expect(page.getByLabel('Choose your treatment')).toHaveValue('2')
  const posts: string[]=[]
  page.on('request',req=>{if(req.method()==='POST') posts.push(req.url())})
  await page.getByLabel('Choose a day').selectOption({index:1})
  await page.getByRole('radio',{name:'11:30'}).check()
  await page.getByLabel('Choose your treatment').selectOption('0')
  await expect(page.getByRole('radio',{name:'11:30'})).not.toBeChecked()
  await page.getByRole('radio',{name:'13:00'}).check()
  await page.getByLabel('First name').fill('Alex')
  await page.getByRole('checkbox').check()
  await page.getByRole('button',{name:'Try my booking'}).click()
  await expect(page.getByRole('status')).toContainText('No appointment was made')
  expect(posts).toEqual([])
  await page.getByRole('link',{name:'I’d love this for my salon'}).click()
  await websiteContacts(page, 'Salon showcase test', 'salon@example.test')
 await expect(page.getByLabel('Website design preference', { exact: true })).toHaveValue('salon')
 for (let i = 0; i < 5; i++) await page.getByRole('button', { name: 'Next', exact: false }).click()
 await page.getByRole('button', { name: 'Send enquiry & see my estimate', exact: false }).click()
 await expect(page.getByRole('heading',{name:'Your enquiry is in.'})).toBeVisible()
  await page.goto('/quote-inbox')
  await page.getByLabel('Password').fill((await readFile('../.local/e2e-admin-key.txt','utf8')).trim())
  await page.getByRole('button',{name:'Open inbox'}).click()
  const card=page.getByRole('article').filter({hasText:'salon@example.test'})
  await card.getByText('View business details & chosen design').click()
  await expect(card.getByRole('link',{name:'Open their chosen website'})).toHaveAttribute('href','/preview/salon')
  await expect(card.getByRole('button',{name:'Download business brochure'})).toBeHidden()
})

test('salon desktop imagery and navigation', async ({ page }) => {
  await page.setViewportSize({width:1440,height:1000})
  await page.goto('/preview/salon')
  await page.locator('img').evaluateAll(async imgs=>{await Promise.all(imgs.map(img=>{(img as HTMLImageElement).loading='eager';return (img as HTMLImageElement).decode()}))})
  await page.screenshot({path:'../test-results/salon-desktop.png',fullPage:true})
  await page.getByRole('navigation',{name:'Salon navigation'}).getByRole('link',{name:'The salon'}).click()
  await expect(page.getByRole('heading',{level:1})).toContainText('A space for you.')
  await page.goto('/preview/salon/book?treatment=99')
  await expect(page.getByLabel('Choose your treatment')).toHaveValue('0')
})




