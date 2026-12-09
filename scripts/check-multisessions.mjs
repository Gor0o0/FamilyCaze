import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'
import { basename, join, resolve, sep } from 'node:path'
import { tmpdir } from 'node:os'
import { setTimeout as delay } from 'node:timers/promises'

const browser = process.env.CAZE_BROWSER ?? [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
].find(existsSync)
assert(browser && existsSync(browser), 'Set CAZE_BROWSER to an Edge or Chrome executable path.')
assert(existsSync('dist/index.html'), 'Run npm run build first.')

async function reservePort() {
  const probe = createServer()
  await new Promise((resolveListen, reject) => {
    probe.once('error', reject)
    probe.listen(0, '127.0.0.1', resolveListen)
  })
  const address = probe.address()
  assert(address && typeof address === 'object')
  await new Promise(resolveClose => probe.close(resolveClose))
  return address.port
}

const profile = mkdtempSync(join(tmpdir(), 'caze-multisession-'))
const port = await reservePort()
const base = `http://127.0.0.1:${port}`
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true })
let edge
let serverLog = ''
let edgeLog = ''
server.stdout.on('data', data => { serverLog += data })
server.stderr.on('data', data => { serverLog += data })

const checks = []
const runtimeErrors = []
const pending = new Map()
let socket
let devtoolsTargetUrl = ''
let nextId = 0

async function until(check, description, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error('Vite preview stopped unexpectedly.\n' + serverLog)
    const value = await check()
    if (value) return value
    await delay(100)
  }
  throw new Error('Timed out waiting for ' + description + '\n' + serverLog + '\n' + edgeLog)
}

