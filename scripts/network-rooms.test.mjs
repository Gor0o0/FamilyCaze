import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {roomMiddleware} from '../server/rooms.mjs'
import {DICE_BET_MS,DICE_RESULT_MS} from '../server/dice-multiplayer.mjs'
import {startHoldem,playHoldem} from '../src/features/spectator-alpha/holdem.ts'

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
for(const rule of ['holdem','omaha']){
  test(rule+' live table, authoritative turns, private responses and real queue',async t=>{
    const newPlayer=await service(t)
    const [owner,guest,watcher]=await Promise.all([newPlayer(),newPlayer(),newPlayer()])
    assert.deepEqual((await owner.request()).rooms,[])
    const r=await owner.request('',{name:'Table',capacity:2,rule,game:'poker'},201)
    const path='/'+r.id
    const g=await guest.request(path,{action:'join'})
    assert.equal(g.seats[g.seat].id,guest.id)
    await watcher.request(path,{action:'watch'})
    await owner.request(path,{action:'start',revision:r.revision},409)
    await guest.request(path,{action:'ready',value:true})
    let host=await owner.request(path)
    host=await owner.request(path,{action:'start',revision:host.revision})
    const other=await guest.request(path)
    assert.equal(host.hand.ownCards.length,rule==='omaha'?4:2)
    const privateCards=[...host.hand.ownCards,...other.hand.ownCards]
    assert.equal(new Set(privateCards).size,privateCards.length)
    await watcher.request(path,{action:'move',move:{kind:'fold'},revision:host.revision},403)
    await guest.request(path,{action:'move',move:{kind:'fold'},revision:host.revision},403)
    await owner.request(path,{action:'move',move:{kind:'check'},revision:host.revision},409)
    await owner.request(path,{action:'move',move:{kind:'raise',to:1e6},revision:host.revision},409)
    await watcher.request(path,{action:'queue'})
    await watcher.request(path,{action:'sit'},409)
    const observations=[]
    while(host.phase==='round'){
      host=await owner.request(path)
      const their=await guest.request(path)
      const viewer=await watcher.request(path)
      for(const [view,hidden] of [[host,other.hand.ownCards],[their,host.hand.ownCards],[viewer,privateCards]]){
        const serialized=JSON.stringify(view)
        for(const card of hidden)assert.ok(!serialized.includes(JSON.stringify(card)))
        assert.equal(view.hand.board.length,[0,3,4,5][view.hand.street])
        assert.deepEqual(Object.keys(view.hand).sort(),['players','result','matchWinner','journal','street','board','shownCards','ownCards','pot','turn','folded','bets','button','bigBlind','smallSeat','bigSeat','winners','legal'].sort())
        observations.push({serialized,visible:view.hand.board})
      }
      const actor=host.hand.legal?owner:guest
      const legal=host.hand.legal??their.hand.legal
      const result=await actor.request(path,{action:'move',move:{kind:legal.check?'check':'call'},revision:host.revision})
      if(result.phase==='result')host=result
    }
    for(const {serialized,visible} of observations)
      for(const card of host.hand.board.filter(c=>!visible.includes(c)))assert.ok(!serialized.includes(JSON.stringify(card)))
    const showdown=await watcher.request(path)
    assert.equal(showdown.offered,null)
    assert.equal(showdown.hand.result.reason,'showdown')
    assert.deepEqual(showdown.hand.shownCards,[host.hand.ownCards,other.hand.ownCards])
    assert.equal(Object.keys(showdown.hand.result.scores).length,2)
    assert.deepEqual(showdown.hand.ownCards,[])
    await guest.request(path,{action:'leave'})
    assert.ok((await watcher.request(path)).offered)
    const replacement=await watcher.request(path,{action:'sit'})
    assert.deepEqual(replacement.hand.ownCards,[])
    await watcher.request(path,{action:'close'},403)
    await owner.request(path,{action:'close'})
    assert.deepEqual((await guest.request()).rooms,[])
    assert.equal((await guest.request()).history[0].id,r.id)
  })
}
test('active room names are unique across games, players and visibility',async t=>{
  const person=await service(t), [owner,guest]=await Promise.all([person(),person()])
  const table={name:'Café Nord',game:'roulette',visibility:'private'}
  const room=await owner.request('',table,201)
  assert.deepEqual((await guest.request()).rooms,[])
  const collision=await guest.request('',{game:'dice',name:'  CAFE\u0301   NORD '},409)
  assert.equal(collision.error,'That room name is already taken. Choose another name.')
  await owner.request('',table,409)
  await owner.request('/'+room.id,{action:'close'})
  const reused=await guest.request('',{game:'dice',name:'  CAFÉ   NORD '},201)
  assert.equal(reused.name,'CAFÉ NORD')
  assert.notEqual(reused.id,room.id)
})

test('simultaneous room creation admits only one matching name',async t=>{
  const person=await service(t), [owner,guest]=await Promise.all([person(),person()])
  const requests=await Promise.allSettled([
    owner.request('',{game:'dice',name:'Лунный зал'},201),
    guest.request('',{game:'roulette',name:'ЛУННЫЙ ЗАЛ'},201)
  ])
  assert.equal(requests.filter(r=>r.status==='fulfilled').length,1)
  assert.match(requests.find(r=>r.status==='rejected').reason.message,/room name is already taken/)
  assert.equal((await owner.request()).rooms.length,1)
})

