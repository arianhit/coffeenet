import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomBytes, randomUUID } from 'node:crypto'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const project = path.join(root, 'backend/CoffeeNet.Api')
await mkdir(path.join(root, '.local'), { recursive: true })
const data = await mkdtemp(path.join(root, '.local/api-test-'))
const key = randomBytes(32).toString('hex')
const base = 'http://localhost:5091'
let server
let logs = ''
let cookies = new Map()
let csrfToken = ''
function cookieHeader() { return [...cookies.entries()].map(([name, value]) => `${name}=${value}`).join('; ') }
function acceptCookies(response) { for (const cookie of response.headers.getSetCookie()) { const [name, ...value] = cookie.split(';')[0].split('='); cookies.set(name, value.join('=')) } }
async function authenticate(password = key) {
  cookies = new Map()
  let response = await fetch(base + '/api/auth/session')
  acceptCookies(response); csrfToken = (await response.json()).csrfToken
  response = await fetch(base + '/api/auth/login', { method: 'POST', headers: { Cookie: cookieHeader(), 'X-CSRF-TOKEN': csrfToken, 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'owner', password }) })
  assert.equal(response.status, 200); acceptCookies(response)
  response = await fetch(base + '/api/auth/session', { headers: { Cookie: cookieHeader() } })
  acceptCookies(response); csrfToken = (await response.json()).csrfToken
}

async function start() {
  server = spawn('dotnet', [process.env.TEST_API_DLL ?? 'bin/Debug/net10.0/CoffeeNet.Api.dll'], {
    cwd: project, stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, ASPNETCORE_ENVIRONMENT: 'Testing', ASPNETCORE_URLS: base, Admin__Password: key, DataDirectory: data },
  })
  server.stdout.on('data', chunk => { logs += chunk })
  server.stderr.on('data', chunk => { logs += chunk })
  for (let i = 0; i < 80; i++) {
    try { if ((await fetch(base + '/api/health')).ok) return } catch { /* Wait for Kestrel. */ }
    if (server.exitCode !== null) throw new Error(logs)
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  throw new Error('API did not start: ' + logs)
}
async function stop() {
  if (!server || server.exitCode !== null) return
  const exited = once(server, 'exit')
  server.kill()
  await exited
}
function post(route, body) { return fetch(base + route, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) }
function inbox() { return fetch(base + '/api/admin/quotes', { headers: { Cookie: cookieHeader() } }) }
const business = { name: 'The Corner Café', industry: 'Café & bakery', offer: 'Freshly baked cakes and speciality coffee in a cosy neighbourhood café.', location: 'Rotherham', services: 'Coffee & tea\nFreshly baked cakes\nCelebration cake orders', contact: 'hello@example.test\n01709 123456', style: 'elegant', colour: 'forest' }
const request = { requestId: randomUUID(), email: 'owner@example.test', message: 'Please quote for a website launch.', business }

