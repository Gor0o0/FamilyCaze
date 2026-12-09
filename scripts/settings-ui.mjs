import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { once } from 'node:events'

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright-core')
const dir = await mkdtemp(tmpdir() + '/caze-settings-ui-')
const server = spawn(process.execPath, ['server/start.mjs'], {
  env: { ...process.env, PORT: '0', ROOM_STATE_DIR: dir, CAZE_ACCOUNTS: 'true' },
})
let browser
try {
  let origin
  for await (const chunk of server.stdout) {
    origin = chunk.toString().match(/http:\/\/127\.0\.0\.1:\d+/)?.[0]
    if (origin) break
  }
  assert.ok(origin)
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args: ['--no-sandbox'] })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const account = await context.request.post(origin + '/register', {
    headers: { origin }, maxRedirects: 0,
    form: { username: 'SettingsTest', password: 'synthetic settings test secret', confirm: 'synthetic settings test secret' },
  })
  assert.equal(account.status(), 303)
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', err => errors.push(err))
  const settings = origin + '/settings'
  await page.goto(settings)
  await page.getByText('Signed in as').waitFor()
  await page.getByRole('switch', { name: 'Header artwork' }).click()
  assert.equal(await page.locator('.masthead-city-placeholder').isVisible(), false)
  await page.getByLabel('Interface motion').selectOption('reduce')
  assert.equal(await page.locator('.desktop-shell').getAttribute('data-interface-motion'), 'reduce')
  await page.getByLabel('Start page').selectOption('/inventory')
  await page.reload()
  const peer = await context.newPage()
  await peer.goto(settings)
  await peer.getByRole('switch', { name: 'Header artwork' }).getAttribute('aria-checked').then(v => assert.equal(v, 'false'))
  await page.goto(origin)
  await page.waitForURL(origin + '/inventory')
  await page.goto(settings)
  await page.getByRole('button', { name: 'Reset defaults' }).click()
  await peer.waitForFunction(() => document.querySelector('.desktop-shell')?.getAttribute('data-header-art') === 'on')
  assert.equal(await page.locator('.masthead-city-placeholder').isVisible(), true)
  await page.goto(origin)
  await page.waitForURL(origin + '/profile')
  await page.goto(settings)
  for (const [width, height] of [[1440,900], [1280,720], [390,844], [320,568], [844,390]]) {
    await page.setViewportSize({ width, height })
    const boundary = await page.evaluate(() => {
      const panel = document.querySelector('.device-settings-scroll')
      return { outer: document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight,
        inner: panel.scrollWidth <= panel.clientWidth && panel.clientHeight > 0 }
    })
    assert.deepEqual(boundary, { outer: true, inner: true }, width + '×' + height)
  }
  await page.getByRole('button', { name: 'Sign out' }).click()
  await page.waitForURL(origin + '/login')
  await page.goto(settings)
  await page.waitForURL(origin + '/login?next=%2Fsettings')
  assert.deepEqual(errors, [])
  console.log('Settings: browser persistence, cross-tab reset, homepage, account sign-out and five viewport sizes passed.')
} finally {
  await browser?.close()
  if (server.exitCode === null) {
    const exited = once(server, 'exit')
    server.kill()
    await exited
  }
  await rm(dir, { recursive: true, force: true })
}
