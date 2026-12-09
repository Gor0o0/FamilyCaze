import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright-core')
const dir=await mkdtemp(join(tmpdir(),'caze-accounts-'))
let server, browser, base
async function start(){
  server=spawn(process.execPath,['server/start.mjs'],{env:{...process.env,PORT:'0',ROOM_STATE_DIR:dir,CAZE_ACCOUNTS:'true'},stdio:['ignore','pipe','inherit']})
  base=await new Promise((resolve,reject)=>{
    server.once('error',reject);server.once('exit',code=>reject(new Error('Server exited: '+code)))
    server.stdout.on('data',chunk=>{
      const match=String(chunk).match(/listening at (http:\/\/127\.0\.0\.1:\d+)/)
      if(match)resolve(match[1])
    })
  })
}
async function stop(){if(server?.exitCode===null){const exited=once(server,'exit');server.kill();await exited}}
const pass='FakeTestOnly_2026'
const press=(p,name)=>p.getByRole('button',{name,exact:true}).click()
const names=(p,name)=>p.locator('[name="'+name+'"]')
const login=async(p,user,password)=>{
  await names(p,'username').fill(user)
  await names(p,'password').fill(password)
  await press(p,'Войти')
}
const signup=async(p,user)=>{
  await names(p,'username').fill(user);await names(p,'password').fill(pass);await names(p,'confirm').fill(pass);await press(p,'Создать аккаунт')
}
try{
  await start()
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']})
  const owner=await browser.newContext({viewport:{width:1440,height:900}})
  const mobile=await browser.newContext({viewport:{width:320,height:568},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  const a=await owner.newPage(), b=await mobile.newPage()
  for(const page of [a,b]){page.setDefaultTimeout(7500);page.on('response',r=>{if(r.request().method()==='POST' && /\/(login|register|logout)$/.test(r.url()))console.log(new URL(r.url()).pathname,r.status())})}
  const shots=process.env.ACCOUNT_SHOTS
  assert.equal((await owner.request.post(base+'/api/game-rooms/identity',{data:{}})).status(),401)
  const closed=await owner.request.get(base+'/index.html',{maxRedirects:0})
  assert.equal(closed.status(),303)
  await a.goto(base+'/rooms')
  assert.equal(new URL(a.url()).pathname,'/login')
  assert.equal(new URL(a.url()).searchParams.get('next'),'/rooms')
  assert.equal(await a.locator('body').getAttribute('class'),'login')
  assert.equal(await a.getByText('Тестовый сервер.',{exact:false}).isVisible(),process.env.CAZE_DATA_MODE==='temporary')
  if(shots)await a.screenshot({path:join(shots,'Caze-Login-PC.png'),animations:'disabled'})
  await a.getByRole('link',{name:'Зарегистрироваться',exact:true}).click()
  assert.equal(new URL(a.url()).pathname,'/register')
  assert.equal(await a.locator('body').getAttribute('class'),'register')
  if(shots)await a.screenshot({path:join(shots,'Caze-Register-PC.png'),animations:'disabled'})
  await signup(a,'AlphaGoro')
  await a.waitForURL(base+'/rooms')
  const id=await (await owner.request.post(base+'/api/game-rooms/identity',{data:{}})).json()
  const created=await owner.request.post(base+'/api/game-rooms',{data:{game:'poker',name:'Accounts QA',capacity:2,rule:'holdem',visibility:'private'}})
  assert.equal(created.status(),201)
  const room=await created.json()
  assert.equal(room.host,'AlphaGoro')
  await b.goto(base+'/rooms/invite/'+room.id+'/'+room.inviteKey)
  assert.equal(new URL(b.url()).pathname,'/login')
  await b.getByRole('link',{name:'Зарегистрироваться',exact:true}).click()
  assert.equal(await b.getByText('Тестовый сервер.',{exact:false}).isVisible(),process.env.CAZE_DATA_MODE==='temporary')
  assert.equal(await b.locator('.city i').first().evaluate(e=>getComputedStyle(e,'::before').animationName),'none')
  assert.equal(await b.evaluate(()=>document.documentElement.scrollWidth===window.innerWidth&&document.documentElement.scrollHeight<=window.innerHeight),true)
  if(shots)await b.screenshot({path:join(shots,'Caze-Register-Mobile.png'),animations:'disabled'})
  await signup(b,'ALPHAGORO')
  await b.getByRole('alert').getByText('Это имя уже занято.').waitFor()
  await signup(b,'AlphaGuest')
  await b.getByRole('button',{name:'Join as player',exact:true}).click()
  await b.getByRole('button',{name:'Ready',exact:true}).waitFor()
  assert.equal((await (await mobile.request.get(base+'/api/game-rooms/'+room.id)).json()).seats[1].name,'AlphaGuest')
  await a.goto(base+'/account')
  await press(a,'Выйти')
  await a.waitForURL(base+'/login')
  assert.equal((await owner.request.post(base+'/api/game-rooms/identity',{data:{}})).status(),401)
  await login(a,'AlphaGoro','wrong-pass')
  await a.getByRole('alert').getByText('Неверное имя пользователя или пароль.').waitFor()
  await stop();await start()
  await a.goto(base+'/login?next=%2Frooms%2Flive%2F'+room.id)
  await login(a,'alphagoro',pass)
  await a.waitForURL(base+'/rooms/live/'+room.id)
  await a.getByRole('heading',{name:'Accounts QA',exact:true}).waitFor()
  assert.equal((await (await owner.request.post(base+'/api/game-rooms/identity',{data:{}})).json()).id,id.id)
  assert.equal((await (await owner.request.get(base+'/api/game-rooms/'+room.id)).json()).role,'owner')
  console.log('PASS login and registration at separate URLs; app/API protected; duplicate and incorrect login rejected; invite preserved; two accounts in same room; logout and restart restore identity')
}finally{await browser?.close();await stop();await rm(dir,{recursive:true,force:true})}
