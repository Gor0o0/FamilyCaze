import assert from 'node:assert/strict'
import {preview} from 'vite'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright-core')
const srv=await preview({preview:{host:'127.0.0.1',port:0},logLevel:'error'})
const base='http://127.0.0.1:'+srv.httpServer.address().port
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']})
try {
  const desktop=await browser.newPage({viewport:{width:1440,height:900}})
  const phone=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true})
  const open=async page=>{
    await page.goto(base+'/games/roulette')
    await page.getByRole('link',{name:'Create room',exact:true}).click()
    const dialog=page.getByRole('dialog',{name:'Create Roulette room',exact:true})
    const name=dialog.getByRole('textbox',{name:'Room name',exact:true})
    const button=dialog.getByRole('button',{name:'Сгенерировать новое название',exact:true})
    await button.waitFor()
    assert.ok(await button.evaluate(e=>{
      const rect=e.getBoundingClientRect()
      const box=e.closest('dialog').getBoundingClientRect()
      const input=e.parentElement.querySelector('input').getBoundingClientRect()
      return rect.right<=box.right && rect.left>=input.right && Math.abs(rect.top-input.top)<2
    }))
    return {dialog,name,button,create:dialog.getByRole('button',{name:'Create Roulette room',exact:true})}
  }
  const firstRoom=await open(desktop)
  await firstRoom.name.fill('Лунная орбита')
  await firstRoom.create.click()
  await desktop.getByRole('heading',{name:'Лунная орбита',exact:true}).waitFor()

  const otherRoom=await open(phone)
  await otherRoom.name.fill('  ЛУННАЯ  ОРБИТА  ')
  await otherRoom.create.click()
  await otherRoom.dialog.getByRole('alert').getByText('That room name is already taken. Choose another name.',{exact:true}).waitFor()
  const generate=async()=>{
    const [response]=await Promise.all([
      phone.waitForResponse(r=>r.url().includes('/suggest-name?')&&r.ok()),otherRoom.button.click()
    ])
    const {name}=await response.json()
    await phone.waitForFunction(value=>document.getElementById('room-create-name')?.value===value,name)
    return name
  }
  const first=await generate()
  const second=await generate()
  assert.notEqual(first,second)
  await otherRoom.name.fill(second+' 2')
  await otherRoom.create.click()
  await phone.getByRole('heading',{name:second+' 2',exact:true}).waitFor()
  console.log('PC/mobile: duplicate rejected in-place, two different suggestions, editable name accepted.')
}finally{
  await browser.close()
  await new Promise(resolve=>srv.httpServer.close(resolve))
}
