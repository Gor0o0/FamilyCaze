import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {once} from 'node:events'
const directory=await mkdtemp(tmpdir()+'/caze-progress-ui-')
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright-core')
const server=spawn(process.execPath,['server/start.mjs'],{env:{...process.env,PORT:'0',ROOM_STATE_DIR:directory,CAZE_ACCOUNTS:'true'}})
let origin
for await(const chunk of server.stdout){origin=chunk.toString().match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];if(origin)break}
assert.ok(origin,'Server failed to start')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']})
const errors=[]
async function context(width,height,register){
  const c=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'})
  const password='temporary synthetic test password'
  const response=await c.request.post(origin+(register?'/register':'/login'),{headers:{origin},maxRedirects:0,form:{username:'PassTester',password,confirm:password}})
  assert.equal(response.status(),303)
  const p=await c.newPage()
  p.on('pageerror',e=>errors.push(String(e)))
  return p
}
async function sizeCheck(p){
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.documentElement.scrollHeight<=innerHeight+1))
  assert.ok(await p.locator('.progress-inner').evaluate(e=>e.scrollWidth<=e.clientWidth+1&&e.clientHeight>0))
}
try{
  const p=await context(1440,900,true)
  await p.goto(origin+'/tasks')
  const rows=()=>p.locator('.progress-tasks li')
  await p.getByRole('button',{name:'Check in',exact:true}).click()
  await p.getByText('1 / 5 completed · 100 Battle Pass XP earned').waitFor()
  await Promise.all([
    p.waitForResponse(r=>r.url().endsWith('/api/progression')&&r.request().method()==='POST'&&r.request().postDataJSON().id==='shop'&&r.ok()),
    rows().last().getByRole('link',{name:'Open'}).click(),
  ])
  await p.goBack()
  await rows().last().getByRole('button',{name:'Complete'}).click()
  await p.getByText('2 / 5 completed · 400 Battle Pass XP earned').waitFor()
  await sizeCheck(p)
  if(process.env.PROGRESS_SHOTS)await p.screenshot({path:process.env.PROGRESS_SHOTS+'/tasks-pc.png'})
  await p.getByRole('link',{name:'Battle Pass',exact:true}).last().click()
  await p.getByText('400 XP total',{exact:true}).waitFor()
  await p.locator('.progress-rewards li').first().getByRole('button',{name:'Claim'}).click()
  await p.getByText('1 / 5 badges collected').waitFor()
  await p.reload()
  await p.getByText('1 / 5 badges collected').waitFor()
  await sizeCheck(p)
  if(process.env.PROGRESS_SHOTS)await p.screenshot({path:process.env.PROGRESS_SHOTS+'/pass-pc.png'})
  for(const [w,h] of [[390,844],[320,568],[844,390]]){
    const m=await context(w,h,false)
    await m.goto(origin+'/battle-pass')
    await m.getByText('400 XP total',{exact:true}).waitFor()
    await m.getByText('1 / 5 badges collected').waitFor()
    await sizeCheck(m)
    await m.goto(origin+'/tasks')
    await m.getByText('2 / 5 completed · 400 Battle Pass XP earned').waitFor()
    await sizeCheck(m)
    await m.context().close()
  }
  assert.deepEqual(errors,[])
  console.log('Progression verified on desktop, mobile, reload and second session.')
}finally{
  await browser.close()
  server.kill()
  if(server.exitCode===null)await once(server,'exit')
  await rm(directory,{recursive:true,force:true})
}
