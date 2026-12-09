import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'

const {chromium} = await import(process.env.PLAYWRIGHT_MODULE || 'playwright-core')
const directory = await mkdtemp(tmpdir()+'/caze-mailbox-ui-')
const server = spawn(process.execPath, ['server/start.mjs'], {
  env: {...process.env, PORT: '0', CAZE_ACCOUNTS: 'false', ROOM_STATE_DIR: directory},
})
let browser
try {
  let origin
  const lines = createInterface({input: server.stdout})
  for await (const line of lines) {
    origin = line.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0]
    if (origin) break
  }
  assert.ok(origin, 'local server must start')
  browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args:['--no-sandbox']})
  const errors = []
  const btn = (page, name) => page.getByRole('button', {name, exact: typeof name === 'string'})
  const rows = page => page.locator('.mail-list-row')
  const folder = (page, name) => page.getByRole('group',{name:'Mailbox folders'}).getByRole('button',{name,exact:true}).click()
  const title = page => page.locator('#message-details [role=heading]').innerText()
  async function checkBounds(page) {
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 &&
      document.documentElement.scrollHeight <= innerHeight + 1), 'mailbox must fit the viewport')
  }

  const page = await browser.newPage({viewport:{width:1920,height:1080}})
  page.on('pageerror',error=>errors.push(String(error)))
  await page.goto(origin+'/mailbox')
  await rows(page).first().waitFor()
  assert.equal(await rows(page).count(),4)
  assert.equal(await title(page),'Daily Reward')
  await btn(page,'Inbox (3)').waitFor()
  assert.ok(await btn(page,'Previous page').isDisabled())
  await btn(page,'Next page').click()
  assert.equal(await rows(page).count(),4)
  assert.equal(await title(page),'Game Update v0.9.2')
  assert.ok(await btn(page,'Next page').isDisabled())
  await btn(page,'Previous page').click()
  await btn(page,'Inbox (3)').waitFor()
  await checkBounds(page)

  await folder(page,'Rewards')
  await btn(page,'Inbox (3)').waitFor()
  await btn(page,/^Daily Reward/).focus()
  await page.keyboard.press('Enter')
  await btn(page,'Inbox (2)').waitFor()
  assert.equal(await page.locator('.mail-unread-dot').count(),1)
  const archiveSelected = () => page.locator('#message-details').getByRole('button',{name:'Archive',exact:true}).click()
  await archiveSelected()
  assert.equal(await title(page),'Battle Pass Progress')
  assert.equal(await rows(page).count(),2)
  await archiveSelected()
  await btn(page,'Inbox (1)').waitFor()
  await folder(page,'Archive')
  assert.equal(await title(page),'Daily Reward')
  await btn(page,'Restore').click()
  assert.equal(await title(page),'Battle Pass Progress')
  assert.equal(await page.locator('.mail-unread-dot').count(),1)
  await btn(page,'Restore').click()
  await btn(page,'Inbox (2)').waitFor()
  await folder(page,'Inbox (2)')
  await btn(page,'Next page').click()
  for (let i=0;i<4;i++) await page.locator('#message-details').getByRole('button',{name:'Archive',exact:true}).click()
  assert.equal(await page.locator('.mail-pagination b').innerText(),'1 / 1')
  assert.ok(await btn(page,'Next page').isDisabled())
  assert.equal(await rows(page).count(),4)
  await btn(page,'Inbox (2)').waitFor()

  await folder(page,'Archive')
  assert.equal(await rows(page).count(),4)
  await btn(page,'Inbox (2)').waitFor()
  await page.reload()
  await btn(page,'Inbox (2)').waitFor()
  await folder(page,'Rewards')
  assert.equal(await rows(page).count(),3)
  assert.equal(await rows(page).filter({hasText:'Daily Reward'}).locator('.mail-unread-dot').count(),0)
  await folder(page,'Archive')
  assert.equal(await rows(page).count(),4)
  await folder(page,'Invites')
  await page.getByText('No messages in this folder.').waitFor()
  assert.equal(await title(page),'Message details')
  assert.ok(await btn(page,'Previous page').isDisabled() && await btn(page,'Next page').isDisabled())

  const mobile = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  mobile.on('pageerror',error=>errors.push(String(error)))
  await mobile.goto(origin+'/mailbox')
  await btn(mobile,'Next page').tap()
  assert.equal(await rows(mobile).count(),4)
  assert.equal(await mobile.locator('[data-compact-route=mailbox]').getAttribute('data-compact-view'),'0')
  await btn(mobile,'Previous page').tap()
  await btn(mobile,'Inbox (3)').waitFor()
  await btn(mobile,/^Daily Reward/).tap()
  await mobile.locator('#message-details').waitFor()
  assert.equal(await title(mobile),'Daily Reward')
  assert.equal(await mobile.locator('[data-compact-route=mailbox]').getAttribute('data-compact-view'),'1')
  await checkBounds(mobile)
  if (process.env.MAILBOX_SHOTS) {
    await folder(page,'Inbox (2)')
    await page.screenshot({path:process.env.MAILBOX_SHOTS+'/mailbox-pc.png'})
    await mobile.screenshot({path:process.env.MAILBOX_SHOTS+'/mailbox-mobile.png'})
  }
  assert.deepEqual(errors,[])
  console.log('Mailbox: PC and mobile pagination, keyboard read, archive, restore, persistence, empty folders and bounds passed.')
} finally {
  await browser?.close()
  server.kill()
  if(server.exitCode === null && server.signalCode === null) await once(server,'exit')
  await rm(directory,{recursive:true,force:true})
}
