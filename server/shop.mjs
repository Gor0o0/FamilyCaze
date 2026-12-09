import {DatabaseSync} from 'node:sqlite'
import {join} from 'node:path'
import {findShopItem,starterCoins} from '../src/features/shop/catalog.ts'
import {getProfileFrame} from '../src/features/profile-frames/frameCatalog.ts'

export function openShop(directory,{identity,secure=false}){
  const db=new DatabaseSync(join(directory,'shop.sqlite'))
  db.exec(`PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS shop_owned (
      account_id TEXT NOT NULL, item TEXT NOT NULL, price INTEGER NOT NULL CHECK(price>0),
      PRIMARY KEY(account_id,item)
    );
    CREATE TABLE IF NOT EXISTS shop_equipped (account_id TEXT PRIMARY KEY, frame TEXT, banner TEXT);
  `)
  const list=db.prepare('SELECT item,price FROM shop_owned WHERE account_id=? ORDER BY item')
  const gear=db.prepare('SELECT frame,banner FROM shop_equipped WHERE account_id=?')
  const itemOwned=db.prepare('SELECT 1 FROM shop_owned WHERE account_id=? AND item=?')
  // Price and balance are checked in the same write as the ownership grant.
  const acquire=db.prepare(`INSERT INTO shop_owned(account_id,item,price)
    SELECT ?,?,? WHERE ?-COALESCE((SELECT SUM(price) FROM shop_owned WHERE account_id=?),0)>=?
    ON CONFLICT(account_id,item) DO NOTHING`)
  const equip=Object.fromEntries(['frame','banner'].map(kind=>[kind,db.prepare(`INSERT INTO shop_equipped(account_id,${kind}) VALUES (?,?) ON CONFLICT(account_id) DO UPDATE SET ${kind}=excluded.${kind}`)]))
  function read(account){
    const rows=list.all(account)
    const worn=gear.get(account)
    return {coins:starterCoins-rows.reduce((sum,row)=>sum+row.price,0),owned:rows.map(row=>row.item),frame:worn?.frame??null,banner:worn?.banner??null}
  }
  async function handle(req,res){
    if(new URL(req.url,'http://caze.local').pathname!=='/api/shop')return false
    const send=(status,value)=>{
      res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}).end(JSON.stringify(value))
      return true
    }
    const user=identity(req)
    if(!user)return send(401,{error:'Sign in to use the shop.'})
    if(req.method==='GET')return send(200,read(user.id))
    if(req.method!=='POST')return send(405,{error:'Unsupported method.'})
    if(req.headers.origin!==(secure?'https://':'http://')+req.headers.host)return send(403,{error:'Open the shop directly in Caze.exe.'})
    if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']??''))return send(415,{error:'JSON required.'})
    let raw='',size=0
    for await(const chunk of req){size+=chunk.length;if(size>1024)return send(413,{error:'Request too large.'});raw+=chunk.toString()}
    let body
    try{body=JSON.parse(raw)}catch{return send(400,{error:'Invalid request.'})}
    const item=findShopItem(body?.id)
    if(body?.action==='buy'){
      if(!item)return send(404,{error:'This item is not sold here.'})
      if(!itemOwned.get(user.id,item.id)&&!acquire.run(user.id,item.id,item.price,starterCoins,user.id,item.price).changes&&!itemOwned.get(user.id,item.id)){
        return send(409,{error:'Not enough coins.',wallet:read(user.id)})
      }
    }else if(body?.action==='frame'||body?.action==='banner'){
      if(body.id!==null&&!(body.action==='frame'&&getProfileFrame(body.id))&&!(item?.kind===body.action&&itemOwned.get(user.id,item.id))){
        return send(409,{error:'This item is not in your inventory.',wallet:read(user.id)})
      }
      equip[body.action].run(user.id,body.id)
    }else return send(400,{error:'Unknown shop action.'})
    return send(200,read(user.id))
  }
  return {handle,close:()=>db.close()}
}
