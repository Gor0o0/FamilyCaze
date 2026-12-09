import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm} from 'node:fs/promises'
import {createServer} from 'node:http'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {openShop} from '../server/shop.mjs'
import {emptyWallet,shopCatalog} from '../src/features/shop/catalog.ts'

test('shop persists purchases and gear per account; prices and ownership are enforced',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'caze-shop-test-'))
  let shop=openShop(dir,{identity:req=>req.headers.cookie?.match(/^test_account=([ab])$/)?{id:req.headers.cookie.slice(-1)}:null})
  const server=createServer((req,res)=>void shop.handle(req,res))
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(async()=>{await new Promise(r=>server.close(r));shop.close();await rm(dir,{recursive:true,force:true})})
  const origin='http://127.0.0.1:'+server.address().port
  async function request(who='a',body,code=200,postOrigin=origin){
    const headers=who?{cookie:'test_account='+who}:{}
    if(body)Object.assign(headers,{origin:postOrigin,'content-type':'application/json'})
    const res=await fetch(origin+'/api/shop',{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined})
    assert.equal(res.status,code)
    return res.json()
  }
  assert.deepEqual(await request(),emptyWallet())
  await request(null,undefined,401)
  await request('a',{action:'frame',id:'neon-noir'},409)
  await request('a',{action:'buy',id:'after-hours'},403,'https://other.invalid')
  await request('a',{action:'buy',id:'missing'},404)
  const [a,b]=await Promise.all([request('a',{action:'buy',id:'neon-noir',price:1}),request('a',{action:'buy',id:'neon-noir'})])
  assert.deepEqual(a,b)
  assert.deepEqual(a,{...emptyWallet(),coins:998200,owned:['neon-noir']})
  assert.deepEqual(await request('b'),emptyWallet())
  await request('a',{action:'banner',id:'neon-noir'},409)
  await request('a',{action:'frame',id:'neon-noir'})
  await request('a',{action:'buy',id:'after-hours'})
  await request('a',{action:'banner',id:'after-hours'})
  await request('a',{action:'buy',id:'rose-frequency'})
  await request('a',{action:'buy',id:'emerald-club'})
  const final=await request()
  assert.deepEqual(final,{coins:986000,owned:['after-hours','emerald-club','neon-noir','rose-frequency'],frame:'neon-noir',banner:'after-hours'})
  shop.close()
  shop=openShop(dir,{identity:()=>({id:'a'})})
  assert.deepEqual(await request(),final)
  assert.equal((await request('a',{action:'banner',id:null})).banner,null)
  assert.equal(new Set(shopCatalog.map(i=>i.id)).size,shopCatalog.length)
})
