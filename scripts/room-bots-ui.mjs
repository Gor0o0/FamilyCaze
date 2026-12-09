import assert from 'node:assert/strict'
import {preview} from 'vite'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright-core')
const srv=await preview({preview:{host:'127.0.0.1',port:0},logLevel:'error'})
const base='http://127.0.0.1:'+srv.httpServer.address().port
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']})
const errors=[]
const button=(page,name)=>page.getByRole('button',{name,exact:true})
async function setup(page,width,height,game){
  await page.setViewportSize({width,height})
  await page.goto(base+'/games/'+game)
  await page.getByRole('link',{name:'Create room',exact:true}).click()
  const modal=page.getByRole('dialog',{name:new RegExp('^Create '+game,'i')})
  await modal.waitFor()
  assert.equal(await modal.getByLabel('Room game').inputValue(),game)
  return modal
}
try{
  const page=await browser.newPage({reducedMotion:'reduce'})
  page.setDefaultTimeout(7500)
  page.on('pageerror',e=>errors.push(String(e)))
  const modal=await setup(page,1440,900,'poker')
  await modal.getByLabel('Seats').selectOption('3')
  await modal.getByLabel('Poker rules').selectOption('omaha')
  await button(modal,'Добавить бота').click()
  await button(modal,'Добавить бота').click()
  await modal.getByLabel('Сложность бота 1').selectOption('expert')
  await modal.getByLabel('Персонаж бота 1').selectOption('milo')
  await modal.getByLabel('Сложность бота 2').selectOption('rookie')
  await modal.getByLabel('Персонаж бота 2').selectOption('velvet')
  assert.ok(await button(modal,'Добавить бота').isDisabled())
  assert.ok(await modal.getByLabel('Seats').locator('option[value="2"]').evaluate(e=>e.disabled))
  await button(modal,'Убрать бота 2').click()
  assert.ok(await button(modal,'Добавить бота').isEnabled())
  await button(modal,'Добавить бота').click()
  if(process.env.BOT_SCREENSHOT)await page.screenshot({path:process.env.BOT_SCREENSHOT,animations:'disabled'})
  await button(modal,'Create Poker room').click()
  await page.getByRole('heading',{name:'Poker table',exact:true}).waitFor()
  const path=()=>base+'/api/game-rooms/'+new URL(page.url()).pathname.split('/').pop()
  let r=await (await page.request.get(path())).json()
  assert.equal(r.rule,'omaha')
  assert.equal(r.seats[1].character,'milo')
  assert.equal(r.seats[1].botLevel,'expert')
  await button(page,'Deal hand').click()
  await page.getByLabel('Your private cards').waitFor()
  let sawBot=false
  for(let i=0;i<35;i++){
    const prompt=page.getByRole('button',{name:/^(Check|Call \d+)$/}).and(page.locator(':enabled'))
    const done=page.getByText('1 completed hand',{exact:true})
    if(await page.getByText(/думает…/).count())sawBot=true
    await prompt.or(done).first().waitFor({timeout:26000})
    if(await done.isVisible())break
    const [reply]=await Promise.all([
      page.waitForResponse(res=>res.url()===path() && res.request().method()==='POST' && res.request().postDataJSON().action==='move'),
      prompt.click({timeout:26000}),
    ])
    assert.equal(reply.status(),200)
    const update=await reply.json()
    if(update.hand?.turn!=null && update.seats[update.hand.turn]?.botLevel){
      await page.getByRole('status').filter({hasText:/думает…/}).waitFor()
      sawBot=true
    }
  }
  r=await (await page.request.get(path())).json()
  assert.ok(sawBot,'at least one visible bot decision beat')
  assert.equal(r.phase,'result')
  assert.equal(r.session.completed,1)
  await page.reload()
  await page.getByText('1 completed hand',{exact:true}).waitFor()
  for(const game of ['blackjack','mahjong']){
    const mobile=await setup(page,320,568,game)
    await button(mobile,'Добавить бота').click()
    await mobile.getByLabel('Персонаж бота 1').selectOption('velvet')
    await mobile.getByLabel('Сложность бота 1').selectOption('rookie')
    if(game==='mahjong')for(let i=0;i<2;i++)await button(mobile,'Добавить бота').click()
    const submit=mobile.getByRole('button',{name:/^Create (Blackjack|Mahjong) room$/})
    assert.ok(await submit.isVisible())
    const layout=await mobile.evaluate(e=>{const b=e.getBoundingClientRect(), box=e.querySelector('.poker-setup-body');return {x:b.x,y:b.y,w:b.width,h:b.height,available:box.clientWidth,scroll:box.scrollWidth}})
    assert.ok(layout.x>=0&&layout.y>=0&&layout.x+layout.w<=320&&layout.y+layout.h<=568&&layout.scroll<=layout.available)
    await submit.click()
    const deal=button(page,game==='mahjong'?'Deal tiles':'Deal hand')
    await deal.click()
    let state=await (await page.request.get(path())).json()
    assert.equal(state.seats[1].botLevel,'rookie')
    if(game==='blackjack'){
      assert.ok(state.state.round===1&&['dealing','player','dealer','result'].includes(state.state.stage))
      for(let n=0;n<25&&state.state.stage==='dealing';n++){
        await page.waitForTimeout(200)
        state=await (await page.request.get(path())).json()
      }
      assert.notEqual(state.state.stage,'dealing')
    }else assert.ok(state.phase==='result'||state.state.turn===0)
  }
  const solo=await setup(page,390,844,'dice')
  assert.equal(await button(solo,'Добавить бота').count(),0)
  await page.keyboard.press('Escape')
  await solo.waitFor({state:'detached'})
  assert.deepEqual(errors,[])
  console.log('PASS PC Omaha setup with configurable bots + full hand, mobile Blackjack and Mahjong setup and turns, no bots in solo rooms')
}finally{await browser.close();await srv.close()}