test('generated room names avoid occupied names and the current input',async t=>{
  const person=await service(t), [owner,guest]=await Promise.all([person(),person()])
  const next=async current=>(await guest.request('/suggest-name?'+new URLSearchParams({current}))).name
  const name=await next('')
  assert.ok(name.length>=2&&name.length<=32)
  assert.notEqual(await next(name.toUpperCase()),name)
  await owner.request('',{game:'dice',name,visibility:'private'},201)
  const generated=await next('')
  assert.notEqual(generated,name)
  assert.deepEqual((await guest.request()).rooms,[])
  assert.equal((await guest.request('',{game:'roulette',name:generated},201)).name,generated)
})

test('participant limit includes owned and watched rooms, releases on close',async t=>{
  const person=await service(t), owner=await person(), watcher=await person()
  const create={name:'Table',capacity:2,rule:'holdem',game:'poker'}
  const rooms=[]
  for(let i=0;i<10;i++) {
    const room=await owner.request('',{...create,name:'Table '+(i+1)},201)
    rooms.push(room.id)
    await watcher.request('/'+room.id,{action:'watch'})
  }
  await owner.request('',create,409)
  await watcher.request('',create,409)
  await owner.request('/'+rooms[0],{action:'close'})
  await watcher.request('',create,201)
  assert.equal((await watcher.request()).rooms.filter(r=>r.joined).length,10)
})

test('Dice selects solo by capacity and resolves simultaneous stakes at server deadlines',async t=>{
  let at=1000
  const person=await service(t,{now:()=>at})
  const [host,guest,viewer]=await Promise.all([person(),person(),person()])
  const solo=await host.request('',{game:'dice',name:'One seat',capacity:1},201)
  assert.equal(solo.state.multiplayer,undefined)
  await guest.request('/'+solo.id,{action:'join'},409)
  await host.request('',{game:'dice',name:'Invalid seats',capacity:7},400)
  const table=await host.request('',{game:'dice',name:'Shared Dice',capacity:2},201)
  const path='/'+table.id, bet=(pick,round=1)=>({action:'play',kind:'diceBet',round,pick})
  assert.equal(table.capacity,2)
  assert.equal(table.state.multiplayer.deadline,at+DICE_BET_MS)
  assert.equal((await guest.request(path,{action:'join'})).role,'player')
  await viewer.request(path,{action:'join'},409)
  await viewer.request(path,{action:'watch'})
  await viewer.request(path,bet('under'),403)
  await host.request(path,bet('over'))
  await host.request(path,bet('under'))
  await guest.request(path,bet('seven'))
  await guest.request(path,{action:'play',kind:'cancelDiceBet',round:1})
  await guest.request(path,bet('over'))
  const waiting=(await viewer.request(path)).state
  assert.equal(waiting.multiplayer.placed.length,2)
  assert.equal(waiting.multiplayer.pick,undefined)
  assert.equal(waiting.dice,undefined)
  assert.equal((await host.request(path)).state.multiplayer.pick,'under')
  at+=DICE_BET_MS-1
  assert.equal((await host.request(path)).state.multiplayer.stage,'betting')
  at++
  await guest.request(path,bet('seven'),409)
  const [h,g,v]=await Promise.all([host.request(path),guest.request(path),viewer.request(path)])
  assert.equal(h.state.multiplayer.stage,'result')
  assert.deepEqual(h.state.dice,g.state.dice)
  assert.deepEqual(g.state.dice,v.state.dice)
  assert.equal(v.state.multiplayer.lastResult,undefined)
  const sum=h.state.dice[0]+h.state.dice[1]
  assert.deepEqual(h.state.multiplayer.lastResult,{pick:'under',won:sum<7,delta:sum<7?1:-1})
  assert.deepEqual(g.state.multiplayer.lastResult,{pick:'over',won:sum>7,delta:sum>7?1:-1})
  assert.equal(h.session.completed,1)
  assert.equal(h.session.scores.reduce((n,x)=>n+x.rounds,0),2)
  assert.deepEqual(h.session,g.session)
  at+=DICE_RESULT_MS
  await host.request(path,bet('seven',1),409)
  assert.equal((await guest.request(path)).state.multiplayer.round,2)
  await guest.request(path,bet('seven',2))
  at+=DICE_BET_MS
  const second=await guest.request(path)
  assert.equal(second.session.completed,2)
  assert.equal(second.state.history.length,2)
  assert.equal(second.state.score,g.state.multiplayer.lastResult.delta+(second.state.dice[0]+second.state.dice[1]===7?3:-1))
  assert.equal((await host.request(path)).state.multiplayer.lastResult,undefined)
  at+=120000
  assert.equal((await viewer.request(path)).state.multiplayer.stage,'idle')
  assert.equal((await host.request(path)).state.multiplayer.stage,'betting')
  assert.equal((await host.request(path)).session.completed,2)
})

