import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdir, mkdtemp } from 'node:fs/promises'
import { randomBytes, randomUUID } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
await mkdir(path.join(root, '.local'), { recursive: true })
const data = await mkdtemp(path.join(root, '.local/booking-test-'))
const password = randomBytes(24).toString('hex')
const base = 'http://127.0.0.1:5095'
let server, logs = '', csrf = '', cookies = new Map()
const accept = r => { for (const c of r.headers.getSetCookie()) { const [name, ...value] = c.split(';')[0].split('='); cookies.set(name, value.join('=')) } }
async function start() {
 server = spawn('dotnet', [process.env.TEST_API_DLL || path.join(root, '.local/deploy/api/CoffeeNet.Api.dll')], { cwd: path.join(root, '.local/deploy/api'), env: { ...process.env, ASPNETCORE_ENVIRONMENT: 'Testing', ASPNETCORE_URLS: base, Admin__Username: 'hit', Admin__Password: password, DataDirectory: data }, stdio: ['ignore', 'pipe', 'pipe'] })
 server.stdout.on('data', c => { logs += c }); server.stderr.on('data', c => { logs += c })
 for (let i = 0; i < 80; i++) { try { if ((await fetch(base + '/api/health')).ok) return } catch {} if (server.exitCode !== null) throw Error(logs); await new Promise(r => setTimeout(r, 100)) }
 throw Error('Server did not start: ' + logs)
}
async function stop() { if (server && server.exitCode === null) { const done = new Promise(r => server.once('exit', r)); server.kill(); await done } }
async function request(url, method = 'GET', body, auth = false, token = true) {
 return fetch(base + url, { method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(auth ? { Cookie: [...cookies].map(([n,v]) => `${n}=${v}`).join('; '), ...(token ? { 'X-CSRF-TOKEN': csrf } : {}) } : {}) }, body: body ? JSON.stringify(body) : undefined })
}
async function login() {
 cookies.clear(); let r = await request('/api/auth/session'); accept(r); csrf = (await r.json()).csrfToken
 r = await request('/api/auth/login', 'POST', { username: 'hit', password }, true); assert.equal(r.status, 200); accept(r)
 r = await request('/api/auth/session', 'GET', undefined, true); accept(r); csrf = (await r.json()).csrfToken
}
try {
 await start(); assert.equal((await request('/api/admin/call-slots')).status, 401)
 await login(); assert.equal((await request('/api/call-slots').then(r=>r.json())).slots.length, 0)
 const day = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10)
 const availability = { date: day, time: '12:00', minutes: 30 }
 assert.equal((await request('/api/admin/call-slots', 'POST', availability, true, false)).status, 400)
 assert.equal((await request('/api/admin/call-slots', 'POST', { ...availability, date: '2000-01-01' }, true)).status, 400)
 assert.equal((await request('/api/admin/call-slots', 'POST', availability, true)).status, 200)
 assert.equal((await request('/api/admin/call-slots', 'POST', { ...availability, time: '12:15' }, true)).status, 409)
 const slot = (await request('/api/call-slots').then(r=>r.json())).slots[0].slot
 const first = { requestId: randomUUID(), name: 'Test caller', email: 'caller@example.test', phone: '+44 7700 900123', slot, notes: 'Website discussion' }
 assert.equal((await request('/api/call-bookings', 'POST', { ...first, phone: 'bad' })).status, 400)
 const second = { ...first, requestId: randomUUID(), name: 'Second caller' }
 const race = await Promise.all([request('/api/call-bookings', 'POST', first), request('/api/call-bookings', 'POST', second)])
 assert.deepEqual(race.map(r=>r.status).sort(), [200,409])
 const winner = race[0].status === 200 ? first : second
 assert.equal((await request('/api/call-bookings', 'POST', winner)).status, 200)
 assert.equal((await request('/api/call-bookings', 'POST', { ...winner, notes: 'Different content' })).status, 409)
 assert.equal((await request('/api/call-slots').then(r=>r.json())).slots.length, 0)
 const quotes = await request('/api/admin/quotes', 'GET', undefined, true).then(r=>r.json())
 assert.equal(quotes.length, 1); assert.equal(quotes[0].template, 'call-booking'); assert.match(quotes[0].message, /CONFIRMED CALL BOOKING/)
 assert.equal((await request('/api/admin/call-slots', 'DELETE', { slot }, true)).status, 409)
 assert.equal((await request('/api/admin/call-slots', 'POST', { ...availability, time: '13:00' }, true)).status, 200)
 await stop(); await start(); await login()
 const saved = await request('/api/admin/call-slots', 'GET', undefined, true).then(r=>r.json())
 assert.equal(saved.length, 2); assert.equal(saved.filter(s=>s.booked).length, 1)
 const free = saved.find(s=>!s.booked)
 assert.equal((await request('/api/admin/call-slots', 'DELETE', { slot: free.slot }, true)).status, 200)
 const secondDay = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10)
 const batch = { dates: [day, secondDay], times: ['09:00', '10:00'], minutes: 30 }
 assert.equal((await request('/api/admin/call-slots/bulk', 'POST', batch, true, false)).status, 400)
 let bulkResponse = await request('/api/admin/call-slots/bulk', 'POST', batch, true)
 assert.equal(bulkResponse.status, 200); assert.deepEqual(await bulkResponse.json(), { ok: true, added: 4, skipped: 0 })
 bulkResponse = await request('/api/admin/call-slots/bulk', 'POST', batch, true)
 assert.equal(bulkResponse.status, 200); assert.deepEqual(await bulkResponse.json(), { ok: true, added: 0, skipped: 4 })
 const before = await request('/api/admin/call-slots', 'GET', undefined, true).then(r=>r.json())
 assert.equal((await request('/api/admin/call-slots/bulk', 'POST', { ...batch, dates: [day], times: ['08:00', '09:15'] }, true)).status, 409)
 assert.deepEqual(await request('/api/admin/call-slots', 'GET', undefined, true).then(r=>r.json()), before)
 assert.equal((await request('/api/admin/call-slots/bulk', 'POST', { ...batch, dates: ['2000-01-01'] }, true)).status, 400)
 assert.equal((await request('/api/admin/call-slots/bulk', 'POST', { ...batch, dates: [day, day] }, true)).status, 400)
 assert.equal((await request('/api/admin/call-slots/bulk', 'POST', { ...batch, dates: [day], times: ['09:00', '09:15'], minutes: 60 }, true)).status, 409)
 console.log('Bulk availability checks passed: cross-product slots, CSRF, identical-slot retries, atomic overlap rejection and input validation.')
 console.log('Booking API checks passed: validation, auth/CSRF, overlap prevention, concurrent booking, safe retries, private inbox, reserved slots and restart persistence.')
} finally { await stop() }
