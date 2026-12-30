import { spawn } from 'node:child_process'
import { mkdirSync, openSync, closeSync } from 'node:fs'
import { connect } from 'node:net'
import { resolve, join } from 'node:path'

const pause = ms => new Promise(resolve => setTimeout(resolve, ms))

export async function superviseApi({ healthy, occupied, start, logger, interval = 5000, readyTimeout = 30000 }) {
  let child, stopped = false, busy = false, warned = false
  async function check() {
    if (stopped || busy) return
    busy = true
    try {
      if (await healthy() || stopped || child?.exitCode === null) return
      if (await occupied()) {
        if (!warned) logger.warn('Port 5080 is occupied but the CoffeeNet API is not ready. Leaving that process untouched.')
        warned = true
        return
      }
      warned = false
      child = await start()
      if (stopped) { child.kill(); return }
      logger.info('CoffeeNet local API started on http://localhost:5080')
      child.once('exit', () => {
        child = undefined
        if (!stopped) logger.warn('CoffeeNet local API stopped; it will restart automatically.')
      })
    } catch (error) {
      if (!stopped) logger.error(`Could not start the local API: ${error.message}`)
    } finally { busy = false }
  }
  await check()
  const deadline = Date.now() + readyTimeout
  while (!stopped && Date.now() < deadline && !(await healthy())) await pause(200)
  const timer = setInterval(() => { void check() }, interval)
  timer.unref()
  return () => {
    stopped = true
    clearInterval(timer)
    // An API that was already running belongs to its original caller.
    if (child?.exitCode === null) child.kill()
  }
}

export async function manageLocalApi(frontendRoot, logger) {
  const workspace = resolve(frontendRoot, '..'), project = join(workspace, 'backend', 'CoffeeNet.Api')
  const dll = join(project, 'bin', 'Debug', 'net10.0', 'CoffeeNet.Api.dll')
  const logs = join(workspace, '.local'); mkdirSync(logs, { recursive: true })
  const logPath = join(logs, 'dev-api.log')
  const healthy = async () => {
    try {
      const response = await fetch('http://localhost:5080/api/health', { signal: AbortSignal.timeout(1000) })
      return response.ok && (await response.json()).ok === true
    } catch { return false }
  }
  const occupied = () => new Promise(resolve => {
    const socket = connect({ host: 'localhost', port: 5080 })
    const finish = result => { socket.destroy(); resolve(result) }
    socket.once('connect', () => finish(true)); socket.once('error', () => finish(false))
    socket.setTimeout(1000, () => finish(true))
  })
  const start = async () => {
    const output = openSync(logPath, 'a')
    const options = { cwd: project, windowsHide: true, stdio: ['ignore', output, output], env: { ...process.env, ASPNETCORE_ENVIRONMENT: 'Development' } }
    try {
      // Build before launching the DLL directly, so the supervised process has no detached API grandchild.
      logger.info('Starting the local API. Build and runtime logs: .local/dev-api.log')
      await new Promise((resolve, reject) => {
        const build = spawn('dotnet', ['build', '--no-restore', '--nologo'], options)
        build.once('error', reject)
        build.once('exit', code => code === 0 ? resolve() : reject(new Error('API build failed; see .local/dev-api.log')))
      })
      const child = spawn('dotnet', [dll, '--urls', 'http://localhost:5080'], options)
      await new Promise((resolve, reject) => { child.once('spawn', resolve); child.once('error', reject) })
      return child
    } finally { closeSync(output) }
  }
  return superviseApi({ healthy, occupied, start, logger })
}
