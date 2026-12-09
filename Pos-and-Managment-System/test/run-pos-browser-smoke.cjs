const { execFileSync } = require('node:child_process')
const { randomUUID } = require('node:crypto')
const { resolve } = require('node:path')

const project = 'pidan-browser-' + randomUUID().slice(0, 8)
const cwd = resolve(__dirname, '..')
const origin = 'http://127.0.0.1:43171'
const env = {
  ...process.env,
  DATABASE_USER: 'pidan_browser',
  DATABASE_NAME: 'pidan_browser',
  DATABASE_PASSWORD: randomUUID(),
  ADMIN_PASSWORD: randomUUID(),
  ADMIN_USERNAME: 'admin',
  APP_ORIGIN: origin,
  CORS_ORIGIN: origin,
  NUXT_PUBLIC_API_BASE: 'http://127.0.0.1:43170/api/v1',
  ENFORCE_HTTPS: 'false',
  COOKIE_SECURE: 'false',
  TRUST_PROXY: 'false'
}
const docker = process.env.PIDAN_DOCKER || 'docker'
const options = { cwd, env, stdio: 'inherit' }
const runCompose = (...args) => execFileSync(docker, [
  'compose', '-p', project, '-f', 'docker-compose.yml', '-f', 'test/docker-compose.browser.yml', ...args
], options)

try {
  runCompose('up', '--no-build', '--wait', '--wait-timeout', '45')
  runCompose('exec', '-T', '-e', 'ADMIN_PASSWORD', '-e', 'ADMIN_USERNAME', 'backend', 'npm', 'run', 'create-admin:prod')
  execFileSync(process.execPath, ['test/pos-browser-smoke.cjs'], options)
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  // The random project name isolates the volumes removed here.
  runCompose('down', '--volumes')
}