test('Slots admits a host and seven viewers; leaving frees one slot',async t=>{
  const person=await service(t)
  const [host,...audience]=await Promise.all(Array.from({length:9},person))
  const room=await host.request('',{game:'slots',name:'Full house'},201)
  const path='/'+room.id
  assert.deepEqual(room.slotsAttendance,{count:1,max:8})
  await Promise.all(audience.slice(0,7).map(guest=>guest.request(path,{action:'watch'})))
  const full=await host.request(path)
  assert.equal(full.slotsViewers.length,7)
  assert.deepEqual(full.slotsAttendance,{count:8,max:8})
  assert.equal(full.seats.length,1)
  await audience[0].request(path,{action:'watch'})
  await audience[7].request(path,{action:'watch'},409)
  const preview=await audience[7].request(path)
  assert.equal(preview.slotsViewers,undefined)
  await audience[0].request(path,{action:'leave'})
  await audience[7].request(path,{action:'watch'})
  const replay=await host.request(path)
  assert.deepEqual(replay.slotsAttendance,{count:8,max:8})
  assert.ok(replay.slotsViewers.some(viewer=>viewer.id===audience[7].id))
  assert.ok(replay.slotsViewers.every(viewer=>viewer.id!==audience[0].id))
})

test('multiplayer Mines keeps independent fields and publishes only status',async t=>{
  const person=await service(t)
  const [host,guest,viewer]=await Promise.all([person(),person(),person()])
  const initial=await host.request('',{game:'mines',name:'Independent fields',capacity:2},201)
  const path='/'+initial.id
  const joined=await guest.request(path,{action:'join'})
  assert.equal(joined.role,'player')
  await viewer.request(path,{action:'watch'})
  const play=(state,tile)=>({action:'play',revision:state.revision,fieldRevision:state.state.minesLobby.fieldRevision,tile})
  const [a,b]=await Promise.all([host.request(path,play(initial,0)),guest.request(path,play(joined,24))])
  assert.deepEqual(a.state.opened,[0])
  assert.deepEqual(b.state.opened,[24])
  assert.equal(a.state.visibleMines,undefined)
  assert.equal(b.state.visibleMines,undefined)
  const view=await viewer.request(path)
  assert.equal(view.state.minesLobby.personal,false)
  assert.deepEqual(view.state.opened,[])
  assert.deepEqual(view.state.history,[])
  for(const player of view.state.minesLobby.players){
    assert.equal(player.status,'playing')
    for(const key of ['opened','visibleMines','hit','history','fieldRevision'])assert.equal(player[key],undefined)
  }
  await viewer.request(path,play(view,5),403)
  await guest.request(path,play(joined,7),409)
  const settled=await host.request(path,{action:'play',kind:'bank',fieldRevision:a.state.minesLobby.fieldRevision})
  assert.equal(settled.state.score,1)
  const other=await guest.request(path)
  assert.equal(other.state.score,0)
  assert.equal(other.state.minesLobby.players.find(p=>p.host).status,'banked')
  assert.equal(other.state.minesLobby.players.find(p=>p.host).points,1)
  assert.deepEqual(other.state.opened,[24])
  assert.equal(other.session.completed,0)
  assert.equal(other.session.scores.length,1)
  await guest.request(path,{action:'leave'})
  const reseated=await guest.request(path,{action:'join'})
  assert.equal(reseated.state.minesLobby.personal,true)
  assert.deepEqual(reseated.state.opened,[])
  await guest.request(path,play(other,5),409)
})

