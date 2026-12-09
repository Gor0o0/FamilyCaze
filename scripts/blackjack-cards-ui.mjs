import assert from 'node:assert/strict'
import {join} from 'node:path'
import {preview} from 'vite'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright-core')
const srv=await preview({preview:{host:'127.0.0.1',port:0},logLevel:'error'})
const base='http://127.0.0.1:'+srv.httpServer.address().port
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']})
try{
  for(const [width,height] of [[1440,900],[390,844],[320,568]]){
    const page=await browser.newPage({viewport:{width,height},reducedMotion:width===320?'reduce':'no-preference'})
    await page.goto(base+'/games/blackjack')
    await page.getByRole('link',{name:'Create room',exact:true}).click()
    const modal=page.getByRole('dialog',{name:'Create Blackjack room'})
    await modal.getByLabel('Seats',{exact:true}).selectOption('5')
    for(let i=0;i<4;i++)await modal.getByRole('button',{name:'Добавить бота',exact:true}).click()
    await modal.getByRole('button',{name:'Create Blackjack room',exact:true}).click()
    await page.waitForURL(/\/rooms\/live\//)
    const endpoint=base+'/api/game-rooms/'+new URL(page.url()).pathname.split('/').pop()
    const live=await (await page.request.get(endpoint)).json()
    // Isolate layout from shuffled deals. Some hands here are intentionally impossible.
    const cards=['10♦','2♣','3♠','4♥','5♦','6♣','7♠','8♥']
    const frame=(round,n,hidden)=>({...live,revision:live.revision+round*100+n+(hidden?0:1),serial:round,phase:'round',state:{
      kind:'blackjack',round,stage:hidden?'player':'dealer',done:false,turn:hidden?0:null,
      dealerHidden:hidden,dealer:hidden?['9♥']:['9♥','K♠','3♣'],ownCards:cards.slice(0,n),canDouble:false,outcomes:[],
      players:live.seats.map(s=>({...s,bot:!!s.botLevel,pending:true,cards:cards.slice(0,n)}))
    }})
    let served=frame(1,4,true)
    await page.route(endpoint,route=>route.fulfill({json:served}))
    const lane=page.locator('.bj-arc-seat .bj-card-fan:not(.bj-fan-leaving)').first()
    const dealer=page.locator('.bj-dealer-cards')
    for(const n of [4,6,8]){
      served=frame(1,n,true)
      await page.waitForFunction(count=>document.querySelector('.bj-arc-seat .bj-card-fan:not(.bj-fan-leaving)')?.children.length===count,n)
      assert.equal(await dealer.locator('.bj-live-back').count(),1)
      assert.equal(await dealer.locator('[title="K♠"]').count(),0)
      await page.waitForTimeout(540)
      const failures=await page.locator('.bj-arc-seat').evaluateAll(seats=>seats.flatMap(seat=>{
        const area=seat.closest('.bj-live-playing').getBoundingClientRect()
        const frame=seat.getBoundingClientRect()
        const cards=[...seat.querySelectorAll('.bj-card-fan:not(.bj-fan-leaving) .bj-fan-card')]
        const inside=(inner,outer)=>inner.left>=outer.left-.6&&inner.right<=outer.right+.6&&inner.top>=outer.top-.6&&inner.bottom<=outer.bottom+.6
        const errors=inside(frame,area)?[]:['seat outside play area']
        for(const [i,card] of cards.entries()){
          const rect=card.getBoundingClientRect()
          if(!inside(rect,frame))errors.push('card crosses seat boundary')
          if(cards[i+1])for(const glyph of card.querySelectorAll('b,i')){
            const range=document.createRange()
            range.selectNodeContents(glyph)
            if(range.getBoundingClientRect().right>cards[i+1].getBoundingClientRect().left+.75)errors.push('glyph covered')
          }
        }
        return errors
      }))
      assert.deepEqual(failures,[],`${width} × ${height}, ${n} cards`)
    }
    if(process.env.BLACKJACK_SHOTS)await page.screenshot({path:join(process.env.BLACKJACK_SHOTS,`blackjack-cards-${width}.png`)})
    served=frame(1,8,false)
    const revealed=dealer.locator('[title="K♠"]')
    await revealed.waitFor()
    assert.equal(await revealed.evaluate(el=>getComputedStyle(el).animationName),width===320?'none':'bj-card-flip')
    served=frame(2,4,true)
    await page.waitForFunction(()=>document.querySelector('.bj-arc-seat .bj-card-fan:not(.bj-fan-leaving)')?.children.length===4)
    assert.equal(await lane.locator('.bj-fan-card').first().evaluate(el=>getComputedStyle(el).animationName),width===320?'none':'bj-card-in')
    const ghost=page.locator('.bj-arc-seat .bj-fan-leaving').first()
    if(width!==320){
      assert.equal(await ghost.getAttribute('aria-hidden'),'true')
      assert.equal(await ghost.locator('.bj-fan-card').first().evaluate(el=>getComputedStyle(el).animationName),'bj-card-out')
      const delays=await lane.locator('.bj-fan-card').evaluateAll(els=>els.map(el=>getComputedStyle(el).animationDelay))
      assert.ok(new Set(delays).size===4,'dealt cards stagger')
    }else if(await ghost.count())assert.equal(await ghost.evaluate(el=>getComputedStyle(el).display),'none')
    await ghost.waitFor({state:'detached'})
    await page.close()
  }
  console.log('Blackjack cards: fits 4/6/8 cards, animate in and out, mask then flip dealer hole card, respect reduced motion')
}finally{
  await browser.close()
  await new Promise(resolve=>srv.httpServer.close(resolve))
}
