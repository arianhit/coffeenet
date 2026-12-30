import assert from 'node:assert/strict'
import net from 'node:net'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, mkdtemp, readFile } from 'node:fs/promises'
import { randomBytes, randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
await mkdir(path.join(root, '.local'), { recursive: true })
const data = await mkdtemp(path.join(root, '.local/painting-email-test-'))
const dll = process.env.TEST_API_DLL || path.join(root, '.local/painting-email-api/CoffeeNet.Api.dll')
const base = 'http://127.0.0.1:5196', password = randomBytes(32).toString('hex')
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
    BookingEmail__Enabled: 'false', PaintingEmail__Enabled: String(enabled), PaintingEmail__Host: '127.0.0.1', PaintingEmail__Port: String(smtpPort),
    PaintingEmail__Security: 'None', PaintingEmail__PublicBaseUrl: 'http://localhost:5173',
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
async function status() { return (await request('/api/painting/admin/email-notifications', 'GET', undefined, true)).json() }
async function waitFor(predicate, label) {
  for (let i = 0; i < 50; i++) { if (await predicate()) return; await new Promise(resolve => setTimeout(resolve, 200)) }
  throw Error('Timed out: ' + label)
}
try {
  await start(false)
  assert.equal((await request('/api/painting/admin/email-notifications')).status,401)
  await login()
  let report=await status()
  assert.equal(report.delivery.sender,'coffenetad@gmail.com');assert.equal(report.delivery.recipient,'mtavana24@gmail.com')
  assert.equal(report.delivery.enabled,false)
  const payload={request_id:randomUUID(),name:'Quote Email Test',email:'customer@example.test',phone:'07700 900123',description:'Prepare the room. Unicode: رنگ آمیزی\n<script>plain text only</script>',service:'Interior painting',address:'Test area',to:'attacker@example.test'}
  const quote=await (await request('/api/painting/enquiries','POST',payload)).json()
  assert.ok(quote.reference)
  const retry=await (await request('/api/painting/enquiries','POST',payload)).json()
  assert.equal(retry.id,quote.id);assert.equal(retry.token,quote.token)
  assert.equal((await request('/api/painting/enquiries','POST',{...payload,description:'Different request content'})).status,409)
  assert.equal((await status()).queue.pending,1);assert.equal(attempts.length,0)
  const coffeeInbox=await (await request('/api/admin/quotes','GET',undefined,true)).json()
  assert.ok(!JSON.stringify(coffeeInbox).includes(payload.email))
  const coffeeMail=await (await request('/api/admin/booking-notifications','GET',undefined,true)).json()
  assert.equal(coffeeMail.pending,0);assert.equal(coffeeMail.sent,0)
  const misrouted=await request('/api/quotes','POST',{requestId:randomUUID(),email:payload.email,message:'Painting request',designId:'painting-v1',business:{name:'MT customer',industry:'Painting & decorating',offer:'Paint a room',style:'clean',colour:'forest'}})
  assert.equal(misrouted.status,400);assert.equal((await misrouted.json()).quoteUrl,'/painting/quote')
  assert.equal((await request('/api/painting/admin/email-notifications','PATCH',{enabled:true,appPassword:'too-short'},true)).status,400)
  const fakeAppPassword='test-app-password-16chars'
  let result=await request('/api/painting/admin/email-notifications','PATCH',{enabled:true,appPassword:fakeAppPassword},true)
  assert.equal(result.status,200);assert.ok(!(await result.text()).includes(fakeAppPassword))
  const privateSettings=await readFile(path.join(data,'painting-email.json'),'utf8')
  assert.ok(!privateSettings.includes(fakeAppPassword));assert.ok(privateSettings.includes('ProtectedPassword'))
  await waitFor(()=>attempts.length>0,'queued quote attempted against local SMTP')
  report=await status();assert.equal(report.queue.retrying,1);assert.equal(report.queue.sent,0)
  await stop();acceptDelivery=true;await start(false);await login()
  assert.equal((await status()).delivery.configured,true)
  await waitFor(()=>delivered.length===1,'retry after restart')
  const mail=delivered[0]
  assert.deepEqual(mail.recipients,['RCPT TO:<mtavana24@gmail.com>'])
  assert.match(mail.source,/From:.*coffenetad@gmail\.com/)
  assert.match(mail.source,/Reply-To: customer@example\.test/)
  assert.ok(mail.source.includes('Message-Id: <painting-quote-'+quote.id+'@coffeenet.uk>'))
  assert.ok(attempts.every(m=>m.source.includes('painting-quote-'+quote.id+'@coffeenet.uk')))
  const body=Buffer.from(mail.source.split('\r\n\r\n').slice(1).join('\r\n\r\n').replace(/\s/g,''),'base64').toString('utf8')
  for(const text of [quote.reference,payload.name,payload.description,payload.phone,'http://localhost:5173/painting/admin/enquiries?q='])assert.ok(body.includes(text))
  assert.ok(!body.includes(quote.token));assert.ok(!mail.source.includes('attacker@example.test'))
  await stop();await start(false);await login()
  await new Promise(r=>setTimeout(r,600));assert.equal(delivered.length,1)
  report=await status();assert.equal(report.queue.sent,1);assert.equal(report.queue.pending,0)
  const before=await (await request('/api/painting/admin/state','GET',undefined,true)).json()
  assert.equal((await request('/api/painting/admin/email-notifications/test','POST',undefined,true)).status,200)
  assert.equal(delivered.length,2);assert.ok(delivered[1].source.includes('painting-test-'))
  const after=await (await request('/api/painting/admin/state','GET',undefined,true)).json()
  assert.equal(after.enquiries.length,before.enquiries.length)
  assert.equal((await status()).delivery.lastTestAccepted,true)
  assert.ok(!JSON.stringify(after).includes(fakeAppPassword))
  assert.ok(!(await (await request('/api/painting/site')).text()).includes('mtavana24@gmail.com'))
  assert.equal((await request('/api/painting/admin/enquiries/'+quote.id,'PATCH',{rotate_token:true},true)).status,200)
  assert.equal((await request('/api/painting/enquiries','POST',payload)).status,409)
  assert.equal((await status()).queue.sent,1)
  await request('/api/painting/admin/email-notifications','PATCH',{enabled:false},true)
  const pending=await (await request('/api/painting/enquiries','POST',{name:'Deleted quote',phone:'07700 900111',description:'This pending test quote will be deleted.'})).json()
  assert.equal((await status()).queue.pending,1)
  assert.equal((await request('/api/painting/admin/enquiries/'+pending.id,'DELETE',undefined,true)).status,200)
  assert.equal((await status()).queue.pending,0)
  const teamPassword=randomBytes(18).toString('hex')
  assert.equal((await request('/api/painting/admin/users','POST',{username:'email-team',displayName:'Email access test',temporaryPassword:teamPassword},true)).status,201)
  cookie='';result=await request('/api/auth/session');remember(result);csrf=(await result.json()).csrfToken
  result=await request('/api/auth/login','POST',{username:'email-team',password:teamPassword},true);assert.equal(result.status,200);remember(result)
  result=await request('/api/auth/session','GET',undefined,true);remember(result);csrf=(await result.json()).csrfToken
  assert.equal((await request('/api/painting/admin/email-notifications','PATCH',{enabled:false},true)).status,403)
  assert.equal((await request('/api/painting/admin/email-notifications/test','POST',undefined,true)).status,403)
  assert.ok(!logs.includes(fakeAppPassword));assert.ok(!logs.includes(payload.description))
  console.log('PASS: quote queue, fixed sender/recipient, reply-to, idempotent retries, encrypted credentials, SMTP failure/retry, restart safety, setup test, deletion and private status.')
  console.log('All messages stayed inside the loopback SMTP relay. No Internet email was sent. Isolated data: '+data)
} finally {
  await stop();for(const socket of sockets)socket.destroy();await new Promise(resolve=>smtp.close(resolve))
}