for(const game of ['dice','slots','mines','wheel-of-fortune']){
  test(game+' sole owner, shared results and real spectator',async t=>{
    const person=await service(t),owner=await person(),viewer=await person()
    let view=await owner.request('',{name:'Solo table',game},201)
    const path='/'+view.id
    await viewer.request(path,{action:'join'},409)
    await viewer.request(path,{action:'watch'})
    const play={action:'play',pick:game==='wheel-of-fortune'?'high':'over',tile:7,revision:view.revision}
    await viewer.request(path,play,403)
    view=await owner.request(path,play)
    assert.deepEqual((await viewer.request(path)).state,view.state)
    if(game==='mines'){
      assert.deepEqual(view.state.opened,[7])
      assert.equal(view.state.hit,null)
      assert.ok(!Object.hasOwn(view.state,'mines'))
    }else assert.equal(view.state.history.length,0)
    assert.equal(view.session.completed,0)
    if(game!=='mines')assert.equal(view.state.pending,true)
    const resolved=await owner.request(path,{action:'play',kind:'bank',revision:view.revision})
    assert.equal(resolved.session.completed,1)
    assert.equal(resolved.state.history.length,1)
    assert.ok(resolved.state.score>=0)
    assert.deepEqual((await viewer.request(path)).session,resolved.session)
    await viewer.request(path,{action:'sit'},409)
    await owner.request(path,{action:'close'})
    await viewer.request(path,undefined,404)
  })
}
for(const game of ['blackjack','mahjong']){
  test(game+' shared table, ready seats, complete human round and projected hands',async t=>{
    const person=await service(t,{blackjackPacing:false})
    const players=await Promise.all(Array.from({length:game==='mahjong'?4:3},person))
    const viewer=await person(),owner=players[0]
    if(game==='blackjack'){
      await owner.request('',{game,capacity:6,name:'Too many players'},400)
      const max=await owner.request('',{game,capacity:5,name:'Five places'},201)
      assert.equal(max.capacity,5)
    }
    let room=await owner.request('',{game,capacity:3,name:'Shared table'},201)
    const path='/'+room.id
    for(const p of players.slice(1)){
      await p.request(path,{action:'join'})
      await p.request(path,{action:'ready',value:true})
    }
    await viewer.request(path,{action:'watch'})
    room=await owner.request(path)
    room=await owner.request(path,{action:'start',revision:room.revision})
    let turns=0
    while(room.phase==='round'){
      const visible=(await viewer.request(path)).state
      const current=players[visible.turn]
      const mine=(await current.request(path)).state
      const body=game==='blackjack'?{kind:'stand'}:mine.claiming?{kind:'pass'}:{kind:'discard',index:0}
      if(game==='blackjack'){
        assert.deepEqual(visible.ownCards,[])
        assert.equal(visible.dealer.length,1)
        assert.deepEqual(visible.players.filter(Boolean).map(seat=>seat.id),players.map(p=>p.id))
        assert.ok(visible.players.filter(Boolean).every(seat=>seat.cards.length===2 && !('outcome' in seat)))
        assert.ok(mine.ownCards.length>=2)
        assert.deepEqual(visible.players[visible.turn].cards,mine.ownCards)
        assert.ok(!('deck' in visible))
      }else{
        assert.deepEqual(visible.ownTiles,[])
        assert.ok(mine.ownTiles.length>=13)
        assert.ok(!('wall' in visible || 'hands' in visible))
      }
      await viewer.request(path,{action:'play',...body,revision:room.revision},403)
      room=await current.request(path,{action:'play',...body,revision:room.revision})
      assert.ok(++turns<200)
    }
    assert.equal(room.phase,'result')
    assert.equal(room.session.completed,1)
    assert.equal(room.session.scores.length,players.length)
    assert.ok(room.session.scores.every(row=>row.rounds===1))
    if(game==='mahjong')assert.ok(turns>=80)
    else {
      assert.equal(room.state.outcomes.length,3)
      const visible=(await viewer.request(path)).state
      assert.deepEqual(visible.ownCards,[])
      assert.ok(visible.dealer.length>=2)
      assert.ok(visible.players.filter(Boolean).every(seat=>seat.cards.length===2 && seat.outcome))
    }
  })
}
for(const game of ['roulette','crash']){
  test(game+' waits for its owner to start each round and can fully close',async t=>{
    const person=await service(t),owner=await person(),watcher=await person()
    t.mock.timers.enable({apis:['Date'],now:100000})
    assert.deepEqual((await owner.request()).rooms,[])
    const room=await owner.request('',{game,name:'Clock table'},201),path='/'+room.id
    assert.equal(room.phase,'lobby')
    assert.equal(room.state.round,0)
    await watcher.request(path,{action:'watch'})
    t.mock.timers.tick(100000)
    assert.equal((await watcher.request(path)).state.round,0)
    await watcher.request(path,{action:'startTimed'},403)
    await watcher.request(path,{action:'play',kind:'register',round:2,pick:'red'},409)
    let view=await watcher.request(path,{action:'play',kind:'register',round:1,pick:'red'})
    assert.ok(view.state.next)
    assert.equal(view.state.slot,null)
    assert.equal(view.state.current,false)
    await watcher.request(path,{action:'play',kind:'cancel',round:1})
    await watcher.request(path,{action:'play',kind:'register',round:1,pick:'black'})
    await owner.request(path,{action:'startTimed'})
    await owner.request(path,{action:'startTimed'},409)
    view=await watcher.request(path)
    assert.ok(view.state.current)
    assert.equal(view.state.round,1)
    if(game==='crash'){
      const landed=await watcher.request(path,{action:'play',kind:'land',round:1})
      assert.equal(landed.state.landing,1)
    }
    t.mock.timers.tick(100000)
    const a=(await owner.request(path)).state,b=(await watcher.request(path)).state
    assert.equal(a.done,true)
    assert.equal(a.round,1)
    assert.equal(a.slot,b.slot)
    if(game==='roulette')assert.ok(Number.isInteger(a.slot)&&a.slot>=0&&a.slot<=36)
    else assert.ok(a.crashed && a.multiplier===b.multiplier)
    const scored=(await watcher.request(path)).session
    assert.equal(scored.completed,1)
    assert.equal(scored.scores[0].rounds,1)
    assert.equal(scored.scores[0].score,b.points)
    await owner.request(path,{action:'startTimed'})
    assert.equal((await watcher.request(path)).state.round,2)
    assert.deepEqual((await watcher.request(path)).session,scored)
    await watcher.request(path,{action:'close'},403)
    await owner.request(path,{action:'close'})
    assert.deepEqual((await watcher.request()).rooms,[])
    assert.equal((await owner.request()).history[0].id,room.id)
    await watcher.request(path,undefined,404)
  })
}

