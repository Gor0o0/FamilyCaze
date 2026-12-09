import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

const browser = process.env.CAZE_BROWSER ?? 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
assert(existsSync(browser), 'Set CAZE_BROWSER to the Edge or Chrome executable path.')
assert(existsSync('dist/index.html'), 'Run npm run build first.')
const output = process.argv[2] ?? '.responsive-review'
mkdirSync(output, { recursive: true })
const profile = mkdtempSync(join(tmpdir(), 'caze-responsive-'))
const base = 'http://127.0.0.1:4173'
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true })
const edge = spawn(browser, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true })
let serverLog = ''
let edgeLog = ''
server.stdout.on('data', data => { serverLog += data })
server.stderr.on('data', data => { serverLog += data })
edge.stderr.on('data', data => { edgeLog += data })

async function until(check, description) {
  for (let i = 0; i < 150; i++) {
    const value = await check()
    if (value) return value
    await delay(80)
  }
  throw new Error('Timed out waiting for ' + description + '\n' + serverLog + '\n' + edgeLog)
}

const screens = [
  'profile', 'casino', 'rooms', 'friends', 'mailbox', 'inventory', 'shop', 'premium',
  'battle-pass', 'events', 'tasks', 'leaderboard', 'achievements', 'settings',
]
const games = ['slots', 'blackjack', 'roulette', 'poker', 'dice', 'wheel-of-fortune', 'crash', 'mines', 'mahjong']
const rooms = ['late-night-poker', 'roulette-x10', 'dice-&-chill', 'mahjong-club', 'blackjack-club', 'slots-together']
const routes = [...screens, ...games.map(name => 'games/' + name), ...rooms.map(name => 'rooms/' + name)]
const sizes = [[1920, 1080], [1280, 1080], [1366, 768], [1024, 768], [768, 1024], [390, 844]]
const results = { cases: [], interactions: [], runtimeErrors: [] }
const pending = new Map()
let socket
let nextId = 0

function send(method, params = {}) {
  const id = ++nextId
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject })
    socket.send(JSON.stringify({ id, method, params }))
    const timeout = setTimeout(() => {
      if (pending.delete(id)) reject(new Error('CDP request timed out: ' + method))
    }, 12000)
    timeout.unref()
  })
}

async function evaluate(fn, ...args) {
  const expression = '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')'
  const response = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (response.exceptionDetails) throw new Error(response.exceptionDetails.exception?.description ?? response.exceptionDetails.text)
  return response.result.value
}

async function open(route) {
  const url = base + '/' + route
  const { errorText } = await send('Page.navigate', { url })
  assert(!errorText, errorText)
  await until(async () => {
    try {
      return await evaluate(path =>
        location.pathname === '/' + path && document.readyState === 'complete' &&
        Boolean(document.querySelector('.main-content > .reference-page')), route)
    } catch {
      return false
    }
  }, route)
  await evaluate(async () => {
    await document.fonts.ready
    const artworkUrls = new Set()
    const elements = document.querySelectorAll('.art-placeholder, .masthead-city-placeholder')
    for (const element of elements) {
      const layer = element.classList.contains('art-placeholder') ? '::after' : null
      const background = getComputedStyle(element, layer).backgroundImage
      for (const match of background.matchAll(/url\("([^"]+)"\)/g)) artworkUrls.add(match[1])
    }
    const artwork = [...artworkUrls].map(source => {
      const image = new Image()
      image.src = source
      return image
    })
    await Promise.all([...document.images, ...artwork].map(image => image.decode()))
  })
}

function measure() {
  const width = document.documentElement.clientWidth
  const allowed = '.rank-table, .battle-track-viewport'
  const controls = []
  for (const element of document.querySelectorAll('main :is(button, a, input, select)')) {
    if (!element.getClientRects().length || element.closest(allowed)) continue
    const box = element.getBoundingClientRect()
    const clipper = element.parentElement.closest('.page-panel, .reference-page, .placeholder-banner')
    const clip = clipper?.getBoundingClientRect()
    const crop = clip && (box.left < clip.left - 2 || box.right > clip.right + 2 || box.top < clip.top - 2 || box.bottom > clip.bottom + 2)
    if (box.left < -2 || box.right > width + 2 || crop) {
      controls.push((element.getAttribute('aria-label') || element.textContent.trim() || element.className) + ' in ' + clipper?.className)
    }
  }
  const overflowing = [...document.querySelectorAll('main *')].flatMap(element => {
    if (element instanceof SVGElement || element.closest(allowed) || !element.getClientRects().length) return []
    const css = getComputedStyle(element)
    if (css.display === 'inline' || css.position === 'absolute' || !element.clientWidth) return []
    if (element.scrollWidth <= element.clientWidth + 3) return []
    return [{ name: (element.className || element.tagName) + ' / ' + (element.parentElement.className || element.parentElement.tagName), extra: element.scrollWidth - element.clientWidth }]
  })
  const art = [...document.querySelectorAll('.art-placeholder')].filter(element => {
    const layer = getComputedStyle(element, '::after')
    return layer.backgroundImage.includes('/assets/') && !['contain', 'cover'].includes(layer.backgroundSize)
  }).map(element => element.className)
  return {
    viewport: [innerWidth, innerHeight],
    width,
    documentWidth: document.documentElement.scrollWidth,
    documentHeight: document.documentElement.scrollHeight,
    unexpectedControlClipping: [...new Set(controls)],
    innerOverflow: overflowing.slice(0, 20),
    stretchedArt: art,
    brokenImages: [...document.images].filter(image => !image.naturalWidth).map(image => image.getAttribute('src')),
    horizontalRegions: [...document.querySelectorAll(allowed)].filter(element => element.scrollWidth > element.clientWidth).map(element => element.className),
  }
}

async function screenshot(name, fullPage = false) {
  let clip
  if (fullPage) {
    const { cssContentSize } = await send('Page.getLayoutMetrics')
    clip = { x: 0, y: 0, width: cssContentSize.width, height: cssContentSize.height, scale: 1 }
  }
  const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: fullPage, clip })
  writeFileSync(join(output, name + '.png'), Buffer.from(data, 'base64'))
}

