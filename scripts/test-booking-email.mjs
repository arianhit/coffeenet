import assert from 'node:assert/strict'
import net from 'node:net'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, mkdtemp } from 'node:fs/promises'
import { randomBytes, randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
await mkdir(path.join(root, '.local'), { recursive: true })
const data = await mkdtemp(path.join(root, '.local/booking-email-test-'))
const dll = process.env.TEST_API_DLL || path.join(root, '.local/owner-alerts-release-20261020/api/CoffeeNet.Api.dll')
const base = 'http://127.0.0.1:5099', password = randomBytes(32).toString('hex')
let api, logs = '', csrf, cookie = '', acceptDelivery = false, attempts = [], delivered = []
const sockets = new Set()
// This server binds only to loopback and never relays mail to the Internet.
const smtp = net.createServer(socket => {
  sockets.add(socket); socket.on('close', () => sockets.delete(socket)); socket.on('error', () => {})
  socket.setEncoding('utf8'); socket.write('220 local-test ESMTP\r\n')
  let buffer = '', receiving = false, message = [], recipients = []
  socket.on('data', chunk => {
    buffer += chunk
    while (buffer.includes('\r\n')) {
      const end = buffer.indexOf('\r\n'), line = buffer.slice(0, end); buffer = buffer.slice(end + 2)
      if (receiving) {
        if (line === '.') {
          receiving = false
          const mail = { source: message.join('\r\n'), recipients: [...recipients] }
          attempts.push(mail)
          if (acceptDelivery) { delivered.push(mail); socket.write('250 accepted\r\n') }
          else socket.write('451 temporary test failure\r\n')
        } else message.push(line.replace(/^\.\./, '.'))
      } else if (/^EHLO|^HELO/.test(line)) socket.write('250-local-test\r\n250 8BITMIME\r\n')
      else if (/^MAIL FROM:/.test(line)) { recipients = []; socket.write('250 sender ok\r\n') }
      else if (/^RCPT TO:/.test(line)) { recipients.push(line); socket.write('250 recipient ok\r\n') }
      else if (line === 'DATA') { receiving = true; message = []; socket.write('354 send message\r\n') }
      else if (line === 'QUIT') socket.end('221 goodbye\r\n')
      else if (line === 'RSET' || line === 'NOOP') socket.write('250 ok\r\n')
      else socket.write('500 unsupported\r\n')
    }
  })
})
await new Promise(resolve => smtp.listen(0, '127.0.0.1', resolve))
const smtpPort = smtp.address().port

async function start(enabled) {
  api = spawn('dotnet', [dll], { cwd: path.dirname(dll), env: { ...process.env,
    ASPNETCORE_ENVIRONMENT: 'Testing', ASPNETCORE_URLS: base, DataDirectory: data,
    Admin__Username: 'test', Admin__Password: password, Admin__LoginAttemptLimit: '100',
    BookingEmail__Enabled: String(enabled), BookingEmail__Host: '127.0.0.1', BookingEmail__Port: String(smtpPort),
    BookingEmail__Security: 'None', BookingEmail__FromAddress: 'notifications@example.test',
    BookingEmail__CopyTo: 'direct-owner@example.test',
  }, stdio: ['ignore', 'pipe', 'pipe'] })
  api.stdout.on('data', chunk => { logs += chunk }); api.stderr.on('data', chunk => { logs += chunk })
  for (let i = 0; i < 100; i++) {
    if (api.exitCode !== null) throw Error(logs)
    try { if ((await fetch(base + '/api/health')).ok) return } catch { /* starting */ }
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  throw Error('Isolated booking email test API did not start: ' + logs.replaceAll(password, '[test password]'))
}
async function stop() { if (api && api.exitCode === null) { const exit = once(api, 'exit'); api.kill(); await exit } }
const remember = response => { for (const value of response.headers.getSetCookie()) { const pair = value.split(';')[0]; const name = pair.split('=')[0]; const parts = cookie.split('; ').filter(x => x && !x.startsWith(name + '=')); cookie = [...parts, pair].join('; ') } }
async function request(route, method = 'GET', body, authenticated = false) {
  return fetch(base + route, { method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}),
    ...(authenticated ? { Cookie: cookie, 'X-CSRF-TOKEN': csrf } : {}) }, body: body ? JSON.stringify(body) : undefined })
}
async function login() {
  cookie = ''; let response = await request('/api/auth/session'); remember(response); csrf = (await response.json()).csrfToken
  response = await request('/api/auth/login', 'POST', { username: 'test', password }, true); assert.equal(response.status, 200); remember(response)
  response = await request('/api/auth/session', 'GET', undefined, true); remember(response); csrf = (await response.json()).csrfToken
}
async function status() { return (await request('/api/admin/booking-notifications', 'GET', undefined, true)).json() }
async function waitFor(predicate, label) {
  for (let i = 0; i < 50; i++) { if (await predicate()) return; await new Promise(resolve => setTimeout(resolve, 200)) }
  throw Error('Timed out: ' + label)
}
try {
  await start(false)
  assert.equal((await request('/api/admin/booking-notifications')).status, 401)
  await login(); assert.deepEqual(await status(), { configured: false, recipient: 'info@coffeenet.uk', pending: 0, sent: 0, retrying: 0 })
  const date = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10)
  assert.equal((await request('/api/admin/call-slots', 'POST', { date, time: '13:00', minutes: 30 }, true)).status, 200)
  const slot = (await (await request('/api/call-slots')).json()).slots[0].slot
  const first = { requestId: randomUUID(), name: 'آرین دهقانی', email: 'caller@example.test', phone: '07700 900123', slot, notes: 'بررسی فرایند کسب‌وکار\n<script>not HTML</script>' }
  assert.equal((await request('/api/call-bookings', 'POST', { ...first, email: 'caller@example.test\r\nBcc:bad@example.test' })).status, 400)
  const second = { ...first, requestId: randomUUID() }
  const race = await Promise.all([request('/api/call-bookings', 'POST', first), request('/api/call-bookings', 'POST', second)])
  assert.deepEqual(race.map(r => r.status).sort(), [200, 409])
  const booking = race[0].status === 200 ? first : second
  assert.equal((await request('/api/call-bookings', 'POST', booking)).status, 200)
  assert.equal((await request('/api/call-bookings', 'POST', { ...booking, notes: 'changed' })).status, 409)
  assert.deepEqual(await status(), { configured: false, recipient: 'info@coffeenet.uk', pending: 1, sent: 0, retrying: 0 })
  assert.equal(attempts.length, 0)
  await stop(); await start(true); await login()
  await waitFor(async () => (await status()).retrying === 1, 'failed SMTP attempt is saved for retry')
  assert.equal(delivered.length, 0)
  assert.equal((await request('/api/call-slots').then(r => r.json())).slots.length, 0, 'email failure must not release the booking')
  await stop(); acceptDelivery = true; await start(true); await login()
  await waitFor(async () => (await status()).sent === 1, 'persistent alert delivered after restart')
  assert.equal(delivered.length, 1)
  const mail = delivered[0], split = mail.source.indexOf('\r\n\r\n')
  const headers = mail.source.slice(0, split).replace(/\r\n[ \t]+/g, ' ')
  const body = Buffer.from(mail.source.slice(split + 4).replace(/\s+/g, ''), 'base64').toString('utf8')
  assert.deepEqual(mail.recipients, ['RCPT TO:<info@coffeenet.uk>', 'RCPT TO:<direct-owner@example.test>'])
  assert.match(headers, /From: Coffeenet alerts <notifications@example.test>/)
  assert.match(headers, /Cc: direct-owner@example.test/)
  assert.match(headers, /Reply-To: caller@example.test/)
  assert.match(headers, new RegExp(`Message-Id: <call-booking-${booking.requestId}@coffeenet.uk>`, 'i'))
  assert.match(headers, /Content-Type: text\/plain/)
  for (const text of ['آرین دهقانی', booking.notes, booking.email, booking.phone, booking.requestId, '13:00 (UK time)', '30 minutes', 'https://coffeenet.uk/inbox']) assert(body.includes(text), text)
  assert(!headers.includes('Bcc:'))
  await stop(); await start(true); await login()
  assert.equal((await request('/api/call-bookings', 'POST', booking)).status, 200)
  await new Promise(resolve => setTimeout(resolve, 1000))
  assert.equal(delivered.length, 1, 'successful alerts must not resend after request retries or restarts')
  assert.deepEqual(await status(), { configured: true, recipient: 'info@coffeenet.uk', pending: 0, sent: 1, retrying: 0 })
  // New real enquiry paths share the same durable, idempotent notification mechanism.
  const business = { name: 'آرین دهقانی', industry: 'Local services', offer: 'Free business visit', location: 'Rotherham', services: '', contact: 'Contact: Arian\nTelephone: 07700 900123', style: 'clean', colour: 'forest' }
  const enquiry = { requestId: randomUUID(), email: 'business@example.test', message: 'لطفاً درباره بهبود فرایند تماس بگیرید.', business, designId: 'general-enquiry' }
  assert.equal((await request('/api/quotes', 'POST', { ...enquiry, email: 'bad@example.test\r\nBcc:bad@example.test' })).status, 400)
  assert.deepEqual((await Promise.all([request('/api/quotes', 'POST', enquiry), request('/api/quotes', 'POST', enquiry)])).map(r => r.status), [200,200])
  assert.equal((await request('/api/quotes', 'POST', { ...enquiry, message: 'changed' })).status, 409)
  await waitFor(async () => (await status()).sent === 2, 'business enquiry alert')
  const businessMail = delivered[1], bodyPart = businessMail.source.split('\r\n\r\n').slice(1).join('\r\n\r\n')
  const businessBody = Buffer.from(bodyPart.replace(/\s+/g,''),'base64').toString('utf8')
  assert(businessMail.source.includes('Coffeenet: new business enquiry'))
  for (const text of [business.name, business.location, business.offer, business.contact, enquiry.message, enquiry.email, enquiry.requestId]) assert(businessBody.includes(text), text)
  assert.deepEqual(businessMail.recipients, ['RCPT TO:<info@coffeenet.uk>', 'RCPT TO:<direct-owner@example.test>'])
  const website = { ...enquiry, requestId: randomUUID(), designId: 'barber-v1' }
  assert.equal((await request('/api/quotes', 'POST', website)).status, 200)
  await waitFor(async () => (await status()).sent === 3, 'website enquiry alert')
  assert(delivered[2].source.includes('Coffeenet: new website enquiry'))
  const review = { requestId: randomUUID(), phone: '07700 900123', businessName: 'Phone only review', address: 'Sheffield' }
  assert.equal((await request('/api/reviews', 'POST', review)).status, 200)
  assert.equal((await request('/api/reviews', 'POST', review)).status, 200)
  await waitFor(async () => (await status()).sent === 4, 'phone-only website review alert')
  assert(delivered[3].source.includes('Coffeenet: new website review request'))
  assert(!delivered[3].source.includes('Reply-To:'))
  await stop(); await start(true); await login()
  assert.equal((await request('/api/quotes', 'POST', enquiry)).status, 200)
  await new Promise(resolve => setTimeout(resolve, 600))
  assert.equal(delivered.length, 4, 'enquiry retries and restarts must not duplicate alerts')
  assert.deepEqual(await status(), { configured: true, recipient: 'info@coffeenet.uk', pending: 0, sent: 4, retrying: 0 })
  assert(!logs.includes(password))
  console.log('Owner alert checks passed: concurrent call/business enquiry idempotency, failure/restart recovery, info recipient plus direct copy, Unicode/UK times, business and website enquiry details, phone-only review without Reply-To, protected status, header validation and no duplicate successful sends. All mail stayed on loopback.')
} finally {
  await stop()
  for (const socket of sockets) socket.destroy()
  await new Promise(resolve => smtp.close(resolve))
}