test('Poker seat offer expires after 15 seconds and goes to the next spectator',async t=>{
  const people=await service(t)
  const [host,guest,first,second]=await Promise.all([people(),people(),people(),people()])
  const initial=Date.now()
  t.mock.timers.enable({apis:['Date'],now:initial})
  const room=await host.request('',{game:'poker',name:'Queue test',rule:'holdem',capacity:2},201)
  const path='/'+room.id
  await guest.request(path,{action:'join'})
  await guest.request(path,{action:'ready',value:true})
  const ready=await host.request(path)
  await host.request(path,{action:'start',revision:ready.revision})
  for (const viewer of [first,second]){
    await viewer.request(path,{action:'watch'})
    const queued=await viewer.request(path,{action:'queue'})
    assert.equal(queued.offered,null)
  }
  await guest.request(path,{action:'leave'})
  const live=await host.request(path)
  assert.equal(live.phase,'round')
  assert.equal(live.players,2)
  assert.equal((await first.request(path)).offered,null)
  await host.request(path,{action:'move',revision:live.revision,move:{kind:'call'}})
  const offer=await first.request(path)
  assert.equal(offer.phase,'result')
  assert.equal(offer.offered,initial+15000)
  assert.equal((await second.request(path)).offered,null)
  assert.deepEqual((await first.request()).offers,[{id:room.id,name:'Queue test',until:initial+15000}])
  assert.deepEqual((await second.request()).offers,[])
  assert.deepEqual((await host.request()).offers,[])
  t.mock.timers.tick(14999)
  assert.equal((await first.request(path)).offered,initial+15000)
  t.mock.timers.tick(1)
  await first.request(path,{action:'acceptOffer',until:initial+15000},409)
  assert.deepEqual((await first.request()).offers,[])
  const next=(await second.request()).offers[0]
  assert.equal(next.until,initial+30000)
  assert.equal((await second.request(path,{action:'acceptOffer',until:next.until})).role,'player')
  assert.deepEqual((await second.request()).offers,[])
  assert.equal((await host.request(path)).role,'owner')
})

test('invite-only rooms are absent from discovery until access is granted',async t=>{
  const people=await service(t)
  const [owner,invited,other]=await Promise.all([people(),people(),people()])
  const room=await owner.request('',{game:'dice',name:'Private table',visibility:'private'},201)
  const path='/'+room.id
  assert.equal(room.visibility,'private')
  assert.match(room.inviteKey,/^[A-Za-z0-9_-]{32}$/)
  assert.deepEqual((await invited.request()).rooms,[])
  assert.deepEqual((await other.request()).rooms,[])
  const owned=(await owner.request()).rooms[0]
  assert.equal(owned.id,room.id)
  assert.equal(owned.inviteKey,undefined)
  await invited.request(path,undefined,404)
  await invited.request(path,{action:'previewInvite'},404)
  const preview=await invited.request(path,{action:'previewInvite',inviteKey:room.inviteKey})
  assert.equal(preview.role,'visitor')
  assert.equal(preview.inviteKey,undefined)
  assert.equal((await invited.request(path,{action:'watch'})).role,'spectator')
  const archive=(await invited.request()).invites[0]
  assert.equal(archive.id,room.id)
  assert.equal(archive.inviteKey,undefined)
  assert.deepEqual((await other.request()).rooms,[])
  await owner.request(path,{action:'close'})
  await invited.request(path,{action:'previewInvite',inviteKey:room.inviteKey},404)
})

test('room creation rejects incompatible or invalid bots',async t=>{
  const people=await service(t),host=await people()
  const bot={character:'velvet',level:'regular'}
  await host.request('',{game:'dice',name:'Wrong mode',bots:[bot]},400)
  await host.request('',{game:'poker',name:'Too many bots',capacity:2,rule:'holdem',bots:[bot,bot]},400)
  await host.request('',{game:'poker',name:'Invalid bot',capacity:2,rule:'holdem',bots:[{...bot,level:'unknown'}]},400)
  await host.request('',{game:'poker',name:'Invalid portrait',capacity:2,rule:'holdem',bots:[{...bot,character:'unknown'}]},400)
  assert.deepEqual((await host.request()).rooms,[])
})

