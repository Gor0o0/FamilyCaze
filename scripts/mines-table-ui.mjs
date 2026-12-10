import assert from 'node:assert/strict'
import {preview} from 'vite'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright-core')
const srv=await preview({preview:{host:'127.0.0.1',port:0},logLevel:'error'})
const base='http://127.0.0.1:'+srv.httpServer.address().port
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']})
const button=(p,name)=>p.getByRole('button',{name,exact:true})
const field=p=>p.getByRole('region',{name:'Поле Mines',exact:true})
const history=p=>p.getByRole('region',{name:'Журнал Mines',exact:true})
try {
  const host=await browser.newPage({viewport:{width:1440,height:900}})
  const guest=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  const compact=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  const errors=[]
  for(const p of [host,guest,compact]){p.setDefaultTimeout(9500);p.on('pageerror',e=>errors.push(String(e)))}
  await host.goto(base+'/games/mines')
  await host.getByRole('link',{name:'Create room',exact:true}).click()
  await button(host,'Create Mines room').click()
  await host.waitForURL(/\/rooms\/live\//)
  const endpoint=base+'/api/game-rooms/'+new URL(host.url()).pathname.split('/').pop()
  const get=async p=>{const r=await p.request.get(endpoint);assert.ok(r.ok());return r.json()}
  await guest.goto(host.url())
  await button(guest,'Watch room').click()
  const save=host.getByRole('button',{name:/^Сохранить очки/})
  assert.equal(await save.isDisabled(),true)
  await button(field(host),'Клетка A1 · закрыта').click()
  await button(field(guest),'Клетка A1 · открыта, безопасно').waitFor()
  assert.equal(await button(field(guest),'Клетка A2 · закрыта').isDisabled(),true)
  const open=(await get(guest)).state
  assert.deepEqual(open.opened,[0])
  assert.equal(open.visibleMines,undefined)
  assert.equal(open.score,0)
  if(process.env.MINES_SHOTS){
    await field(host).locator('[data-state=safe] svg').evaluate(async e=>{await Promise.all(e.getAnimations().map(a=>a.finished))})
    await host.screenshot({path:process.env.MINES_SHOTS+'/mines-active-pc.png'})
  }
  await save.click()
  await button(host,'Новое поле').waitFor()
  const saved=(await get(host)).state
  assert.equal(saved.score,1)
  assert.equal(saved.visibleMines,undefined)
  assert.equal(saved.banked,true)
  await history(guest).getByText('Очки сохранены',{exact:true}).waitFor()

  let lost
  for(let tries=0;tries<3&&!lost;tries++){
    await button(host,'Новое поле').click()
    await button(field(host),'Клетка A1 · закрыта').waitFor()
    for(const row of 'ABCDE'){
      for(let col=1;col<=5;col++){
        const cell=button(field(host),'Клетка '+row+col+' · закрыта')
        await cell.click()
        const current=(await get(host)).state
        if(current.hit!==null){lost=current;break}
        if(current.finished)break
        assert.equal(current.visibleMines,undefined)
      }
      if(lost||await button(host,'Новое поле').count())break
    }
  }
  assert.ok(lost)
  assert.equal(lost.history[0].points,0)
  assert.equal(lost.visibleMines.length,3)
  assert.ok(lost.visibleMines.includes(lost.hit))
  await history(guest).getByText('Подрыв',{exact:true}).waitFor()
  assert.equal(await field(guest).locator('[data-state=mine]').count(),2)
  assert.equal(await field(guest).locator('[data-state=hit]').evaluate(el=>getComputedStyle(el).opacity),'1')
  await guest.reload()
  await history(guest).getByText('Подрыв',{exact:true}).waitFor()
  assert.deepEqual((await get(guest)).state,lost)
  if(process.env.MINES_SHOTS)await host.screenshot({path:process.env.MINES_SHOTS+'/mines-result-pc.png'})
  await button(host,'Новое поле').click()
  await button(field(host),'Клетка A1 · закрыта').waitFor()
  assert.equal((await get(host)).state.visibleMines,undefined)
  assert.equal(await field(host).locator('[data-state=closed]').count(),25)
  await button(guest,'Реплики').click()
  await button(guest.getByRole('group',{name:'Реплики и реакции',exact:true}),'Аплодисменты').click()
  await compact.goto(host.url())
  await field(compact).waitFor()
  for(const p of [host,guest,compact])assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.documentElement.scrollHeight<=innerHeight+1))
  assert.deepEqual(errors,[])
  console.log('Mines: safe first cell, bank score, reveal only after a hit, reset and watcher on PC/mobile.')
}finally{
  await browser.close()
  await new Promise(resolve=>srv.httpServer.close(resolve))
}
