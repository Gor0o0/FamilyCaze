import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {preview} from 'vite'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright-core')
const host=await preview({preview:{host:'127.0.0.1',port:0},logLevel:'error'})
const base='http://127.0.0.1:'+host.httpServer.address().port
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']})
const games=['poker','blackjack','mahjong','dice','slots','mines','wheel-of-fortune','roulette','crash']
if(process.env.ROOM_SCREENSHOTS)await mkdir(process.env.ROOM_SCREENSHOTS,{recursive:true})
try{
  for(const [width,height] of [[1920,1080],[1366,768],[390,844],[320,568],[844,390]]){
    const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'})
    for(const g of games){
      await p.goto(base+'/rooms?create=1&game='+g)
      const d=p.locator('dialog[open][data-popup-tier="highest"][data-create-game="'+g+'"]')
      await d.waitFor()
      const box=await d.boundingBox()
      assert.ok(box && box.width<=width && box.height<=height && box.x>=0 && box.y>=0,{width,height,g,box})
      assert.equal(await d.getByLabel('Room game').inputValue(),g)
      assert.ok((await d.evaluate(e=>getComputedStyle(e,'::backdrop').backgroundImage)).includes('#still'))
      assert.equal(await d.getByLabel('Poker rules').count(),g==='poker'?1:0)
      assert.equal(await d.getByLabel('Seats',{exact:true}).count(),['poker','blackjack'].includes(g)?1:0)
      const submit=d.getByRole('button',{name:/^Create .+ room$/})
      const button=await submit.boundingBox()
      assert.ok(button && button.y+button.height<=height+1,{width,height,g,button})
      if(process.env.ROOM_SCREENSHOTS && ((width===1920 && ['mahjong','mines','roulette'].includes(g))||(width===390&&g==='mines'))){
        await p.screenshot({path:process.env.ROOM_SCREENSHOTS+'/room-setup-'+g+'-'+width+'.png',animations:'disabled'})
      }
      await p.keyboard.press('Escape')
      await d.waitFor({state:'detached'})
      assert.ok(!new URL(p.url()).searchParams.has('create'))
    }
    await p.close()
    console.log('PASS '+width+'×'+height+' all nine room setup dialogs')
  }
}finally{await browser.close();await host.close()}