for(const [game,rule] of [['poker','holdem'],['poker','omaha'],['blackjack'],['mahjong']]){
  test(game+' '+(rule??'')+' actual bots play while an open seat remains for a human',async t=>{
    const people=await service(t,{blackjackPacing:false}), owner=await people(), guest=await people(), watcher=await people()
    const bots=[{character:'velvet',level:'expert'},...(game==='mahjong'?[{character:'milo',level:'rookie'}]:[])]
    const room=await owner.request('',{game,rule,name:'Mixed room',capacity:3,bots},201)
    const path='/'+room.id
    assert.deepEqual(room.seats.filter(s=>s?.botLevel).map(b=>[b.character,b.botLevel,b.ready]),bots.map(b=>[b.character,b.level,true]))
    assert.equal(room.seats.at(-1),null)
    await guest.request(path,{action:'join',character:'milo'})
    await guest.request(path,{action:'ready',value:true})
    await watcher.request(path,{action:'watch'})
    const lobby=await owner.request(path)
    assert.equal(lobby.players,room.capacity)
    assert.ok(lobby.canStart)
    let view=await owner.request(path,{action:'start',revision:lobby.revision})
    let moves=0
    while(view.phase==='round'){
      const turn=game==='poker'?view.hand.turn:view.state.turn
      const actor=view.seats[turn]?.id===owner.id?owner:guest
      assert.equal(view.seats[turn]?.id,actor.id,'never waits for manual bot input')
      const a=await actor.request(path)
      const w=await watcher.request(path)
      if(game==='poker'){
        assert.deepEqual(w.hand.ownCards,[])
        view=await actor.request(path,{action:'move',move:{kind:a.hand.legal.check?'check':'call'},revision:view.revision})
      }else{
        assert.deepEqual(game==='mahjong'?w.state.ownTiles:w.state.ownCards,[])
        const body=game==='blackjack'?{kind:'stand'}:a.state.canWin?{kind:'win'}:a.state.claiming?{kind:'pass'}:{kind:'discard',index:0}
        view=await actor.request(path,{action:'play',revision:view.revision,...body})
      }
      assert.ok(++moves<145)
    }
    assert.equal(view.phase,'result')
    assert.equal(view.session.completed,1)
    assert.deepEqual((await owner.request(path)).seats.filter(s=>s?.botLevel).map(s=>s.botLevel),bots.map(b=>b.level))
    if(game==='poker')assert.ok(view.hand.journal.some(event=>event.seat===1))
    else assert.equal(view.session.scores.length,room.capacity)
  })
}

test('poker reconnect preserves identity and the deadline; stale moves cannot beat the clock',async t=>{
  let time=100_000
  const person=await service(t,{now:()=>time,turnMs:45_000})
  const [owner,guest]=await Promise.all([person(),person()])
  const initial=await owner.request('',{game:'poker',name:'Reconnect table',capacity:2,rule:'holdem',visibility:'private'},201)
  const path='/'+initial.id
  await guest.request(path,{action:'previewInvite',inviteKey:initial.inviteKey})
  await guest.request(path,{action:'join'})
  await guest.request(path,{action:'ready',value:true})
  const lobby=await owner.request(path)
  const hand=await owner.request(path,{action:'start',revision:lobby.revision})
  assert.equal(hand.serverNow,time)
  assert.equal(hand.turnDeadline,time+45_000)
  const actor=hand.yourTurn?owner:guest
  const peer=hand.yourTurn?guest:owner
  const before=await actor.request(path)
  assert.equal(before.hand.legal.check,false)
  time+=12_000
  await peer.request(path,{action:'message',text:'Waiting for reconnect'})
  const returned=await actor.request(path)
  assert.equal(returned.turnDeadline,before.turnDeadline)
  assert.deepEqual(returned.hand.ownCards,before.hand.ownCards)
  assert.equal(returned.yourTurn,true)
  time=before.turnDeadline
  await actor.request(path,{action:'move',revision:returned.revision,move:{kind:'call'}},403)
  const expired=await peer.request(path)
  assert.equal(expired.phase,'result')
  assert.equal(expired.turnDeadline,null)
  assert.equal(expired.hand.folded.includes(before.seat),true)
  assert.equal(expired.session.completed,1)
  await guest.request(path,{action:'ready',value:true})
  const next=await owner.request(path)
  const hand2=await owner.request(path,{action:'start',revision:next.revision})
  assert.equal(hand2.serial,2)
  assert.equal(hand2.turnDeadline,time+45_000)
  const second=hand2.yourTurn?owner:guest
  const secondView=await second.request(path)
  time+=7000
  const afterCall=await second.request(path,{action:'move',revision:secondView.revision,move:{kind:'call'}})
  assert.equal(afterCall.turnDeadline,time+45_000)
  const checking=afterCall.yourTurn?second:second===owner?guest:owner
  const canCheck=await checking.request(path)
  assert.equal(canCheck.hand.legal.check,true)
  time=canCheck.turnDeadline
  const afterCheck=await checking.request(path)
  assert.equal(afterCheck.hand.street,1)
  assert.equal(afterCheck.hand.folded.includes(canCheck.seat),false)
})

