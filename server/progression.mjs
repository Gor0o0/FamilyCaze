import {DatabaseSync} from 'node:sqlite'
import {join} from 'node:path'
import {emptyProgress,transition} from '../src/features/progression/model.ts'

export function openProgression(directory,{identity,secure=false}){
  const db=new DatabaseSync(join(directory,'progression.sqlite'))
  db.exec(`PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS pass_progress (account_id TEXT PRIMARY KEY, data TEXT NOT NULL);`)
  const select=db.prepare('SELECT data FROM pass_progress WHERE account_id=?')
  const update=db.prepare('INSERT INTO pass_progress (account_id,data) VALUES (?,?) ON CONFLICT(account_id) DO UPDATE SET data=excluded.data')
  const read=id=>JSON.parse(select.get(id)?.data??'null')??emptyProgress()
  function apply(id,body){
    db.exec('BEGIN IMMEDIATE')
    try{
      const current=read(id)
      let next
      try{next=transition(current,body)}catch(error){db.exec('ROLLBACK');return {error:error.message}}
      if(next!==current)update.run(id,JSON.stringify(next))
      db.exec('COMMIT')
      return {data:next}
    }catch(error){db.exec('ROLLBACK');throw error}
  }
  async function handle(req,res){
    if(new URL(req.url,'http://caze.local').pathname!=='/api/progression')return false
    const send=(status,value)=>{
      res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}).end(JSON.stringify(value))
      return true
    }
    const user=identity(req)
    if(!user)return send(401,{error:'Sign in to use the Battle Pass.'})
    if(req.method==='GET')return send(200,read(user.id))
    if(req.method!=='POST')return send(405,{error:'Unsupported method.'})
    if(req.headers.origin!==(secure?'https://':'http://')+req.headers.host)return send(403,{error:'Open Tasks directly in Caze.exe.'})
    if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']??''))return send(415,{error:'JSON required.'})
    let raw='',size=0
    for await(const chunk of req){size+=chunk.length;if(size>1024)return send(413,{error:'Request too large.'});raw+=chunk.toString()}
    let body
    try{body=JSON.parse(raw)}catch{return send(400,{error:'Invalid request.'})}
    const result=apply(user.id,body)
    return result.error?send(409,result):send(200,result.data)
  }
  return {handle,close:()=>db.close()}
}
