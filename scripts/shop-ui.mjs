import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {once} from 'node:events'
const directory=await mkdtemp(tmpdir()+'/caze-shop-ui-')
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright-core')
const server=spawn(process.execPath,['server/start.mjs'],{env:{...process.env,PORT:'0',ROOM_STATE_DIR:directory,CAZE_ACCOUNTS:'true'}})
let origin
for await(const chunk of server.stdout){origin=chunk.toString().match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];if(origin)break}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']})
const errors=[]
async function context(size){return browser.newContext({viewport:{width:size[0],height:size[1]},reducedMotion:'reduce',isMobile:size[0]<650,hasTouch:size[0]<650})}
async function auth(ctx,register,user='ShopCheck'){
  const res=await ctx.request.post(origin+(register?'/register':'/login'),{headers:{origin},maxRedirects:0,form:{username:user,password:'temporary synthetic test password',confirm:'temporary synthetic test password'}})
  assert.equal(res.status(),303,await res.text())
}
const btn=(page,name)=>page.getByRole('button',{name,exact:typeof name==='string'})
const select=async(page,name)=>btn(page,new RegExp('^'+name+' ')).click()
const shop=page=>page.locator('.store-wallet strong').innerText()
const details=page=>page.locator('.store-detail')
async function confirm(page,price){
  await btn(page,'Buy for '+price).click()
  const modal=page.getByRole('dialog',{name:'Confirm purchase'})
  await modal.getByRole('button',{name:'Confirm purchase',exact:true}).click()
  await modal.waitFor({state:'detached'})
}
async function bounds(page,selector){
  const box=await page.locator(selector).boundingBox(),v=page.viewportSize()
  assert.ok(box&&box.x>=-1&&box.y>=-1&&box.x+box.width<=v.width+1&&box.y+box.height<=v.height+1,{selector,box,v})
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.documentElement.scrollHeight<=innerHeight+1))
}
try{
  const pc=await context([1440,900]),phone=await context([390,844])
  await auth(pc,true)
  const page=await pc.newPage()
  page.on('pageerror',e=>errors.push(String(e)))
  await page.goto(origin+'/shop')
  await page.locator('.store-wallet').getByText('1,000,000',{exact:true}).waitFor()
  await bounds(page,'.store-detail-actions')
  if(process.env.SHOP_SHOTS)await page.screenshot({path:process.env.SHOP_SHOTS+'/shop-desktop.png'})
  await page.getByRole('searchbox',{name:'Search shop'}).fill('missing')
  await page.getByText('No cosmetics match your search.').waitFor()
  await btn(page,'Clear search').click()
  await btn(page,'Frames').click()
  await select(page,'Neon Noir')
  await btn(page,'Buy for 1,800').click()
  await page.getByRole('dialog').getByRole('button',{name:'Cancel'}).click()
  assert.equal(await shop(page),'1,000,000')
  await confirm(page,'1,800')
  await details(page).getByText('Neon Noir added to your inventory.').waitFor()
  assert.equal(await shop(page),'998,200')
  assert.match(await page.getByRole('link',{name:'Game coins · Open shop'}).innerText(),/998,200/)
  await page.getByRole('link',{name:'View in inventory'}).click()
  await page.getByRole('button',{name:/^Neon Noir/}).click()
  await btn(page,'Equip Frame').click()
  await page.getByText('Equipped: Neon Noir').waitFor()
  await auth(phone,false)
  const mobile=await phone.newPage()
  mobile.on('pageerror',e=>errors.push(String(e)))
  await mobile.goto(origin+'/profile')
  await mobile.locator('.profile-avatar[data-frame="neon-noir"]').waitFor()
  assert.equal(await mobile.getByLabel('Game coin balance').innerText(),'998,200')
  await mobile.goto(origin+'/shop')
  await btn(mobile,'Banners').click()
  await select(mobile,'After Hours')
  await details(mobile).getByRole('heading',{name:'After Hours'}).waitFor()
  await bounds(mobile,'.store-detail-actions')
  if(process.env.SHOP_SHOTS)await mobile.screenshot({path:process.env.SHOP_SHOTS+'/shop-phone.png'})
  await confirm(mobile,'3,400')
  await mobile.getByRole('link',{name:'View in inventory'}).click()
  await btn(mobile,'Equip banner').click()
  await mobile.getByText('After Hours equipped').waitFor()
  await mobile.getByRole('link',{name:'View profile',exact:true}).click()
  await mobile.locator('[data-shop-banner="after-hours"]').waitFor()
  await page.goto(origin+'/inventory')
  await page.getByRole('button',{name:'After Hours',exact:true}).waitFor()
  await page.getByRole('button',{name:'Neon Noir',exact:true}).waitFor()
  await page.goto(origin+'/shop')
  await select(page,'Rose Frequency')
  await confirm(page,'4,600')
  await btn(page,'Owned').click()
  assert.equal(await btn(page,/^Emerald Club /).count(),0)
  assert.ok(await btn(page,/^Neon Noir /).isVisible())
  assert.equal(await shop(page),'990,200')
  await page.reload()
  await page.locator('.store-wallet').getByText('990,200',{exact:true}).waitFor()
  for(const size of [[1920,1080],[1366,768],[320,568],[844,390]]){
    const c=await context(size)
    await auth(c,false)
    const p=await c.newPage()
    await p.goto(origin+'/shop')
    await p.locator('.store-wallet').getByText('990,200',{exact:true}).waitFor()
    await bounds(p,'.store-cover')
    await select(p,'Neon Noir')
    await bounds(p,'.store-detail-actions')
    await c.close()
  }
  assert.deepEqual(errors,[])
  console.log('PASS shop on desktop and phone; cancel, purchase, ownership, cross-device gear, inventory, balance, reload, affordability and navigation at six viewport sizes')
}finally{
  await browser.close()
  const stopped=once(server,'exit');server.kill();await stopped
  await rm(directory,{force:true,recursive:true})
}