for(const game of ['blackjack','mahjong']){
  test(game+' timeout makes a legal safe move and preserves the seat',async t=>{
    let time=100_000
    const person=await service(t,{now:()=>time,turnMs:45_000,blackjackPacing:false})
    const owner=await person()
    const seats=game==='mahjong'?4:2
    const others=await Promise.all(Array.from({length:seats-1},()=>person()))
    const initial=await owner.request('',{game,name:'Timeout table',capacity:seats},201)
    const path='/'+initial.id
    for(const guest of others){
      await guest.request(path,{action:'join'})
      await guest.request(path,{action:'ready',value:true})
    }
    let round=await owner.request(path)
    for(let i=0;i<8&&round.phase!=='round';i++){
      for(const guest of others)await guest.request(path,{action:'ready',value:true})
      const lobby=await owner.request(path)
      round=await owner.request(path,{action:'start',revision:lobby.revision})
    }
    assert.equal(round.phase,'round')
    assert.equal(round.turnDeadline,time+45_000)
    const client=[owner,...others][round.state.turn]
    const before=await client.request(path)
    time=round.turnDeadline
    const after=await client.request(path)
    assert.equal(after.revision,before.revision+1)
    assert.equal(after.seats[before.seat].id,client.id)
    if(game==='blackjack'){
      assert.notEqual(after.state.turn,before.seat)
      assert.deepEqual(after.state.ownCards,before.state.ownCards)
    }else{
      assert.equal(after.state.discards[before.seat].length,1)
      assert.ok(before.state.ownTiles.includes(after.state.discards[before.seat][0]))
      assert.equal(after.state.ownTiles.length,before.state.ownTiles.length-1)
    }
    assert.equal(after.turnDeadline,after.phase==='result'?null:time+45_000)
  })
}

test('expired turns persist even without a single browser polling',async t=>{
  let time=100_000
  let snapshot={rooms:new Map(),sessions:new Map()}
  const store={load:()=>structuredClone(snapshot),save:value=>{snapshot=structuredClone(value)}}
  const person=await service(t,{now:()=>time,turnMs:45_000,background:true},store)
  const [owner,guest]=await Promise.all([person(),person()])
  const room=await owner.request('',{game:'poker',name:'Background clock',capacity:2,rule:'holdem'},201)
  const path='/'+room.id
  await guest.request(path,{action:'join'})
  const ready=await guest.request(path,{action:'ready',value:true})
  const hand=await owner.request(path,{action:'start',revision:ready.revision})
  time=hand.turnDeadline
  for(let i=0;i<30 && !snapshot.rooms.get(room.id).hand.result;i++)
    await new Promise(resolve=>setTimeout(resolve,30))
  assert.equal(snapshot.rooms.get(room.id).hand.result.reason,'last-player')
  assert.equal(snapshot.rooms.get(room.id).turnDeadline,null)
})

test('accepted all-in exposes only tabled hands after the remaining player acts',async t=>{
  const people=await service(t)
  const [owner,guest,third,spectator]=await Promise.all([people(),people(),people(),people()])
  const initial=await owner.request('',{game:'poker',name:'All-in audit',capacity:3,rule:'holdem'},201)
  const path='/'+initial.id
  for(const player of [guest,third]){
    await player.request(path,{action:'join'})
    await player.request(path,{action:'ready',value:true})
  }
  await spectator.request(path,{action:'watch'})
  const start=await owner.request(path,{action:'start',revision:(await owner.request(path)).revision})
  const guestCards=(await guest.request(path)).hand.ownCards
  const foldedCards=(await third.request(path)).hand.ownCards
  const raised=await owner.request(path,{action:'move',revision:start.revision,move:{kind:'raise',to:start.hand.legal.raise.max}})
  const called=await guest.request(path,{action:'move',revision:raised.revision,move:{kind:'call'}})
  assert.equal(called.phase,'round')
  const before=await spectator.request(path)
  assert.deepEqual(before.hand.shownCards,[[],[],[]])
  assert.deepEqual(before.hand.board,[])
  await third.request(path,{action:'move',revision:called.revision,move:{kind:'fold'}})
  const after=await spectator.request(path)
  assert.equal(after.hand.result.reason,'showdown')
  assert.equal(after.hand.board.length,5)
  assert.deepEqual(after.hand.shownCards,[start.hand.ownCards,guestCards,[]])
  assert.equal(after.hand.result.scores[2],undefined)
  foldedCards.forEach(card=>assert.ok(!JSON.stringify(after).includes(JSON.stringify(card))))
})

test('paced poker exposes one bot action per beat and never advances the human turn',async t=>{
  let time=100_000
  const memory={rooms:new Map(),sessions:new Map()}
  const people=await service(t,{now:()=>time,pokerPacing:true},{load:()=>memory,save(){}})
  const host=await people()
  const bots=Array.from({length:3},()=>({character:'velvet',level:'regular'}))
  const c=await host.request('',{game:'poker',name:'Paced table',rule:'holdem',capacity:4,bots},201)
  const path='/'+c.id
  const hand=await host.request(path,{action:'start',revision:c.revision})
  assert.equal(hand.hand.turn,3)
  assert.equal(hand.turnDeadline,null)
  await host.request(path) // arm
  assert.equal(memory.rooms.get(c.id).hand.moves.length,0)
  time+=600
  assert.equal((await host.request(path)).hand.turn,3)
  time+=2500
  const human=await host.request(path)
  assert.equal(human.hand.turn,0)
  assert.equal(memory.rooms.get(c.id).hand.moves.length,1)
  assert.equal(human.turnDeadline,time+45000)
  const raised=await host.request(path,{action:'move',revision:human.revision,move:{kind:'raise',to:human.hand.legal.raise.max}})
  assert.equal(raised.phase,'round')
  assert.equal(raised.hand.turn,1)
  assert.equal(memory.rooms.get(c.id).hand.moves.length,2)
  await host.request(path) // arm the first bot's response
  time+=3000
  await host.request(path)
  assert.equal(memory.rooms.get(c.id).hand.moves.length,3)
  assert.equal((await host.request(path)).hand.turn,2)
  assert.equal(memory.rooms.get(c.id).hand.moves.length,3)
})

