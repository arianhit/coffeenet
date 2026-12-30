import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { randomBytes } from 'node:crypto'
import path from 'node:path'

export default async function setup() {
  if (process.env.TEST_BASE_URL) return
  const root = path.resolve('..')
  await mkdir(path.join(root, '.local'), { recursive: true })
  const data = await mkdtemp(path.join(root, '.local/browser-test-'))
  const key = randomBytes(32).toString('hex')
  await writeFile(path.join(root, '.local/e2e-admin-key.txt'), key)
  const server = spawn('dotnet', [process.env.TEST_API_DLL || 'bin/Debug/net10.0/CoffeeNet.Api.dll'], {
    cwd: path.join(root, 'backend/CoffeeNet.Api'), stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, ASPNETCORE_ENVIRONMENT: 'Testing', ASPNETCORE_URLS: 'http://127.0.0.1:5093', Admin__Username: 'hit', Admin__Password: key, Admin__LoginAttemptLimit: '100', DataDirectory: data },
  })
  let logs = ''
  server.stdout.on('data', chunk => { logs += chunk })
  server.stderr.on('data', chunk => { logs += chunk })
  const stop = async () => {
    if (server.exitCode !== null) return
    const stopped = once(server, 'exit')
    server.kill()
    await stopped
  }
  for (let i = 0; i < 80; i++) {
    if (server.exitCode !== null) throw new Error(logs)
    try { if ((await fetch('http://127.0.0.1:5093/api/health')).ok) return stop } catch { /* Wait for Kestrel. */ }
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  await stop()
  throw new Error('Test API did not start: ' + logs)
}