async function key(name) {
  const codes = { Tab: 9, Enter: 13, Escape: 27, ArrowRight: 39, ArrowDown: 40 }
  const printable = name === 'Enter' ? { text: '\r' } : {}
  for (const type of ['keyDown', 'keyUp']) {
    await send('Input.dispatchKeyEvent', { type, key: name, code: name, windowsVirtualKeyCode: codes[name], ...(type === 'keyDown' ? printable : {}) })
  }
}
async function focus(selector) {
  assert(await evaluate(query => {
    const element = document.querySelector(query)
    element?.focus()
    return Boolean(element && document.activeElement === element)
  }, selector), 'Could not focus ' + selector)
}
async function check(name, test) {
  await test()
  results.interactions.push(name)
}
const navigation = '.navigation-toggle'

try {
  const ws = await until(() => edgeLog.match(/DevTools listening on (ws:\/\/[^\s]+)/)?.[1], 'Edge DevTools')
  const endpoint = new URL(ws); endpoint.protocol = 'http:'
  const response = await fetch(endpoint.origin + '/json/list')
  const endpoints = await response.json()
  const page = endpoints.find(item => item.type === 'page')
  assert(page, 'No headless browser page found.')
  socket = new WebSocket(page.webSocketDebuggerUrl)
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data)
    if (message.id) {
      const callback = pending.get(message.id)
      pending.delete(message.id)
      if (message.error) callback?.reject(new Error(message.error.message))
      else callback?.resolve(message.result)
    } else if (message.method === 'Runtime.exceptionThrown') {
      results.runtimeErrors.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text)
    }
  })
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true })
    socket.addEventListener('error', reject, { once: true })
  })
  await send('Page.enable')
  await send('Runtime.enable')
  await until(async () => {
    assert.equal(server.exitCode, null, serverLog)
    try { return (await fetch(base)).ok } catch { return false }
  }, 'Vite preview')

  const selected = new Set(['profile', 'casino', 'rooms', 'inventory', 'leaderboard', 'battle-pass', 'games/slots', 'rooms/late-night-poker'])
  for (const [width, height] of sizes) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width <= 768 })
    for (const route of routes) {
      await open(route)
      results.cases.push({ route, size: width + 'x' + height, ...await evaluate(measure) })
      if (route === 'profile' || (width === 390 && selected.has(route)) || (width === 1366 && selected.has(route))) {
        await screenshot(width + 'x' + height + '-' + route.replaceAll('/', '-'))
        if (width === 390 && ['profile','casino','rooms','inventory'].includes(route)) {
          await screenshot('full-390x844-' + route, true)
        }
      }
    }
  }

  await check('Keyboard skip link, mobile menu, Escape and route focus', async () => {
    await open('profile')
    await key('Tab')
    assert.equal(await evaluate(() => document.activeElement.className), 'skip-content')
    await key('Enter')
    assert.equal(await evaluate(() => document.activeElement.id), 'main-content')
    await focus(navigation)
    await key('Enter')
    assert.equal(await evaluate(q => document.querySelector(q).getAttribute('aria-expanded'), navigation), 'true')
    await screenshot('390x844-navigation-open')
    await key('Tab')
    assert.equal(await evaluate(() => document.activeElement.getAttribute('href')), '/profile')
    await key('Escape')
    assert.equal(await evaluate(() => document.activeElement.className), 'navigation-toggle')
    await key('Enter')
    await focus('#main-navigation [href="/casino"]')
    await key('Enter')
    await until(() => evaluate(() => location.pathname === '/casino' && document.activeElement.id === 'main-content'), 'menu route focus')
  })
  await check('Profile presence and daily login activate with the keyboard', async () => {
    await open('profile')
    await focus('.profile-status .status-select')
    await key('Enter')
    assert(await evaluate(() => document.querySelector('.profile-status .status-select').textContent.includes('Away')))
    await focus('.login-day:nth-child(3)')
    await key('Enter')
    assert.equal(await evaluate(() => document.querySelector('.login-day:nth-child(3)').getAttribute('aria-pressed')), 'true')
  })
  await check('Casino search and keyboard navigation to the Slots preview', async () => {
    await open('casino')
    await focus('.casino-tools input')
    await send('Input.insertText', { text: 'slots' })
    assert.equal(await evaluate(() => document.querySelectorAll('.casino-game-card').length), 1)
    await focus('.casino-game-label')
    await key('Enter')
    await until(() => evaluate(() => location.pathname === '/games/slots' && Boolean(document.querySelector('.game-preview-note'))), 'game preview')
    assert(await evaluate(() => [...document.querySelectorAll('.game-preview-panel button')].every(button => button.disabled)))
    await focus('.game-preview-panel aside a')
    await key('Enter')
    await until(() => evaluate(() => location.pathname === '/casino'), 'return to casino')
  })
  await check('Game Rooms room-name focus, native select, search, joining and local ready state', async () => {
    await open('rooms')
    await focus('.rooms-hero button')
    await key('Enter')
    assert.equal(await evaluate(() => document.activeElement.id), 'room-create-name')
    await focus('.rooms-toolbar select')
    await key('ArrowDown')
    assert.equal(await evaluate(() => document.activeElement.selectedIndex), 1)
    assert(await evaluate(() => [...document.querySelectorAll('.room-list-row .action-button')].every(button => button.offsetWidth >= 74)))
    await focus('.rooms-toolbar input')
    await send('Input.insertText', { text: 'poker' })
    assert.equal(await evaluate(() => document.querySelectorAll('.room-list-row').length), 1)
    await focus('.room-list-row .action-button')
    await key('Enter')
    await until(() => evaluate(() => location.pathname === '/rooms/late-night-poker'), 'room lobby')
    await focus('.room-lobby-actions button:nth-child(2)')
    await key('Enter')
    assert(await evaluate(() => document.activeElement.textContent.includes('You are Ready')))
  })
  await check('Inventory list mode, search and selected-item details', async () => {
    await open('inventory')
    await focus('[aria-label="List view"]')
    await key('Enter')
    assert(await evaluate(() => Boolean(document.querySelector('.inventory-item-grid.list-view'))))
    await focus('.inventory-toolbar input')
    await send('Input.insertText', { text: 'Burgundy & Gold' })
    assert.equal(await evaluate(() => document.querySelectorAll('.inventory-item').length), 1)
    await focus('.inventory-item')
    await key('Enter')
    assert.equal(await evaluate(() => document.querySelector('.inventory-details h2').textContent), 'Burgundy & Gold')
    await focus('.inventory-items-panel .detail-jump')
    await key('Enter')
    assert.equal(await evaluate(() => document.activeElement.id), 'inventory-details')
  })
  await check('Leaderboard and Battle Pass horizontal scroll is local and keyboard-accessible', async () => {
    await send('Emulation.setDeviceMetricsOverride', { width: 320, height: 844, deviceScaleFactor: 1, mobile: true })
    for (const [route, selector] of [['leaderboard', '.rank-table'], ['battle-pass', '.battle-track-viewport']]) {
      await open(route)
      results.cases.push({ route, size: '320x844', ...await evaluate(measure) })
      await focus(selector)
      await key('ArrowRight')
      await until(() => evaluate(q => document.querySelector(q).scrollLeft > 0 && window.scrollX === 0, selector), route + ' keyboard scroll')
    }
  })

  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
  for (const route of ['profile', 'casino', 'rooms', 'inventory', 'leaderboard', 'settings', 'games/slots']) {
    await open(route)
    await evaluate(() => {
      const elements = [...document.querySelectorAll('.desktop-shell *')].filter(element =>
        element instanceof HTMLElement && [...element.childNodes].some(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim()))
      const sizes = elements.map(element => parseFloat(getComputedStyle(element).fontSize))
      elements.forEach((element, index) => { element.style.fontSize = sizes[index] * 1.4 + 'px' })
    })
    results.cases.push({ route, size: '390x844 (140% text)', ...await evaluate(measure) })
    if (route === 'profile') await screenshot('390x844-profile-text-140')
  }
} finally {
  writeFileSync(join(output, 'results.json'), JSON.stringify(results, null, 2))
  socket?.close()
  edge.kill()
  server.kill()
  await delay(750)
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 4, retryDelay: 250 }) } catch {}
}

const issues = results.cases.filter(result => result.documentWidth > result.width + 1 ||
  result.unexpectedControlClipping.length || result.innerOverflow.length || result.stretchedArt.length || result.brokenImages.length)
console.log(JSON.stringify({ cases: results.cases.length, interactions: results.interactions, runtimeErrors: results.runtimeErrors, issues: issues.map(({ size, route }) => size + ' /' + route), output }, null, 2))
if (issues.length || results.runtimeErrors.length) process.exitCode = 1
