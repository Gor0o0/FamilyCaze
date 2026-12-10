import assert from 'node:assert/strict'
import {preview} from 'vite'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright-core')
const srv=await preview({preview:{host:'127.0.0.1',port:0},logLevel:'error'})
const base='http://127.0.0.1:'+srv.httpServer.address().port
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']})
const button=(p,name)=>p.getByRole('button',{name,exact:true})
const chat=p=>p.getByRole('region',{name:'Чат комнаты',exact:true})
const machine=p=>p.getByRole('region',{name:'Барабаны Slots',exact:true})
const points=symbols=>new Set(symbols).size===1?3:new Set(symbols).size===2?2:0
try{
  const owner=await browser.newPage({viewport:{width:1440,height:900}})
  const viewer=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  const compact=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  const errors=[]
  for(const p of [owner,viewer,compact]){p.setDefaultTimeout(9500);p.on('pageerror',e=>errors.push(String(e)))}
  await owner.goto(base+'/games/slots')
  await owner.getByRole('link',{name:'Create room',exact:true}).click()
  await button(owner,'Create Slots room').click()
  await owner.waitForURL(/\/rooms\/live\//)
  const endpoint=base+'/api/game-rooms/'+new URL(owner.url()).pathname.split('/').pop()
  const get=async p=>{const r=await p.request.get(endpoint);assert.ok(r.ok());return r.json()}
  await viewer.goto(owner.url())
  await button(viewer,'Watch room').click()
  await compact.goto(owner.url())
  await button(compact,'Watch room').click()
  const roster=owner.getByRole('list',{name:'Участники Slots',exact:true})
  const journal=owner.getByRole('region',{name:'История Slots',exact:true})
  await roster.getByRole('listitem').nth(2).waitFor()
  assert.ok(await roster.evaluate(el=>{
    const css=getComputedStyle(el)
    return css.backgroundColor==='rgba(0, 0, 0, 0)'&&css.backgroundImage==='none'&&css.borderTopWidth==='0px'&&el.parentElement.querySelector('.slots-roster h2')===null
  }))
  assert.equal(await roster.getByText('Хозяин · играет',{exact:true}).count(),1)
  assert.equal(await roster.getByText('Зритель',{exact:true}).count(),2)
  for(const p of [owner,viewer,compact]){
    const header=p.getByRole('region',{name:'Slots board',exact:true}).locator('.spect-stage-top')
    const [label,mode,progress]=await Promise.all([
      header.getByText('Slots',{exact:true}).boundingBox(),
      header.getByText(/^ОДИНОЧНЫЙ АВТОМАТ/).boundingBox(),
      header.getByRole('button',{name:/^Session progress/}).boundingBox()
    ])
    assert.ok(label.x+label.width<=mode.x&&mode.x+mode.width<=progress.x)
    const center=x=>x.y+x.height/2
    assert.ok(Math.abs(center(label)-center(mode))<2&&Math.abs(center(mode)-center(progress))<2)
  }
  assert.equal(await owner.getByRole('region',{name:'Комбинации и результат',exact:true}).count(),0)
  const [m,j,r]=await Promise.all([machine(owner).boundingBox(),journal.boundingBox(),roster.boundingBox()])
  assert.ok(Math.abs(m.x-j.x)<1&&Math.abs(m.width-j.width)<1&&r.x>=m.x+m.width)
  for(const p of [owner,viewer,compact]){
    const list=p.getByRole('list',{name:'Участники Slots',exact:true})
    assert.ok(await list.evaluate(el=>{
      const bounds=el.getBoundingClientRect()
      const cards=[...el.querySelectorAll('li')]
      return cards.every(li=>{
        const card=li.getBoundingClientRect()
        return Math.abs(card.width/bounds.width-.75)<.02&&Math.abs(card.right-bounds.right)<3
      })
    }))
  }
  assert.ok(await roster.evaluate(el=>{
    const cabinet=el.closest('.slots-room-main').querySelector('.slots-machine')
    const before=cabinet.getBoundingClientRect()
    const cards=[...el.querySelectorAll('li')]
    for(const li of cards){li.style.width='auto';li.style.alignSelf='stretch'}
    const original=cabinet.getBoundingClientRect()
    for(const li of cards){li.style.removeProperty('width');li.style.removeProperty('align-self')}
    return ['x','y','width','height'].every(key=>Math.abs(before[key]-original[key])<.5)
  }))
  const decor=owner.locator('.slots-corner-art')
  const d=await decor.boundingBox()
  assert.ok(d&&d.width>100&&d.height>100&&d.y>=r.y+r.height-1)
  const voice=button(owner,'Реплики')
  const v=await voice.boundingBox()
  const boardBounds=await owner.getByRole('region',{name:'Slots board',exact:true}).boundingBox()
  assert.ok(v.y>=r.y+r.height&&Math.abs(v.x+v.width-(r.x+r.width))<3)
  assert.ok(boardBounds.y+boardBounds.height-(j.y+j.height)>=18)
  assert.equal(await journal.getByRole('button',{name:'Реплики',exact:true}).count(),0)
  assert.equal(await decor.getAttribute('aria-hidden'),'true')
  assert.ok(await viewer.locator('.slots-corner-art').isHidden())
  assert.ok(await roster.getByRole('listitem').evaluateAll(items=>items.every((el,i)=>i===0||el.getBoundingClientRect().top>=items[i-1].getBoundingClientRect().bottom)))
  assert.equal(await button(viewer,'Крутить барабаны').count(),0)
  await button(owner,'Крутить барабаны').click()
  await button(owner,'Забрать результат').waitFor()
  const first=(await get(owner)).state
  assert.equal(first.pending,true)
  assert.equal(first.score,0)
  await button(owner,'Удержать барабан 1').click()
  await button(owner,'Удержать барабан 3').click()
  assert.equal(await button(owner,'Удержать барабан 2').isDisabled(),true)
  await button(owner,'Докрутить 1').click()
  await button(owner,'Крутить барабаны').waitFor()
  const second=(await get(owner)).state
  assert.equal(second.pending,false)
  assert.equal(second.round,1)
  assert.deepEqual(second.slotsLastHeld,[0,2])
  assert.deepEqual(second.slotsReelTurns,[1,2,1])
  assert.equal(second.symbols[0],first.symbols[0])
  assert.equal(second.symbols[2],first.symbols[2])
  assert.equal(second.score,points(second.symbols))
  assert.deepEqual((await get(viewer)).state,second)
  await machine(viewer).locator('[data-held=true]').nth(1).waitFor()
  await button(owner,'Крутить барабаны').click()
  await button(owner,'Забрать результат').waitFor()
  const beforeCollect=(await get(owner)).state
  await button(owner,'Удержать барабан 1').click()
  await button(owner,'Удержать барабан 3').click()
  await machine(owner).locator('.slots-reel-symbol').evaluateAll(async elements=>{await Promise.all(elements.flatMap(e=>e.getAnimations().map(a=>a.finished)))})
  if(process.env.SLOTS_SHOTS)await owner.screenshot({path:process.env.SLOTS_SHOTS+'/slots-pc.png'})
  await button(owner,'Забрать результат').click()
  await button(owner,'Крутить барабаны').waitFor()
  const ended=(await get(owner)).state
  assert.equal(ended.round,2)
  assert.deepEqual(ended.symbols,beforeCollect.symbols)
  assert.deepEqual(ended.slotsReelTurns,beforeCollect.slotsReelTurns)
  assert.equal(ended.score,second.score+points(ended.symbols))
  await viewer.reload()
  await viewer.getByRole('region',{name:'История Slots',exact:true}).getByRole('listitem').nth(1).waitFor()
  await chat(viewer).getByRole('textbox',{name:'Сообщение',exact:true}).fill('Смотрю!')
  await button(chat(viewer),'Отправить').click()
  await chat(owner).getByText('Смотрю!',{exact:true}).waitFor()
  await button(viewer,'Реплики').click()
  await button(viewer.getByRole('group',{name:'Реплики и реакции',exact:true}),'Аплодисменты').click()
  await button(compact,'Leave room').click()
  await roster.getByRole('listitem').nth(2).waitFor({state:'detached'})
  assert.equal(await roster.getByText('Зритель',{exact:true}).count(),1)
  for(const p of [owner,viewer,compact])assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.documentElement.scrollHeight<=innerHeight+1))
  const characters=['velvet','milo','ruby','goro-rey']
  async function guestAccount(){
    const identity=await fetch(base+'/api/game-rooms/identity',{method:'POST',headers:{'content-type':'application/json'},body:'{}'})
    assert.ok(identity.ok)
    const cookie=identity.headers.get('set-cookie').split(';')[0]
    return (action,character)=>fetch(endpoint,{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({action,character})})
  }
  const newcomers=await Promise.all(Array.from({length:6},guestAccount))
  const replies=await Promise.all(newcomers.map((enter,i)=>enter('watch',characters[i%characters.length])))
  assert.ok(replies.every(r=>r.ok))
  await roster.getByRole('listitem').nth(7).waitFor()
  await owner.getByText('ОДИНОЧНЫЙ АВТОМАТ · УЧАСТНИКИ: 8/8',{exact:true}).waitFor()
  assert.ok(await roster.evaluate(el=>el.lastElementChild.getBoundingClientRect().bottom<=el.getBoundingClientRect().bottom+1))
  const fullVoice=await voice.boundingBox()
  const fullRoster=await roster.boundingBox()
  assert.ok(fullVoice.y>=fullRoster.y+fullRoster.height)
  await voice.click()
  await owner.getByRole('group',{name:'Реплики и реакции',exact:true}).waitFor()
  await owner.keyboard.press('Escape')
  assert.ok(m.width<565&&m.width>515,'desktop machine keeps the approved narrower footprint')
  const board=await owner.getByRole('region',{name:'Slots board',exact:true}).boundingBox()
  assert.ok(m.x-board.x>=75&&m.x-board.x<100,'machine is shifted right without changing column order')
  assert.ok(r.width<295,'participant column is less wide')
  assert.ok(await roster.getByRole('listitem').evaluateAll(cards=>cards.every(el=>el.getBoundingClientRect().height>=49)))
  const over=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  await over.goto(owner.url())
  await over.getByText('Комната заполнена: 8 из 8 участников.',{exact:true}).waitFor()
  assert.equal(await button(over,'Watch room').isDisabled(),true)
  if(process.env.SLOTS_SHOTS)await owner.screenshot({path:process.env.SLOTS_SHOTS+'/slots-full-pc.png'})
  assert.ok((await newcomers[0]('leave')).ok)
  await button(over,'Watch room').click()
  await over.getByRole('list',{name:'Участники Slots',exact:true}).getByRole('listitem').nth(7).waitFor()
  assert.deepEqual(errors,[])
  console.log('Slots: hold two, respin only one, collect unchanged, shared score, spectator reactions, PC/mobile.')
}finally{
  await browser.close()
  await new Promise(resolve=>srv.httpServer.close(resolve))
}