function send(method, params = {}) {
  const id = ++nextId
  return new Promise((resolveResponse, reject) => {
    pending.set(id, { resolve: resolveResponse, reject })
    socket.send(JSON.stringify({ id, method, params }))
    const timeout = setTimeout(() => {
      if (pending.delete(id)) reject(new Error('CDP request timed out: ' + method +
        '\nWebSocket state: ' + socket.readyState + '\nTarget: ' + devtoolsTargetUrl + '\n' + edgeLog))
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

async function click(selector, description) {
  const clicked = await evaluate(query => {
    const element = document.querySelector(query)
    if (!(element instanceof HTMLElement) || ('disabled' in element && element.disabled)) return false
    element.click()
    return true
  }, selector)
  assert(clicked, 'Could not click ' + description + ' (' + selector + ')')
}

async function key(name) {
  const codes = { Tab: 9, Escape: 27 }
  for (const type of ['keyDown', 'keyUp']) {
    await send('Input.dispatchKeyEvent', { type, key: name, code: name, windowsVirtualKeyCode: codes[name], nativeVirtualKeyCode: codes[name] })
  }
}

async function navigateThroughLink(selector, route, description, marker) {
  await click(selector, description)
  await until(() => evaluate((path, markerSelector) => location.pathname === path && Boolean(document.querySelector(markerSelector)), route, marker), description + ' route')
}

async function openSwitcher() {
  await click('.spa-overview-trigger', 'Sessions button')
  await until(() => evaluate(() => Boolean(document.querySelector('.spa-switch-dialog')?.open)), 'Sessions dialog')
}

async function selectSession(id) {
  await click(`.spa-window[data-session-id="${id}"]`, id + ' session card')
  await until(() => evaluate(sessionId => location.pathname === '/rooms/session/' + sessionId &&
    Boolean(document.querySelector(`.spa-room[data-session="${sessionId}"]`)), id), id + ' session route')
}

async function playOneTurn(id) {
  await until(() => evaluate(() => {
    const button = document.querySelector('.spa-room-actions .spa-main-button')
    return Boolean(button && !button.disabled && button.textContent.includes('Play demo turn'))
  }), id + ' Practice turn')
  await click('.spa-room-actions .spa-main-button', id + ' Practice action')
  await until(() => evaluate(() => document.querySelector('.spa-seat-you small')?.textContent.trim().startsWith('1 played')), id + ' action count')
}

async function goToProfile() {
  await navigateThroughLink('.spa-room-actions a[href="/profile"]', '/profile', 'Profile link', '.profile-layout')
}

async function assertPlayedCount(id) {
  const count = await evaluate(() => document.querySelector('.spa-seat-you small')?.textContent.trim())
  assert.match(count ?? '', /^1 played\b/, id + ' Practice action should survive the route change')
}

try {
  await until(async () => {
    try { return (await fetch(base)).ok } catch { return false }
  }, 'Vite preview')
  edge = spawn(browser, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-gpu-compositing',
    '--disable-gpu-rasterization', '--disable-gpu-program-cache', '--disable-gpu-shader-disk-cache',
    '--disable-features=UseSkiaRenderer,Vulkan,CanvasOopRasterization', '--use-gl=swiftshader',
    '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0',
    '--remote-allow-origins=*', '--user-data-dir=' + profile, 'about:blank',
  ], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true })
  edge.stdout.on('data', data => { edgeLog += data })
  edge.stderr.on('data', data => { edgeLog += data })
  const devtoolsUrl = await until(() => edgeLog.match(/DevTools listening on (ws:\/\/[^\s]+)/)?.[1], 'Edge DevTools endpoint')
  const endpoint = new URL(devtoolsUrl)
  endpoint.protocol = 'http:'
  const targets = await (await fetch(endpoint.origin + '/json/list')).json()
  const page = targets.find(target => target.type === 'page')
  assert(page, 'No headless browser page found.')
  devtoolsTargetUrl = page.webSocketDebuggerUrl
  socket = new WebSocket(page.webSocketDebuggerUrl)
  socket.addEventListener('message', async ({ data }) => {
    const raw = typeof data === 'string' ? data : typeof data?.text === 'function' ? await data.text() : Buffer.from(data).toString('utf8')
    let message
    try { message = JSON.parse(raw) } catch (error) {
      runtimeErrors.push('Invalid DevTools message: ' + String(error))
      return
    }
    if (message.id) {
      const callback = pending.get(message.id)
      pending.delete(message.id)
      if (message.error) callback?.reject(new Error(message.error.message))
      else callback?.resolve(message.result)
    } else if (message.method === 'Runtime.exceptionThrown') {
      runtimeErrors.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text)
    }
  })
  await new Promise((resolveOpen, reject) => {
    socket.addEventListener('open', resolveOpen, { once: true })
    socket.addEventListener('error', reject, { once: true })
  })
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false })
  await send('Page.navigate', { url: base + '/rooms/alpha' })
  await until(() => evaluate(() => location.pathname === '/rooms/alpha' && Boolean(document.querySelector('.spa-hub'))), 'Practice catalog')

  for (const [id, roomName] of [['dice', 'Dice & Chill'], ['mines', 'Mines Expedition']]) {
    const joined = await evaluate(name => {
      const card = [...document.querySelectorAll('.spa-card')].find(item => item.querySelector('.spa-card-info h2')?.textContent.trim() === name)
      const button = card?.querySelector('.spa-main-button')
      if (!button || button.disabled) return false
      button.click()
      return true
    }, roomName)
    assert(joined, 'Could not join ' + roomName + ' from the Practice catalog.')
    await until(() => evaluate(sessionId => location.pathname === '/rooms/session/' + sessionId &&
      Boolean(document.querySelector(`.spa-room[data-session="${sessionId}"]`)), id), roomName + ' Practice session')
    await playOneTurn(id)
    checks.push(`Started ${roomName} and made one Practice move`)

    if (id === 'dice') {
      await goToProfile()
      await openSwitcher()
      await selectSession('dice')
      await assertPlayedCount('Dice')
      checks.push('Returned to Dice from Profile → Sessions with its action preserved')
      await navigateThroughLink('.spa-room-actions a[href="/rooms/alpha"]', '/rooms/alpha', 'More rooms link', '.spa-hub')
    }
  }

  await goToProfile()
  await openSwitcher()
  await selectSession('dice')
  await assertPlayedCount('Dice')
  await goToProfile()
  await openSwitcher()
  await selectSession('mines')
  await assertPlayedCount('Mines')
  checks.push('Returned from Profile → Sessions to both sessions with action counts preserved')

  await goToProfile()
  await openSwitcher()
  await key('Escape')
  await until(() => evaluate(() => !document.querySelector('.spa-switch-dialog')?.open), 'Escape closes Sessions')
  checks.push('Escape closes Sessions')

  await openSwitcher()
  const outsidePoint = await evaluate(() => {
    const frame = document.querySelector('.spa-switch-frame')
    const rect = frame.getBoundingClientRect()
    const candidates = [
      { x: 4, y: 4 }, { x: innerWidth - 4, y: 4 },
      { x: 4, y: innerHeight - 4 }, { x: innerWidth - 4, y: innerHeight - 4 },
      { x: Math.max(4, Math.floor(rect.left / 2)), y: Math.max(4, Math.floor(rect.top / 2)) },
    ]
    const point = candidates.find(candidate => candidate.x < rect.left || candidate.x > rect.right || candidate.y < rect.top || candidate.y > rect.bottom)
    return point ? { ...point, outside: true } : { x: 0, y: 0, outside: false }
  })
  assert(outsidePoint.outside, 'Could not identify a point outside the visible Sessions panel.')
  for (const type of ['mousePressed', 'mouseReleased']) {
    await send('Input.dispatchMouseEvent', { type, x: outsidePoint.x, y: outsidePoint.y, button: 'left', clickCount: 1 })
  }
  await until(() => evaluate(() => !document.querySelector('.spa-switch-dialog')?.open), 'outside click closes Sessions')
  checks.push('Outside click closes Sessions')

  await click('.sidebar a.nav-link[href="/rooms"]', 'Game Rooms navigation')
  await until(() => evaluate(() => location.pathname === '/rooms' && Boolean(document.querySelector('.rooms-toolbar input[aria-label="Search rooms"]'))), 'Rooms search field')
  const focusSet = await evaluate(() => {
    const input = document.querySelector('.rooms-toolbar input[aria-label="Search rooms"]')
    input?.focus()
    return document.activeElement === input
  })
  assert(focusSet, 'Could not focus the room search field.')
  await key('Tab')
  const focusResult = await evaluate(() => ({
    dialogOpen: Boolean(document.querySelector('.spa-switch-dialog')?.open),
    selectFocused: document.activeElement.matches('.rooms-toolbar select'),
  }))
  assert.equal(focusResult.dialogOpen, false, 'Tab from a text field must not open the Sessions dialog.')
  assert.equal(focusResult.selectFocused, true, 'Tab from the room search should follow the page focus order.')
  checks.push('Tab from a focused input follows page focus order without opening Sessions')

  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 180, deviceScaleFactor: 1, mobile: true })
  await openSwitcher()
  const mobileList = await evaluate(() => {
    const dialog = document.querySelector('.spa-switch-dialog')
    const list = document.querySelector('.spa-switch-deck')
    const frame = document.querySelector('.spa-switch-frame')
    return {
      mobileStack: dialog?.dataset.mobileStack,
      viewport: { width: innerWidth, height: innerHeight },
      dialog: { position: getComputedStyle(dialog).position, height: getComputedStyle(dialog).height, top: getComputedStyle(dialog).top, bottom: getComputedStyle(dialog).bottom },
      frameHeight: frame.getBoundingClientRect().height,
      overflowY: getComputedStyle(list).overflowY,
      clientHeight: list.clientHeight,
      scrollHeight: list.scrollHeight,
      rect: (() => { const r = list.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom } })(),
    }
  })
  assert.equal(mobileList.mobileStack, 'true', 'The narrow touch viewport should use the mobile Sessions list.')
  assert.ok(['auto', 'scroll'].includes(mobileList.overflowY), 'The mobile Sessions list should allow vertical scrolling.')
  assert.ok(mobileList.scrollHeight > mobileList.clientHeight, 'The mobile Sessions list should overflow at this viewport size: ' + JSON.stringify(mobileList))
  const point = { x: (mobileList.rect.left + mobileList.rect.right) / 2, y: (mobileList.rect.top + mobileList.rect.bottom) / 2 }
  for (const [type, y] of [['touchStart', point.y + 42], ['touchMove', point.y - 78]]) {
    await send('Input.dispatchTouchEvent', { type, touchPoints: [{ id: 1, x: point.x, y }] })
  }
  await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await until(() => evaluate(() => document.querySelector('.spa-switch-deck')?.scrollTop > 0), 'mobile Sessions list scroll')
  checks.push('Mobile Sessions list scrolls when it exceeds the viewport')

  assert.deepEqual(runtimeErrors, [], 'Browser runtime exceptions: ' + runtimeErrors.join('\n'))
  console.log(JSON.stringify({ checks, runtimeErrors }, null, 2))
} finally {
  socket?.close()
  edge?.kill()
  server.kill()
  await delay(500)
  const profilePath = resolve(profile)
  const tempRoot = resolve(tmpdir()) + sep
  if (profilePath.startsWith(tempRoot) && basename(profilePath).startsWith('caze-multisession-')) {
    try { rmSync(profilePath, { recursive: true, force: true, maxRetries: 4, retryDelay: 250 }) } catch {}
  }
}
