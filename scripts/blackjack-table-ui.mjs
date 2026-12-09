import assert from 'node:assert/strict'
import {join} from 'node:path'
import {preview} from 'vite'
import {cardTotal} from '../src/features/spectator-alpha/blackjack.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright-core')
const srv=await preview({preview:{host:'127.0.0.1',port:0},logLevel:'error'})
const base='http://127.0.0.1:'+srv.httpServer.address().port
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']})
const errors=[]
async function open(width,height){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'})
  page.setDefaultTimeout(7500)
  page.on('pageerror',e=>errors.push(String(e)))
  return page
}
const btn=(page,name)=>page.getByRole('button',{name,exact:true})
const dock=page=>page.locator('.bj-live-dock')
const click=(page,name)=>btn(page,name).click()
const shot=async(page,name)=>{if(process.env.BLACKJACK_SHOTS)await page.screenshot({path:join(process.env.BLACKJACK_SHOTS,name+'.png'),animations:'disabled'})}
try{
  const host=await open(1440,900),guest=await open(390,844),third=await open(900,760),spectator=await open(1080,768)
  for(const [page,character] of [[host,'goro-rey'],[guest,'velvet'],[third,'milo']]){
    await page.addInitScript(id=>localStorage.setItem('caze-equipped-character-v1',id),character)
  }
  await host.goto(base+'/games/blackjack')
  await host.getByRole('link',{name:'Create room',exact:true}).click()
  const modal=host.getByRole('dialog',{name:'Create Blackjack room'})
  const seatPicker=modal.getByLabel('Seats',{exact:true})
  await seatPicker.waitFor()
  assert.deepEqual(await seatPicker.locator('option').evaluateAll(options=>options.map(o=>o.value)),['1','2','3','4','5'])
  await seatPicker.selectOption('5')
  for(let n=0;n<2;n++)await click(modal,'Добавить бота')
  await click(modal,'Create Blackjack room')
  const settings=host.getByRole('region',{name:'Настройки комнаты'})
  const tableButton=settings.getByRole('button',{name:/^Table · \d+ watching/})
  assert.equal(await host.getByLabel('Blackjack board',{exact:true}).getByRole('button',{name:/^Table · /}).count(),0)
  await tableButton.click()
  const invite=await host.getByLabel('Invitation link').inputValue()
  await host.keyboard.press('Escape')
  assert.equal(await host.getByLabel('Invitation link').count(),0)

  const endpoint=base+'/api/game-rooms/'+new URL(host.url()).pathname.split('/').pop()
  const view=async page=>(await page.request.get(endpoint)).json()
  const move=async(page,name)=>{
    const [response]=await Promise.all([
      page.waitForResponse(res=>res.url()===endpoint && res.request().method()==='POST'),
      click(dock(page),name),
    ])
    assert.equal(response.status(),200,await response.text())
    return response.json()
  }
  for(const page of [guest,third,spectator])await page.goto(invite)
  for(const page of [guest,third]){await click(page,'Join as player');await click(page,'Ready')}
  await click(spectator,'Watch room')
  await spectator.waitForURL(/\/rooms\/live\//)
  await tableButton.filter({hasText:'1 watching'}).waitFor()
  assert.equal(await host.locator('.spect-side').getByRole('button',{name:'Deal hand',exact:true}).count(),0)
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
  const humanActors=[host,null,null,guest,third]
  async function waitForRoom(predicate,timeout=40000){
    const until=Date.now()+timeout
    do{
      const latest=await view(host)
      if(predicate(latest))return latest
      await wait(180)
    }while(Date.now()<until)
    throw new Error('Timed out waiting for the paced blackjack room')
  }
  await btn(dock(host),'Deal hand').and(host.locator(':enabled')).waitFor()
  const opened=await move(host,'Deal hand')
  assert.equal(opened.state.stage,'dealing')
  for(let i=0;i<14;i++){
    const latest=await waitForRoom(r=>r.state.stage==='player'&&humanActors[r.state.turn]||r.phase==='result')
    if(latest.state.turn===0)break
    if(latest.phase==='result')await waitForRoom(r=>r.state.round>latest.state.round)
    else await move(humanActors[latest.state.turn],'Stand')
  }
  await btn(dock(host),'Hit').waitFor()
  const before=await view(host)
  assert.equal(await host.getByLabel('Твои очки',{exact:true}).textContent(),String(cardTotal(before.state.ownCards)))
  assert.equal(await host.getByLabel('Очки дилера',{exact:true}).textContent(),cardTotal(before.state.dealer)+' + ?')
  assert.equal(await host.locator('.bj-arc-seat').count(),5)
  const y=await host.locator('.bj-arc-seat').evaluateAll(seats=>seats.map(s=>s.getBoundingClientRect().top))
  assert.ok(y[2]>y[1] && y[1]>y[0] && y[2]>y[3] && y[3]>y[4])
  assert.equal(await host.locator('.bj-arc-seat').nth(2).getAttribute('data-own'),'true')
  await spectator.waitForFunction(()=>document.querySelectorAll('.bj-arc-seat').length===5)
  assert.equal(await spectator.getByLabel('Твои очки',{exact:true}).count(),0)
  await spectator.getByLabel('Очки дилера',{exact:true}).waitFor()
  const publicBefore=await view(spectator)
  assert.equal(publicBefore.state.dealer.length,1)
  assert.deepEqual(publicBefore.state.ownCards,[])
  const observedCards=await spectator.locator('.bj-arc-seat .bj-fan-card').allTextContents()
  assert.deepEqual(observedCards,publicBefore.state.players.flatMap(p=>p?.cards??[]))
  assert.ok(observedCards.length>=10)
  assert.equal(await host.getByRole('region',{name:'Session progress'}).count(),0)
  const chat=page=>page.getByRole('region',{name:'Чат комнаты'})
  const composer=page=>chat(page).getByRole('textbox',{name:'Сообщение'})
  const say=async(page,text)=>{
    await composer(page).fill(text)
    await click(chat(page),'Отправить')
    await chat(page).getByText(text,{exact:true}).waitFor()
    await page.waitForFunction(()=>document.querySelector('.bj-chat-compose input').value==='')
  }
  await say(host,'Всем привет! Готовы к раздаче?')
  await chat(guest).getByText('Всем привет! Готовы к раздаче?',{exact:true}).waitFor()
  await say(guest,'Да, поехали!')
  await say(third,'Я тоже за столом.')
  const log=chat(host)
  await log.getByText('Я тоже за столом.',{exact:true}).waitFor()
  const senders=await log.locator('.bj-chat-entry b').allTextContents()
  const avatars=await log.locator('.bj-chat-avatar img').evaluateAll(imgs=>imgs.map(img=>img.getAttribute('src')))
  assert.deepEqual(senders,['Player 1','Player 2','Player 3'])
  assert.deepEqual(avatars,['/assets/desktop-art/profileAvatar.jpg','/assets/desktop-art/character1.jpg','/assets/desktop-art/character2.jpg'])
  const sideOf=async(page,text)=>{
    const row=chat(page).locator('.bj-chat-entry').filter({hasText:text})
    await row.waitFor()
    return row.evaluate(el=>{
      const avatar=el.querySelector('.bj-chat-avatar').getBoundingClientRect()
      const bubble=el.querySelector('.bj-chat-bubble').getBoundingClientRect()
      return [el.dataset.mine,avatar.x < bubble.x?'left':'right']
    })
  }
  assert.deepEqual(await sideOf(host,'Всем привет! Готовы к раздаче?'),['true','left'])
  assert.deepEqual(await sideOf(host,'Да, поехали!'),['false','right'])
  assert.deepEqual(await sideOf(guest,'Да, поехали!'),['true','left'])
  assert.deepEqual(await sideOf(guest,'Всем привет! Готовы к раздаче?'),['false','right'])
  await say(spectator,'Наблюдаю за игрой.')
  assert.deepEqual(await sideOf(spectator,'Наблюдаю за игрой.'),['true','left'])
  assert.deepEqual(await sideOf(host,'Наблюдаю за игрой.'),['false','right'])

  const voice=btn(dock(host),'Реплики')
  const popup=host.getByRole('group',{name:'Реплики и реакции',exact:true})
  await voice.click()
  await popup.waitFor()
  const phrase=popup.locator('.poker-voice-line').first()
  await phrase.waitFor()
  const line=await phrase.textContent()
  assert.equal(await host.getByLabel('Invitation link').count(),0)
  await click(popup,'Сердце')
  await popup.waitFor({state:'detached'})
  await voice.click()
  await phrase.click()
  await chat(guest).getByText(line,{exact:true}).waitFor()
  assert.ok((await view(host)).reactions.some(r=>r.symbol==='♥'))
  await popup.waitFor({state:'detached'})
  await voice.click()
  await popup.waitFor()
  await shot(host,'blackjack-quick-replies')
  await host.keyboard.press('Escape')
  await popup.waitFor({state:'detached'})
  await click(settings,'Close room')
  await btn(settings,'End session for everyone').waitFor()
  await click(settings,'Keep playing')
  await shot(host,'blackjack-desktop')
  for(const [width,height] of [[390,844],[320,568],[844,390],[1920,1080]]){
    await host.setViewportSize({width,height})
    const bounds=await btn(dock(host),'Stand').boundingBox()
    assert.ok(bounds && bounds.x>=0 && bounds.y>=0 && bounds.x+bounds.width<=width && bounds.y+bounds.height<=height)
    assert.equal(await host.evaluate(()=>document.documentElement.scrollWidth===innerWidth && document.documentElement.scrollHeight<=innerHeight),true)
    if(width===390)await shot(host,'blackjack-mobile')
  }
  const ownSeat=host.locator('.bj-arc-seat[data-own=true]')
  const initialSize=await ownSeat.evaluate(e=>[e.offsetWidth,e.offsetHeight])
  const dockGeometry=page=>page.evaluate(()=>{
    const rect=n=>{
      const r=n.getBoundingClientRect()
      return [r.x,r.y,r.width,r.height].map(v=>Math.round(v*10))
    }
    const root=document.querySelector('.bj-live-dock')
    return {
      frame:rect(root),status:rect(root.querySelector('.bj-live-status')),
      clock:rect(root.querySelector('.bj-live-clock')),voice:rect(root.querySelector('.bj-live-voice'))
    }
  })
  const stableControls=await dockGeometry(host)
  const hitPosition=await btn(dock(host),'Hit').boundingBox()
  const standPosition=await btn(dock(host),'Stand').boundingBox()
  const hit=await move(host,'Hit')
  const dealtCards=ownSeat.locator('.bj-fan-card')
  await dealtCards.nth(2).waitFor()
  assert.deepEqual(await ownSeat.evaluate(e=>[e.offsetWidth,e.offsetHeight]),initialSize)
  assert.equal(new Set(await dealtCards.evaluateAll(cards=>cards.map(c=>c.getBoundingClientRect().y))).size,1)
  assert.equal(hit.state.ownCards.length,before.state.ownCards.length+1)
  const hostHand=await spectator.locator('.bj-arc-seat').first().locator('.bj-fan-card').allTextContents()
  if(hostHand.length<3)await spectator.locator('.bj-arc-seat').first().locator('.bj-fan-card').nth(2).waitFor()
  assert.deepEqual(await spectator.locator('.bj-arc-seat').first().locator('.bj-fan-card').allTextContents(),hit.state.ownCards)
  assert.deepEqual(await dockGeometry(host),stableControls,'timer, status, voice and dock stay anchored')
  if(hit.state.turn===0){
    assert.deepEqual(await btn(dock(host),'Hit').boundingBox(),hitPosition,'Hit does not move when Double vanishes')
    assert.deepEqual(await btn(dock(host),'Stand').boundingBox(),standPosition,'Stand does not move when Double vanishes')
  }
  if(hit.state.turn===0)await move(host,'Stand')
  for(let n=0;n<5;n++){
    const r=await waitForRoom(r=>r.state.stage==='player'&&humanActors[r.state.turn]||r.phase==='result')
    if(r.phase==='result')break
    await move(humanActors[r.state.turn],'Stand')
  }
  await dock(host).getByText('Итоги раздачи',{exact:true}).waitFor()
  assert.deepEqual(await dockGeometry(host),stableControls,'settlement keeps the same dock geometry')
  const result=await view(spectator)
  assert.equal(result.phase,'result')
  assert.equal(result.state.players.filter(p=>p?.outcome).length,5)
  assert.deepEqual(result.state.ownCards,[])
  assert.match(await host.getByLabel('Очки дилера',{exact:true}).textContent(),new RegExp('^'+cardTotal(result.state.dealer)))
  assert.equal(await btn(dock(host),'Deal hand').count(),0)
  assert.ok(result.state.nextDealAt>result.serverNow)
  const next=await waitForRoom(r=>r.state.round===result.state.round+1)
  assert.equal(next.id,result.id,'next hand begins automatically in the same room')
  await host.goto(base+'/rooms/practice')
  await click(host,'Blackjack')
  await host.locator('.bj-practice-dock').getByRole('button',{name:'Раздать карты',exact:true}).click()
  await host.locator('.bj-player .bj-cards span').first().waitFor()
  assert.equal(await host.locator('.spect-side .bj-journal').count(),1)
  assert.deepEqual(errors,[])
  console.log('PASS five live seats in an arc with three human players; open player hands, concealed dealer hole card, hand totals, table moves and settlement; desktop/mobile bounds; solo practice')
}finally{await browser.close();await srv.close()}