try {
  await start()
  assert.equal((await fetch(base + '/api/admin/quotes')).status, 401)
  assert.equal((await fetch(base + '/api/admin/quotes', { headers: { Authorization: 'Bearer incorrect' } })).status, 401)
  await authenticate()
  assert.equal((await post('/api/quotes', {})).status, 400)
  assert.equal((await post('/api/quotes', { ...request, email: 'invalid', business: { ...business, name: ' ' } })).status, 400)
  assert.equal((await post('/api/brochures', { ...business, colour: 'not-a-palette' })).status, 400)
  assert.equal((await post('/api/brochures', { ...business, services: Array(7).fill('Service').join('\n') })).status, 400)
  assert.equal((await post('/api/quotes', { ...request, message: 'x'.repeat(40000) })).status, 413)
  let response = await post('/api/quotes', request)
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { ok: true, id: request.requestId })
  // Concurrent network retries must produce exactly one stored quote.
  const retries = await Promise.all(Array.from({ length: 3 }, () => post('/api/quotes', request)))
  assert(retries.every(response => response.status === 200))
  assert.equal((await post('/api/quotes', { ...request, message: 'Different payload' })).status, 409)
  let rows = await (await inbox()).json()
  assert.equal(rows.length, 1)
  assert.deepEqual(rows[0].business, business)
  assert.equal(rows[0].email, request.email)
  assert.equal((await fetch(base + `/api/admin/quotes/${request.requestId}`, { method: 'PATCH', headers: { Cookie: cookieHeader(), 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'contacted' }) })).status, 400)
  assert.equal((await fetch(base + `/api/admin/quotes/${request.requestId}`, { method: 'PATCH', headers: { Cookie: cookieHeader(), 'X-CSRF-TOKEN': csrfToken, 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'contacted' }) })).status, 200)
  assert.equal((await (await inbox()).json())[0].status, 'contacted')
  response = await post('/api/brochures', business)
  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type'), /application\/pdf/)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  const pdf = Buffer.from(await response.arrayBuffer())
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-')
  await mkdir(path.join(root, 'test-results'), { recursive: true })
  await writeFile(path.join(root, 'test-results/brochure.pdf'), pdf)
  const longBusiness = { ...business, name: 'A'.repeat(80), industry: 'I'.repeat(60), offer: 'Long description with café and naïve words. '.repeat(10).slice(0, 450), location: 'L'.repeat(80), services: Array(6).fill('A service with a meaningful description for potential clients').join('\n').slice(0, 360), contact: 'C'.repeat(200), style: 'bold', colour: 'ocean' }
  response = await post('/api/brochures', longBusiness)
  assert.equal(response.status, 200)
  await writeFile(path.join(root, 'test-results/brochure-long.pdf'), Buffer.from(await response.arrayBuffer()))
  await stop()
  await start()
  assert.equal((await inbox()).status, 401, 'Restart must invalidate old sessions')
  await authenticate()
  rows = await (await inbox()).json()
  assert.equal(rows.length, 1, 'Quotes must survive a restart')
  assert.equal(rows[0].status, 'contacted')
  const requirements = { existing: 'new', pages: 'medium', features: ['booking'], support: 'yes' }
  assert.deepEqual(await (await post('/api/estimates', requirements)).json(), { name: 'Grow', low: 699, high: 1199 })
  assert.equal((await post('/api/estimates', { ...requirements, features: ['invented'] })).status, 400)
  const pricedQuote = { ...request, requestId: randomUUID(), message: 'Please build my site.', requirements }
  assert.equal((await post('/api/quotes', pricedQuote)).status, 200)
  rows = await (await inbox()).json()
  assert.match(rows.find(row => row.id === pricedQuote.requestId).message, /Estimated build: £699–£1,199 \(Grow\)/)
  assert.equal((await post('/api/quotes', { ...pricedQuote, requestId: randomUUID(), requirements: { ...requirements, features: null } })).status, 400)
  const review = { requestId: randomUUID(), email: '', phone: '07861 677035', website: 'https://example.test', businessName: 'Review Test', address: 'Sheffield' }
  assert.equal((await post('/api/reviews', { ...review, phone: '' })).status, 400)
  assert.equal((await post('/api/reviews', { ...review, website: 'javascript:alert(1)' })).status, 400)
  assert.equal((await post('/api/reviews', review)).status, 200)
  assert.equal((await post('/api/reviews', review)).status, 200)
  assert.equal((await post('/api/reviews', { ...review, address: 'Changed details' })).status, 409)
  await stop()
  await start()
  await authenticate()
  rows = await (await inbox()).json()
  assert.equal(rows.length, 3)
  assert.equal(rows.find(row => row.id === review.requestId).template, 'free-review')
  assert.equal(rows.find(row => row.id === review.requestId).business.contact, review.phone)
  assert.equal((await fetch(base + '/website-studio')).status, 200)
  assert.equal((await fetch(base + '/api/unknown')).status, 404)
  let limited = false
  for (let i = 0; i < 21; i++) { if ((await post('/api/quotes', {})).status === 429) limited = true }
  assert(limited, 'Public endpoints must rate-limit requests')
  assert((await readFile(path.join(data, 'coffeenet.db'))).length > 0)
  const oldCookie = cookieHeader()
  const logout = await fetch(base + '/api/auth/logout', { method: 'POST', headers: { Cookie: oldCookie, 'X-CSRF-TOKEN': csrfToken } })
  assert.equal(logout.status, 200)
  assert.equal((await fetch(base + '/api/admin/quotes', { headers: { Cookie: oldCookie } })).status, 401, 'Signed-out sessions must not be reusable')
  acceptCookies(logout)
  const anonymousSession = await fetch(base + '/api/auth/session', { headers: { Cookie: cookieHeader() } })
  acceptCookies(anonymousSession); csrfToken = (await anonymousSession.json()).csrfToken
  let loginLimited = false
  for (let attempt = 0; attempt < 6; attempt++) {
    const response = await fetch(base + '/api/auth/login', { method: 'POST', headers: { Cookie: cookieHeader(), 'X-CSRF-TOKEN': csrfToken, 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'owner', password: 'wrong-password' }) })
    assert([401, 429].includes(response.status))
    if (response.status === 429) loginLimited = true
  }
  assert(loginLimited, 'Login attempts must be rate limited')
  await stop(); await start(); await authenticate()
  const newPassword = randomBytes(24).toString('hex')
  const change = body => fetch(base + '/api/auth/password', { method: 'POST', headers: { Cookie: cookieHeader(), 'X-CSRF-TOKEN': csrfToken, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  assert.equal((await change({ currentPassword: 'incorrect', newPassword, confirmPassword: newPassword })).status, 400)
  assert.equal((await change({ currentPassword: key, newPassword, confirmPassword: 'different' })).status, 400)
  assert.equal((await change({ currentPassword: key, newPassword, confirmPassword: newPassword })).status, 200)
  assert.equal((await inbox()).status, 401, 'Password change revokes existing sessions')
  const storedAccount = await readFile(path.join(data, 'admin-account.json'), 'utf8')
  assert(!storedAccount.includes(newPassword), 'Only the new password hash may be persisted')
  await stop(); await start(); await authenticate(newPassword)
  assert.equal((await inbox()).status, 200, 'The changed password must work after restart despite the old bootstrap configuration')
  console.log('PASS: validation, body limits, authentication, quote and review persistence, server-side estimates, concurrent retries, conflict protection, status updates, PDF generation, restart durability, SPA routing and rate limiting.')
} catch (error) { console.error(logs); throw error } finally { await stop() }
