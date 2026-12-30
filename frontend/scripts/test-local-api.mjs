import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { superviseApi } from './local-api.mjs'

const logger = { info() {}, warn() {}, error(message) { throw new Error(message) } }
const children = []
const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
async function until(predicate, label) {
  const deadline = Date.now() + 5000
  while (Date.now() < deadline) { if (await predicate()) return; await wait(50) }
  throw new Error(label)
}
async function port() {
  const server = createServer()
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const value = server.address().port
  await new Promise(resolve => server.close(resolve))
  return value
}
function fixture(port) {
  const child = spawn(process.execPath, ['--input-type=module', '-e', `import http from 'node:http';http.createServer((_,res)=>{res.setHeader('Content-Type','application/json');res.end('{"ok":true}')}).listen(${port},'127.0.0.1')`], { windowsHide: true, stdio: 'ignore' })
  children.push(child)
  return child
}
function health(port) {
  return async () => {
    try { const r = await fetch(`http://127.0.0.1:${port}/api/health`, { signal: AbortSignal.timeout(400) }); return r.ok && (await r.json()).ok === true }
    catch { return false }
  }
}
let stop
try {
  const ownedPort = await port(), healthy = health(ownedPort)
  let starts = 0
  stop = await superviseApi({ healthy, occupied: async () => false, start: async () => { starts++; return fixture(ownedPort) }, logger, interval: 60, readyTimeout: 4000 })
  assert.equal(await healthy(), true)
  assert.equal(starts, 1)
  children.at(-1).kill()
  await until(async () => starts === 2 && await healthy(), 'API did not recover after the owned process stopped')
  stop(); stop = undefined
  await until(async () => !await healthy(), 'Owned API did not stop with the frontend')
  await wait(150); assert.equal(starts, 2)

  const reusedPort = await port(), external = fixture(reusedPort), reusedHealth = health(reusedPort)
  await until(reusedHealth, 'External fixture did not start')
  stop = await superviseApi({ healthy: reusedHealth, occupied: async () => true, start: async () => { throw new Error('Must reuse the existing healthy API') }, logger, interval: 60, readyTimeout: 0 })
  stop(); stop = undefined
  assert.equal(await reusedHealth(), true)
  external.kill()

  let unexpectedStarts = 0
  stop = await superviseApi({ healthy: async () => false, occupied: async () => true, start: async () => { unexpectedStarts++; throw new Error('Occupied ports must be left untouched') }, logger, interval: 60, readyTimeout: 0 })
  await wait(150); stop(); stop = undefined
  assert.equal(unexpectedStarts, 0)
  console.log('PASS: API starts automatically, restarts after stopping, cleans up only its own process, reuses a healthy existing API and leaves occupied ports untouched.')
  console.log('All checks used isolated loopback fixtures; the real CoffeeNet API and customer records were untouched.')
} finally {
  stop?.()
  for (const child of children) if (child.exitCode === null) child.kill()
}
