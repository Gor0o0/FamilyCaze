import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {roomMiddleware} from '../server/rooms.mjs'

async function service(t, options, store){
  const api=roomMiddleware(store,options)
  const server=createServer((req,res)=>api(req,res,()=>res.writeHead(404).end()))
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(()=>{api.stop();return new Promise(resolve=>server.close(resolve))})
  const base='http://127.0.0.1:'+server.address().port+'/api/game-rooms'
  return async function participant(){
    const identity=await fetch(base+'/identity',{method:'POST',headers:{'content-type':'application/json'},body:'{}'})
    const cookie=identity.headers.get('set-cookie').split(';')[0]
    const {id}=await identity.json()
    return {id,async request(path='',body,expected=200){
      const response=await fetch(base+path,{method:body?'POST':'GET',headers:{cookie,'content-type':'application/json'},body:body?JSON.stringify(body):undefined})
      const result=await response.json()
      assert.equal(response.status,expected,JSON.stringify(result))
      return result
    }}
  }
}
test('live Blackjack deals on the server clock, keeps the hole card hidden and redeals in the same room',async t=>{
  let time=100000
  const person=await service(t,{now:()=>time})
  const [owner,guest,viewer]=await Promise.all([person(),person(),person()])
  const initial=await owner.request('',{
    game:'blackjack',name:'Paced table',capacity:5,
    bots:Array.from({length:3},()=>({character:'milo',level:'expert'})),
  },201)
  const path='/'+initial.id
  await guest.request(path,{action:'join'})
  await guest.request(path,{action:'ready',value:true})
  await viewer.request(path,{action:'watch'})
  await owner.request(path,{action:'start',revision:initial.revision,serial:1},409)
  let room=await owner.request(path,{action:'start',revision:initial.revision,serial:0})
  assert.equal(room.serial,1)
  await owner.request(path,{action:'start',serial:0,revision:room.revision},409)
  const tally=s=>s.dealer.length+s.players.reduce((sum,p)=>sum+(p?.cards.length??0),0)+Number(s.dealerHidden)
  assert.equal(tally(room.state),0)
  assert.equal(room.state.stage,'dealing')
  time+=299
  assert.equal(tally((await owner.request(path)).state),0)
  for(let beat=1;beat<=12;beat++){
    time+=300
    room=await owner.request(path)
    assert.equal(tally(room.state),beat)
    assert.equal(room.state.outcomes.length,0)
    assert.equal('deck' in room.state,false)
    if(beat<12)assert.equal(room.state.turn,null)
  }
  assert.equal(room.state.dealerHidden,true)
  assert.equal(room.state.dealer.length,1)
  const spectator=await viewer.request(path)
  assert.equal(spectator.state.dealer.length,1)
  assert.deepEqual(spectator.state.ownCards,[])
  for(let step=0;room.state.stage==='player'&&step<60;step++){
    const seat=room.state.turn
    const id=room.seats[seat].id
    const revision=room.revision, cardsBefore=tally(room.state)
    if(room.seats[seat].botLevel){
      assert.equal(room.state.botThinking,true)
      await owner.request(path) // enqueue this exact bot action
      time+=879
      assert.equal((await owner.request(path)).revision,revision)
      time+=671
      room=await owner.request(path)
      assert.equal(room.revision,revision+1)
      assert.ok(tally(room.state)-cardsBefore<=1)
    }else{
      const actor=id===owner.id?owner:guest
      room=await actor.request(path,{action:'play',revision,kind:'stand'})
    }
    assert.equal(room.state.outcomes.length,0)
    assert.equal(room.state.dealer.length,1)
  }
  assert.equal(room.state.stage,'dealer')
  time+=519
  assert.equal((await owner.request(path)).state.dealer.length,1)
  time+=1
  room=await owner.request(path)
  assert.equal(room.state.dealer.length,2)
  assert.equal(room.state.outcomes.length,0)
  for(let step=0;!room.state.done&&step<30;step++){
    const length=room.state.dealer.length
    time+=640
    room=await owner.request(path)
    assert.ok(room.state.dealer.length-length<=1)
    if(!room.state.done)assert.equal(room.state.outcomes.length,0)
  }
  assert.equal(room.state.stage,'result')
  assert.equal(room.state.outcomes.length,5)
  assert.equal(room.seats.find(s=>s.id===guest.id).ready,true)
  assert.equal(room.state.nextDealAt,time+3500)
  assert.equal(room.canStart,false)
  time+=3499
  assert.equal((await owner.request(path)).serial,1)
  time+=1
  room=await owner.request(path)
  assert.equal(room.id,initial.id)
  assert.equal(room.serial,2)
  assert.equal(room.state.stage,'dealing')
  await owner.request(path,{action:'close'})
  time+=8000
  await guest.request(path,undefined,404)
})
