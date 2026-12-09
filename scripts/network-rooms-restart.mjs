import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const dir=await mkdtemp(join(tmpdir(),'caze-restart-'))
let child,base
async function start(){
  child=spawn(process.execPath,['server/start.mjs'],{env:{...process.env,PORT:'0',ROOM_STATE_DIR:dir},stdio:['ignore','pipe','inherit']})
  base=await new Promise((resolve,reject)=>{
    child.stdout.on('data',chunk=>{
      const match=String(chunk).match(/listening at (http:\/\/127\.0\.0\.1:\d+)/)
      if(match)resolve(match[1]+'/api/game-rooms')
    })
    child.once('error',reject)
    child.once('exit',code=>reject(new Error('Server exited: '+code)))
  })
}
async function stop(){
  if(!child || child.exitCode!==null)return
  const exit=once(child,'exit')
  child.kill('SIGTERM')
  await exit
}
async function request(path='',cookie,body,expected=200){
  const res=await fetch(base+path,{method:body===undefined?'GET':'POST',headers:{...(cookie?{cookie}:{}),'content-type':'application/json'},body:JSON.stringify(body)})
  const data=await res.json()
  assert.equal(res.status,expected,JSON.stringify(data))
  return {data,cookie:res.headers.get('set-cookie')?.split(';')[0]}
}
try {
  await start()
  const a=await request('/identity',null,{})
  const b=await request('/identity',null,{})
  const create=(await request('',a.cookie,{name:'Restart table',game:'poker',rule:'holdem',capacity:2},201)).data
  const path='/'+create.id
  await request(path,b.cookie,{action:'join'})
  await request(path,b.cookie,{action:'ready',value:true})
  const lobby=(await request(path,a.cookie)).data
  await request(path,a.cookie,{action:'start',revision:lobby.revision})
  const before=await Promise.all([a,b].map(async p=>(await request(path,p.cookie)).data))
  assert.ok(before.every(view=>view.phase==='round'&&view.hand.ownCards.length===2))
  await stop()
  await start()
  const after=await Promise.all([a,b].map(async p=>(await request(path,p.cookie)).data))
  for(let i=0;i<after.length;i++){
    assert.equal(after[i].seat,before[i].seat)
    assert.equal(after[i].revision,before[i].revision)
    assert.deepEqual(after[i].hand.ownCards,before[i].hand.ownCards)
    assert.deepEqual(after[i].hand.board,before[i].hand.board)
    assert.equal(after[i].turnDeadline,before[i].turnDeadline)
    assert.ok(after[i].turnDeadline>after[i].serverNow)
  }
  assert.ok((await request('',a.cookie)).data.rooms.some(room=>room.id===create.id&&room.joined))
  console.log('PASS production server restart: room, identities, seats, current hand and private cards survive')
} finally {
  await stop()
  await rm(dir,{recursive:true,force:true})
}
