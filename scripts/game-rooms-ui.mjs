// Run against a fresh local npm run preview. A Playwright installation and Chromium are required.
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
if(process.env.ROOM_SCREENSHOTS)await mkdir(process.env.ROOM_SCREENSHOTS,{recursive:true})
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE || 'playwright-core')
const {preview}=await import('vite')
const server=await preview({preview:{host:'127.0.0.1',port:0},logLevel:'error'})
const origin='http://127.0.0.1:'+server.httpServer.address().port
assert.ok(['127.0.0.1','localhost','[::1]'].includes(new URL(origin).hostname))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',headless:true,args:['--no-sandbox']})
const errors=[]
async function open(mobile=false){
  const context=await browser.newContext(mobile?{viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true}:{viewport:{width:1440,height:900}})
  const page=await context.newPage()
  page.setDefaultTimeout(9000)
  page.on('pageerror',e=>errors.push(String(e)))
  return page
}
const button=(p,name)=>p.getByRole('button',{name,exact:true})
const click=(p,name)=>button(p,name).click()
const state=async(p,id)=>(await p.request.get(origin+'/api/game-rooms/'+id)).json()
const snapshot=async(p,name)=>{if(process.env.ROOM_SCREENSHOTS)await p.screenshot({path:process.env.ROOM_SCREENSHOTS+'/'+name+'.png'})}
try {
  const host=await open(), guest=await open(true), viewer=await open()
  await host.goto(origin+'/profile')
  await host.getByRole('link',{name:'Game Rooms',exact:true}).click()
  await host.getByText('No matching rooms.').waitFor()
  await host.getByLabel('Room name',{exact:true}).fill('Evening table')
  await host.getByLabel('Seats',{exact:true}).selectOption('2')
  await click(host,'Create table')
  await host.getByRole('heading',{name:'Evening table'}).waitFor()
  const id=new URL(host.url()).pathname.split('/').pop()
  const invite=await host.getByLabel('Invitation link').inputValue()
  await guest.goto(origin+'/rooms')
  await guest.getByRole('link',{name:'Visit'}).click()
  await click(guest,'Join as player')
  await click(guest,'Ready')
  await viewer.goto(invite)
  await click(viewer,'Watch room')
  await click(host,'Deal hand')
  await host.getByLabel('Your private cards').waitFor()
  await guest.getByLabel('Your private cards').waitFor()
  await snapshot(host,'desktop-poker')
  await snapshot(guest,'phone-poker')
  const [h,g,v]=await Promise.all([host,guest,viewer].map(p=>state(p,id)))
  const cards=h.hand.ownCards.concat(g.hand.ownCards)
  assert.equal(new Set(cards).size,4)
  assert.deepEqual(v.hand.ownCards,[])
  for(const [data,hidden] of [[v,cards],[h,g.hand.ownCards],[g,h.hand.ownCards]]){
    const raw=JSON.stringify(data)
    for(const card of hidden)assert.ok(!raw.includes(JSON.stringify(card)))
    assert.deepEqual(data.hand.board,[])
    assert.ok(!raw.includes('"deck"'))
  }
  await host.reload()
  await host.getByLabel('Your private cards').waitFor()
  const resumed=await state(host,id)
  assert.equal(resumed.id,id)
  assert.equal(resumed.seats[resumed.seat].id,h.owner)
  assert.deepEqual(resumed.hand.ownCards,h.hand.ownCards)
  await guest.reload()
  await guest.getByLabel('Your private cards').waitFor()
  const again=await state(guest,id)
  assert.equal(again.seats[again.seat].id,g.seats[g.seat].id)
  assert.deepEqual(again.hand.ownCards,g.hand.ownCards)
  await click(viewer,'Join queue')
  await click(viewer,'👏')
  await host.getByText(/Player \d+ 👏/).waitFor()
  await host.getByRole('button',{name:/^Call /}).click()
  await click(guest,'Check')
  await host.getByText('Флоп',{exact:true}).waitFor()
  await click(guest,'Leave after hand')
  await viewer.getByRole('button',{name:'Take seat'}).waitFor()
  await click(viewer,'Take seat')
  await click(viewer,'Ready')
  assert.equal((await state(viewer,id)).role,'player')
  await click(host,'Close room')
  await host.getByText('No matching rooms.').waitFor()
  await click(host,'History')
  await host.getByText('Closed',{exact:true}).waitFor()
  assert.deepEqual(errors,[])
  console.log('PASS desktop host, mobile player, independent spectator, private responses, reconnect, actual moves, reaction, queue, leave, history')
  const fourth=await open(), ids=[]
  const create=async(game,name,device=host)=>{
    await device.goto(origin+'/rooms')
    if(!await device.getByLabel('Room game').isVisible())await device.locator('.rooms-hero').getByRole('button',{name:'Create Room'}).click()
    await device.getByLabel('Room game').selectOption(game)
    if(name==='Omaha session')await device.getByLabel('Poker rules').selectOption('omaha')
    await device.getByLabel('Room name',{exact:true}).fill(name)
    await click(device,'Create table')
    await device.getByRole('heading',{name,exact:true}).waitFor()
    return new URL(device.url()).pathname.split('/').pop()
  }
  for(const [game,action] of Object.entries({dice:'Roll dice',slots:'Spin reels',mines:'Cell 1','wheel-of-fortune':'Spin wheel'})){
    const room=await create(game,game+' online')
    ids.push(room)
    await viewer.goto(await host.getByLabel('Invitation link').inputValue())
    await click(viewer,'Watch room')
    assert.ok(await button(viewer,action).count()===0 || await button(viewer,action).isDisabled())
    await click(host,action)
    await viewer.waitForFunction(expected=>document.querySelector('.network-log li')?.textContent.includes('#1')||(expected==='mines' && document.querySelector('[aria-label="Cell 1"]')?.dataset.open==='true'),game)
  }
  for(const game of ['blackjack','mahjong']){
    const room=await create(game,game+' online')
    ids.push(room)
    const otherPlayers=game==='mahjong'?[guest,viewer,fourth]:[guest]
    for(const page of otherPlayers){
      await page.goto(await host.getByLabel('Invitation link').inputValue())
      await click(page,'Join as player')
      await click(page,'Ready')
    }
    await host.waitForFunction(expected=>Array.from(document.querySelectorAll('.network-roster .spect-tag')).filter(n=>n.textContent.includes('✓')).length===expected,otherPlayers.length)
    const [deal]=await Promise.all([host.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith(room)),click(host,game==='mahjong'?'Deal tiles':'Deal hand')])
    assert.equal(deal.status(),200,await deal.text())
    if(game==='mahjong'){
      await click(host,'Discard tile 1')
      await guest.getByRole('button',{name:/Discard tile|Pass/}).first().waitFor()
      await guest.waitForFunction(()=>document.querySelector('button[aria-label="Discard tile 1"]:not(:disabled)')||Array.from(document.querySelectorAll('button')).some(b=>b.textContent==='Pass'))
      if(await button(guest,'Pass').isVisible())await click(guest,'Pass')
      else await click(guest,'Discard tile 1')
    }else{
      for(let n=0;n<5;n++){
        const v=await state(host,room)
        if(v.phase==='result')break
        if(!v.state){await new Promise(r=>setTimeout(r,150));continue}
        const actor=v.state.turn===0?host:guest
        const [stand]=await Promise.all([actor.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith(room)),click(actor,'Stand')])
        assert.equal(stand.status(),200,await stand.text())
      }
      assert.equal((await state(host,room)).phase,'result')
    }
  }
  for(const game of ['roulette','crash']){
    const room=await create(game,game+' online')
    ids.push(room)
    await guest.goto(await host.getByLabel('Invitation link').inputValue())
    await click(guest,'Watch room')
    await click(guest,'Register for next round')
    await click(guest,'Cancel registration')
    await click(guest,'Register for next round')
    await guest.getByRole('button',{name:'Cancel registration'}).waitFor()
  }
  ids.push(await create('poker','Omaha session'))
  ids.push(await create('poker','Tenth session'))
  const switcher=host.getByRole('dialog',{name:'Session Switcher'})
  await host.getByRole('button',{name:'Sessions (10)'}).click()
  assert.equal(await switcher.locator('.spa-window').count(),10)
  await switcher.getByRole('button',{name:/dice online/}).click()
  await host.getByRole('heading',{name:'dice online'}).waitFor()
  await host.setViewportSize({width:390,height:844})
  await host.getByRole('button',{name:'Открыть активные сессии'}).click()
  assert.equal(await switcher.locator('.spa-window').count(),10)
  await switcher.getByRole('button',{name:/Omaha session/}).click()
  await host.getByRole('heading',{name:'Omaha session'}).waitFor()
  await host.setViewportSize({width:1440,height:900})
  await host.goto(origin+'/rooms')
  await host.getByText('Ten active sessions. Close one to create a table.').waitFor()
  assert.ok(await button(host,'Create table').isDisabled())
  await guest.goto(origin+'/rooms/practice')
  await guest.getByRole('button',{name:/Poker · configurable bots/}).click()
  await click(guest,'Создать комнату')
  await click(guest,'Начать партию')
  await guest.locator('.poker-private').waitFor()
  assert.deepEqual(errors,[])
  console.log('PASS 8 additional game UIs, shared solo results, human Mahjong moves, Blackjack settlement, timed registration, 10-session switcher, mobile Poker practice with bot')
}finally{await browser.close();await server.close()}
