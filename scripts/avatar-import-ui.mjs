import assert from 'node:assert/strict'
import {preview} from 'vite'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright-core')
const srv=await preview({preview:{host:'127.0.0.1',port:0},logLevel:'error'})
const base='http://127.0.0.1:'+srv.httpServer.address().port
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']})
try{
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  await page.goto(base+'/inventory?tab=characters')
  const choice=page.getByRole('group',{name:'Choose your character'})
  const options=choice.getByRole('button',{name:/^Portrait \d\d$/})
  await options.nth(8).waitFor()
  assert.equal(await options.count(),9)
  await page.waitForFunction(()=>[...document.querySelectorAll('.character-choice img')].every(i=>i.complete&&i.naturalWidth>0))
  const selected=options.first()
  await selected.click()
  assert.equal(await selected.getAttribute('aria-pressed'),'true')
  await page.getByRole('link',{name:'View profile',exact:true}).click()
  const src='/assets/avatars/jpwein/jpwein-01.webp'
  await page.locator('.profile-avatar img[src="'+src+'"]').waitFor()
  await page.reload()
  await page.locator('.profile-avatar img[src="'+src+'"]').waitFor()
  await page.goto(base+'/games/blackjack')
  await page.getByRole('link',{name:'Create room',exact:true}).click()
  const modal=page.getByRole('dialog',{name:'Create Blackjack room'})
  await modal.getByLabel('Seats',{exact:true}).selectOption('5')
  for(let i=1;i<=4;i++){
    await modal.getByRole('button',{name:'Добавить бота',exact:true}).click()
    await modal.getByLabel('Сложность бота '+i,{exact:true}).selectOption('expert')
  }
  await modal.getByRole('button',{name:'Create Blackjack room',exact:true}).click()
  await page.locator('.bj-arc-seat[data-own=true] img[src="'+src+'"]').waitFor()
  const path=base+'/api/game-rooms/'+new URL(page.url()).pathname.split('/').pop()
  const read=async()=>await (await page.request.get(path)).json()
  const created=await read()
  assert.equal(created.seats.filter(s=>s?.botLevel==='expert').length,4)
  const controls=page.locator('.bj-live-dock')
  await controls.getByRole('button',{name:'Deal hand',exact:true}).click()
  const result=await (async()=>{
    const stop=Date.now()+65000
    while(Date.now()<stop){
      const view=await read(),state=view.state
      if(state?.done)return view
      if(state?.stage==='player'&&state.turn===view.seat)await controls.getByRole('button',{name:'Stand',exact:true}).click()
      await page.waitForTimeout(200)
    }
    throw new Error('paced game never settled')
  })()
  assert.equal(result.serial,1)
  assert.equal(result.state.players.filter(p=>p?.outcome).length,5)
  assert.ok(result.state.nextDealAt>result.serverNow)
  await controls.getByLabel('До следующей раздачи').waitFor()
  assert.equal(await controls.getByRole('button',{name:'Deal hand',exact:true}).count(),0)
  await page.waitForFunction(()=>document.querySelector('.spect-stage-top .spect-tag')?.textContent?.includes(' · 2'))
  assert.equal((await read()).id,created.id)
  console.log('PASS nine portraits loaded; equipped avatar persists from Inventory to Profile and real blackjack; four Expert bots, first deal and automatic next hand')
}finally{await browser.close();await srv.close()}
