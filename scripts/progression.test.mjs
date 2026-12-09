import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm} from 'node:fs/promises'
import {createServer} from 'node:http'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {openProgression} from '../server/progression.mjs'
import {emptyProgress,rewards,tasks,transition,xpTotal} from '../src/features/progression/model.ts'

test('only completed non-game goals earn XP; claims and revisits are idempotent',()=>{
  let model=emptyProgress()
  assert.throws(()=>transition(model,{action:'game',id:'poker',xp:500}),/Unknown/)
  assert.throws(()=>transition(model,{action:'claim',id:1}),/locked/)
  for(const task of tasks){
    const xp=xpTotal(model)
    assert.throws(()=>transition(model,{action:'complete',id:task.id}),/Visit/)
    model=transition(model,{action:'visit',id:task.id})
    assert.equal(xpTotal(model),xp)
    model=transition(model,{action:'complete',id:task.id,xp:9000})
    assert.equal(transition(model,{action:'complete',id:task.id}),model)
    assert.equal(xpTotal(model),xp+task.xp)
  }
  for(const reward of rewards){
    model=transition(model,{action:'claim',id:reward.level})
    assert.equal(transition(model,{action:'claim',id:reward.level}),model)
  }
  assert.equal(xpTotal(model),1000)
  assert.equal(model.claimed.length,5)
})

test('account progress rejects unauthenticated/foreign submissions and survives reopening the database',async t=>{
  const directory=await mkdtemp(join(tmpdir(),'caze-progression-api-'))
  const identity=req=>req.headers.cookie?.match(/^tester=([ab])$/)?{id:req.headers.cookie.slice(-1)}:null
  let service=openProgression(directory,{identity})
  const server=createServer((req,res)=>void service.handle(req,res))
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(async()=>{await new Promise(r=>server.close(r));service.close();await rm(directory,{recursive:true,force:true})})
  const origin='http://127.0.0.1:'+server.address().port
  async function send({user='a',body,status=200,from=origin}={}){
    const headers=user?{cookie:'tester='+user}:{}
    if(body)Object.assign(headers,{origin:from,'content-type':'application/json'})
    const response=await fetch(origin+'/api/progression',{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined})
    assert.equal(response.status,status)
    return response.json()
  }
  await send({user:null,status:401})
  await send({body:{action:'visit',id:'welcome'},status:403,from:'https://other.invalid'})
  await send({body:{action:'claim',id:1},status:409})
  await send({body:{action:'visit',id:'welcome'}})
  const complete={body:{action:'complete',id:'welcome',xp:9000}}
  const [a,b]=await Promise.all([send(complete),send(complete)])
  assert.deepEqual(a,b)
  assert.equal(xpTotal(a),100)
  const claimed=await send({body:{action:'claim',id:1}})
  assert.deepEqual(claimed.claimed,[1])
  assert.deepEqual(await send({user:'b'}),emptyProgress())
  service.close()
  service=openProgression(directory,{identity})
  assert.deepEqual(await send(),claimed)
})
