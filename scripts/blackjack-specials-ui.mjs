import assert from 'node:assert/strict'
import {join} from 'node:path'
import {preview} from 'vite'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright-core')
const srv=await preview({preview:{host:'127.0.0.1',port:0},logLevel:'error'})
const base='http://127.0.0.1:'+srv.httpServer.address().port
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']})
const viewports=[[1440,900,'blackjack-specials-desktop'],[1152,720],[390,844,'blackjack-specials-mobile'],[320,568]]
try{
  for(const [width,height,file] of viewports){
    const page=await browser.newPage({viewport:{width,height},reducedMotion:width===320?'reduce':'no-preference'})
    page.setDefaultTimeout(7500)
    await page.goto(base+'/games/blackjack')
    await page.getByRole('link',{name:'Create room',exact:true}).click()
    const modal=page.getByRole('dialog',{name:'Create Blackjack room'})
    await modal.getByLabel('Seats',{exact:true}).selectOption('5')
    for(let i=0;i<4;i++)await modal.getByRole('button',{name:'Добавить бота',exact:true}).click()
    await modal.getByLabel('Персонаж бота 1',{exact:true}).selectOption('velvet')
    await modal.getByLabel('Персонаж бота 4',{exact:true}).selectOption('milo')
    await modal.getByRole('button',{name:'Create Blackjack room',exact:true}).click()
    const deal=page.getByRole('button',{name:'Deal hand',exact:true})
    await deal.waitFor()
    const path=base+'/api/game-rooms/'+new URL(page.url()).pathname.split('/').pop()
    const live=await (await page.request.get(path)).json()
    const players=live.seats.map((seat,i)=>({...seat,cards:[
      ['A♥','K♠'],['9♦','Q♠'],['6♦','J♣'],['10♣','2♣'],['10♦','8♣']
    ][i],bot:!!seat.botLevel,pending:false,outcome:'player'}))
    const result=(round,dealer,outcomes)=>({...live,revision:live.revision+round,serial:round,phase:'result',
      state:{kind:'blackjack',round,done:true,turn:null,ownCards:players[0].cards,dealer,canDouble:false,
        outcomes:[],players:players.map((p,i)=>({...p,outcome:outcomes[i]}))}})
    // Scripted response, not a change to the actual rules engine. This forces
    // all five winners at once and checks the end states reproducibly.
    const geometry=()=>page.evaluate(()=>{
      const playing=document.querySelector('.bj-live-playing')
      const shift=getComputedStyle(playing).translate.split(' ').map(n=>parseFloat(n)||0)
      const pos=el=>{
        const r=el.getBoundingClientRect()
        const [dx,dy]=playing.contains(el)?shift:[0,0]
        return [r.x-(dx||0),r.y-(dy||0),r.width,r.height].map(n=>Math.round(n*10))
      }
      const rects=query=>[...document.querySelectorAll(query)].map(pos)
      return {
        felt:rects('.bj-live-felt'), playing:rects('.bj-live-playing'), seats:rects('.bj-arc-seat'),
        rack:rects('.bj-live-cards'), dock:rects('.bj-live-dock'),
        scroll:document.querySelector('.bj-live-playing').scrollTop,
      }
    })
    let served=live
    await page.route(path,async route=>route.fulfill({json:served}))
    served=result(1,['6♣','10♠','K♦'],Array(5).fill('player'))
    const sparks=page.locator('.bj-win-special')
    await page.locator('.bj-live-dock').getByText('Итоги раздачи',{exact:true}).waitFor()
    assert.equal(await sparks.count(),0,'the real result is readable before the special starts')
    const settled=await geometry()
    await sparks.nth(4).waitFor()
    const waves=page.locator('.bj-win-pulse')
    assert.equal(await waves.count(),2,'one entrance and one exit wave for the whole group')
    const glints=waves.locator('.bj-win-glint')
    assert.equal(await glints.count(),10,'five glints per wave, independent of winner count')
    assert.equal(await glints.first().evaluate(el=>getComputedStyle(el).animationName),width===320?'none':'bj-win-glint')
    const trails=sparks.locator('.bj-rail-sparks')
    assert.equal(await trails.count(),10,'both sides of every winning strip have sparks')
    const particles=trails.locator('.bj-rail-particle')
    assert.equal(await particles.count(),90)
    assert.equal(await particles.first().evaluate(el=>getComputedStyle(el).animationName),
      width===320?'none':'bj-gold-particle')
    assert.equal(await trails.first().evaluate(el=>{
      const top=[...el.querySelectorAll('[data-height=top]')]
      const bottom=[...el.querySelectorAll('[data-height=bottom]')]
      return top.length===6&&bottom.length===1
        &&top.every(p=>parseFloat(p.style.top)<20)
        &&Math.max(...top.map(p=>parseFloat(p.style.getPropertyValue('--bj-particle-spread'))))>83
        &&top.every(p=>parseFloat(p.style.getPropertyValue('--bj-particle-length'))<7)
        &&Math.min(...top.map(p=>parseFloat(p.style.getPropertyValue('--bj-particle-spread'))))
          >parseFloat(bottom[0].style.getPropertyValue('--bj-particle-spread'))
        &&new Set(top.map(p=>p.style.getPropertyValue('--bj-particle-time'))).size>1
    }),true)
    const effects=await page.locator('.bj-win-layer').evaluate(layer=>{
      const table=layer.parentElement.querySelector('.bj-live-felt')
      const intro=layer.querySelector('.bj-win-pulse--intro')
      const outro=layer.querySelector('.bj-win-pulse--restore')
      return {
        siblings:layer.parentElement===table.parentElement,
        tableAnim:table.getAnimations({subtree:true}).map(a=>a.animationName).filter(name=>name?.startsWith('bj-')&&!name.startsWith('bj-card-')),
        translate:getComputedStyle(table.querySelector('.bj-live-playing')).translate,
        intro:getComputedStyle(intro).animationName,
        restore:getComputedStyle(outro).animationName,
        sameOrigin:intro.querySelector('path').getAttribute('d')===outro.querySelector('path').getAttribute('d'),
        blur:getComputedStyle(intro.querySelector('.bj-win-pulse-edge')).filter
      }
    })
    assert.deepEqual(effects,width===320
      ?{siblings:true,tableAnim:[],translate:'none',intro:'none',restore:'none',sameOrigin:true,blur:'blur(4px)'}
      :{siblings:true,tableAnim:[],translate:'none',intro:'bj-win-pulse',restore:'bj-win-restore',sameOrigin:true,blur:'blur(4px)'})
    if(width!==320)assert.equal(await waves.last().evaluate(el=>{
      const restore=el.getAnimations()[0].effect
      const layer=el.parentElement
      const lastRail=[...layer.querySelectorAll('.bj-win-rail')].at(-1).getAnimations()[0].effect
      const veil=layer.getAnimations({subtree:true}).find(a=>a.animationName==='bj-win-veil-clear').effect
      const keys=restore.getKeyframes()
      return restore.getTiming().delay===veil.getTiming().delay
        && restore.getTiming().duration===veil.getTiming().duration
        && restore.getTiming().delay+restore.getTiming().duration>lastRail.getComputedTiming().endTime
        && keys.at(-1).transform.includes('translateY(-164%)')
    }),true)
    await page.waitForFunction(()=>{
      const art=[...document.querySelectorAll('.bj-win-art')]
      return art.length===5&&art.every(e=>getComputedStyle(e).visibility==='visible' && /^(none|inset\(0px\))$/.test(getComputedStyle(e).clipPath))
    })
    if(width!==320)assert.equal(await trails.evaluateAll(nodes=>nodes.every(el=>{
      const s=getComputedStyle(el)
      return +s.opacity>.8&&s.clipPath==='inset(0px)'&&el.querySelector('.bj-rail-particle').getAnimations().length>0
    })),true,'spark trails visible while the portraits are fully shown')
    const during=await geometry()
    assert.deepEqual(during,settled,'nothing on the game table changes when the special appears')
    if(width===1440){
      const playing=await page.locator('.bj-live-playing').boundingBox()
      const seats=await page.locator('.bj-arc-seat').evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().bottom))
      assert.ok(Math.max(...seats)<=playing.y+playing.height,`winning seats end at ${Math.max(...seats)}; playing area ends at ${playing.y+playing.height}`)
    }
    assert.equal(await sparks.count(),5)
    assert.equal(await sparks.filter({hasText:'БЛЭКДЖЕК'}).count(),1)
    assert.equal(await sparks.filter({hasText:'ВЫИГРАНА'}).count(),4)
    assert.equal(await page.locator('.bj-live-felt,.bj-win-layer').getByText('Победа',{exact:true}).count(),0)
    assert.equal(await page.locator('.bj-live-dock').getByText('Итоги раздачи',{exact:true}).count(),1)
    assert.equal(await page.locator('.poker-cut-in,.poker-result').count(),0)
    assert.equal(await sparks.evaluateAll(nodes=>nodes.every(el=>getComputedStyle(el).pointerEvents==='none')),true)
    const board=await page.locator('.network-game-board').boundingBox()
    const cover=await page.locator('.bj-win-layer').boundingBox()
    const dock=await page.locator('.bj-live-dock').boundingBox()
    assert.ok(cover.width>board.width-5&&cover.height>40&&cover.y+cover.height<=dock.y+1,`special stays above controls on ${width}×${height}: ${JSON.stringify({cover,board,dock})}`)
    const boxes=await sparks.evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().toJSON()))
    assert.ok(boxes.every(b=>b.left>=0 && b.right<=width && b.top<=cover.y && b.bottom>=cover.y+cover.height))
    assert.ok(boxes.every((b,i)=>i===0||b.left>=boxes[i-1].right-2),'winning strips stay separate')
    if(width!==320)assert.equal(await page.locator('.bj-win-special').first().evaluate(el=>{
      const rail=el.querySelector('.bj-win-rail')
      const art=el.querySelector('.bj-win-art')
      const railKeys=rail.getAnimations()[0].effect.getKeyframes()
      const artKeys=art.getAnimations()[0].effect.getKeyframes()
      const artExit=artKeys.find(k=>k.offset>.7 && k.clipPath?.startsWith('inset(0px') && k.clipPath.includes('100%'))
      const railExit=railKeys.at(-1)
      return !!artExit && artExit.offset<railExit.offset
        && railExit.clipPath?.startsWith('inset(0px') && railExit.clipPath.includes('100%')
        && /translateY\(-56px\)/.test(artExit.transform)
        && Number.parseFloat(getComputedStyle(rail).transformOrigin.split(' ')[1])>=el.clientHeight-1
        && railKeys[1].offset<artKeys.find(k=>k.visibility==='visible' && k.clipPath==='inset(0px)').offset
    }),true)
    assert.deepEqual((await sparks.locator('.bj-win-crest small').allTextContents()).sort(),['Goro Rey','Milo','Velvet'])
    await deal.click({trial:true})
    if(file&&process.env.BLACKJACK_SHOTS)await page.screenshot({path:join(process.env.BLACKJACK_SHOTS,file+'.png')})
    await sparks.first().waitFor({state:'detached'})
    assert.deepEqual(await geometry(),during,'removing the overlay does not move the settled table')
    assert.equal(await page.locator('.bj-live-felt').evaluate(el=>getComputedStyle(el).backgroundSize),'auto','special background paint is scoped to animation only')
    await page.reload()
    await deal.waitFor()
    assert.equal(await sparks.count(),0,'no replay after opening completed deal')
    if(width===1440){
      served=result(2,['K♦','8♥'],['player','player','dealer','dealer','draw'])
      await sparks.nth(1).waitFor()
      assert.equal(await sparks.count(),2)
      served=result(3,['A♣','J♠'],['draw','dealer','dealer','dealer','dealer'])
      await sparks.first().waitFor({state:'detached'})
      assert.equal(await sparks.count(),0)
    }
    await page.close()
  }
  console.log('PASS five and two simultaneous winners, no banners for losses or pushes, no replay, mobile/reduced-motion, next deal never blocked')
}finally{await browser.close();await srv.close()}