test('paced all-in reveals each street and an eliminated owner can watch bots keep dealing',async t=>{
  let time=200_000
  const memory={rooms:new Map(),sessions:new Map()}
  const people=await service(t,{now:()=>time,pokerPacing:true},{load:()=>memory,save(){}})
  const [host,viewer]=await Promise.all([people(),people()])
  const bots=Array.from({length:2},()=>({character:'velvet',level:'regular'}))
  const c=await host.request('',{game:'poker',name:'Paced live finale',rule:'holdem',capacity:3,bots},201)
  const path='/'+c.id
  await viewer.request(path,{action:'watch'})
  const start=await host.request(path)
  await host.request(path,{action:'start',revision:start.revision})
  const room=memory.rooms.get(c.id)
  // Seed a legal three-way all-in where the bots split both pots and the host busts.
  const cards='A♠ A♦ 2♥ A♥ A♣ 7♣ 4♣ 3♦ 5♠ 9♣ 6♥ J♦ Q♥ K♥'.split(' ')
  let locked=startHoldem([10,300,300],0,cards,10)
  locked=playHoldem(locked,0,{kind:'call'})
  locked=playHoldem(locked,1,{kind:'raise',to:300})
  locked=playHoldem(locked,2,{kind:'call'})
  assert.deepEqual(locked.stacks,[0,305,305])
  room.hand=locked
  room.pokerReveal={street:0,at:time+1100}
  const sizes=[0]
  let view=await viewer.request(path)
  for(const size of [3,4,5]){
    assert.equal(view.phase,'round')
    assert.equal(view.hand.result,null)
    assert.equal(view.session.completed,0)
    assert.deepEqual(view.hand.shownCards,locked.cards)
    time+=1200
    view=await viewer.request(path)
    sizes.push(view.hand.board.length)
    assert.equal(view.hand.board.length,size)
  }
  assert.deepEqual(sizes,[0,3,4,5])
  time+=1200
  const complete=await host.request(path)
  assert.equal(complete.hand.result.reason,'showdown')
  assert.equal(complete.hand.matchWinner,null)
  assert.equal(complete.pokerTempo,'autoplay')
  assert.equal(complete.seats[0].chips,0)
  assert.equal(complete.canStart,false)
  await host.request(path,{action:'pauseBots',value:true})
  time+=10000
  assert.equal((await viewer.request(path)).serial,1)
  await host.request(path,{action:'pauseBots',value:false})
  await viewer.request(path) // arm auto-deal
  time+=6600
  const playing=await host.request(path)
  assert.equal(playing.serial,2)
  assert.equal(playing.phase,'round')
  assert.deepEqual(playing.hand.ownCards,[])
  assert.equal(playing.hand.legal,null)
  assert.equal(playing.turnDeadline,null)
  await viewer.request(path) // arm one bot decision
  time+=3000
  await viewer.request(path)
  assert.equal(room.hand.moves.length,1)
  await host.request(path,{action:'close'})
  time+=10000
  await viewer.request(path,undefined,404)
})

test('poker crowns the only funded seat, locks the finished match, and resets explicitly',async t=>{
  const memory={rooms:new Map(),sessions:new Map()}
  const people=await service(t,{}, {load:()=>memory,save(){}})
  const [host,guest,viewer]=await Promise.all([people(),people(),people()])
  const initial=await host.request('',{game:'poker',name:'One survivor',capacity:3,rule:'holdem'},201)
  const path='/'+initial.id
  await guest.request(path,{action:'join'})
  await guest.request(path,{action:'ready',value:true})
  const opened=await host.request(path,{action:'start',revision:(await host.request(path)).revision})
  assert.equal(opened.hand.matchWinner,null)
  // Seed the same legal preflop position with a deterministic deal: AA beats KK.
  const cards='K♠ A♠ K♥ A♥ 4♣ 3♦ 5♠ 9♣ 6♥ J♦ Q♥ 2♥'.split(' ')
  memory.rooms.get(initial.id).hand=startHoldem([300,300,0],0,cards,10)
  const raised=await host.request(path,{action:'move',revision:opened.revision,move:{kind:'raise',to:300}})
  const ended=await guest.request(path,{action:'move',revision:raised.revision,move:{kind:'call'}})
  assert.equal(ended.hand.matchWinner,0)
  assert.equal(ended.hand.matchWinnerChips,600)
  assert.equal(ended.canStart,false)
  assert.equal((await viewer.request(path)).canSit,false)
  await viewer.request(path,{action:'join'},409)
  const reset=await host.request(path,{action:'newMatch'})
  assert.equal(reset.hand,null)
  assert.equal(reset.phase,'lobby')
  assert.equal((await viewer.request(path)).canSit,true)
})
