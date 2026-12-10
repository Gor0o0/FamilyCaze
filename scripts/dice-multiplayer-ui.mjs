import assert from 'node:assert/strict'
import {preview} from 'vite'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright-core')
const srv=await preview({preview:{host:'127.0.0.1',port:0},logLevel:'error'})
const base='http://127.0.0.1:'+srv.httpServer.address().port
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']})
const button=(p,name)=>p.getByRole('button',{name,exact:true})
const consoleFor=p=>p.getByRole('region',{name:'Управление Dice',exact:true})
try {
  const host=await browser.newPage({viewport:{width:1440,height:900}})
  const guest=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  const viewer=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true})
  const errors=[]
  for(const p of [host,guest,viewer]){p.setDefaultTimeout(22000);p.on('pageerror',e=>errors.push(String(e)))}
  await host.goto(base+'/games/dice')
  await host.getByRole('link',{name:'Create room',exact:true}).click()
  const setup=host.getByRole('region',{name:'Dice room setup',exact:true})
  await setup.getByText('1 player · spectators',{exact:true}).waitFor()
  await host.getByRole('combobox',{name:'Seats',exact:true}).selectOption('2')
  await setup.getByText('Мест: 2 · общий бросок',{exact:true}).waitFor()
  await button(host,'Create Dice room').click()
  await host.waitForURL(/\/rooms\/live\//)
  const endpoint=base+'/api/game-rooms/'+new URL(host.url()).pathname.split('/').pop()
  const get=async p=>(await (await p.request.get(endpoint)).json())
  await Promise.all([guest.goto(host.url()),viewer.goto(host.url())])
  await button(guest,'Join as player').click()
  await button(viewer,'Watch room').click()
  assert.equal(await button(viewer,'Поставить 1 очко').count(),0)
  async function stake(page,pick) {
    await button(page,pick).click()
    await button(page,'Поставить 1 очко').click()
    await consoleFor(page).getByText(/^Ставка принята:/).waitFor()
  }
  async function round(n) {
    await consoleFor(host).getByText('РАУНД '+n+' · ИТОГИ',{exact:true}).waitFor()
    const [a,b,c]=await Promise.all([get(host),get(guest),get(viewer)])
    assert.equal(a.session.completed,n)
    assert.deepEqual(a.state.dice,b.state.dice)
    assert.deepEqual(b.state.dice,c.state.dice)
    assert.equal(c.state.multiplayer.lastResult,undefined)
    assert.equal(await button(host,'Поставить 1 очко').count(),0)
    return [a.state.multiplayer.lastResult,b.state.multiplayer.lastResult]
  }
  await Promise.all([stake(host,'Меньше 7 +1 очк.'),stake(guest,'Больше 7 +1 очк.')])
  assert.equal((await get(viewer)).state.multiplayer.placed.length,2)
  const first=await round(1)
  assert.ok(first.some(r=>r.delta===-1))
  if(process.env.DICE_SHOTS){await host.locator('.dice-room-pair').evaluate(async e=>{await Promise.all(e.getAnimations({subtree:true}).map(a=>a.finished))});await host.screenshot({path:process.env.DICE_SHOTS+'/dice-multiplayer-pc.png'})}
  await consoleFor(host).getByText('РАУНД 2 · ПРИЁМ СТАВОК',{exact:true}).waitFor()
  await Promise.all([stake(host,'Ровно 7 +3 очк.'),stake(guest,'Больше 7 +1 очк.')])
  const second=await round(2)
  await guest.reload()
  const after=await get(guest)
  assert.equal(after.state.score,first[1].delta+second[1].delta)
  assert.equal(after.state.history.length,2)
  for(const p of [host,guest,viewer])assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.documentElement.scrollHeight<=innerHeight+1))
  assert.deepEqual(errors,[])
  console.log('Dice multiplayer: two automatic throws, shared dice, individual stakes and scoring, PC/mobile and spectator.')
}finally{
  await browser.close()
  await new Promise(resolve=>srv.httpServer.close(resolve))
}
