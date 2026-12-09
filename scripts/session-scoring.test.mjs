import test from 'node:test'
import assert from 'node:assert/strict'
import {initGame,otherPlay,otherView,sessionProgress,startTimedRound} from '../server/games.mjs'
import {roulettePredictionPoints} from '../src/features/network-rooms/sessionScoring.ts'

const check=(condition,message)=>{if(!condition)throw Error(message)}
function solo(game){
  const room={game,owner:'owner',state:initGame(game),members:new Map([['owner',{name:'Host'}]]),revision:0}
  const play=(body,values=[0])=>{let i=0;otherPlay(room,'owner',{revision:0,...body},()=>values[i++]??0,check)}
  return {room,play,view:()=>otherView(room,'owner')}
}
test('Dice settles only after deciding; an exact seven earns four points',()=>{
  const {play,view,room}=solo('dice')
  play({pick:'seven'},[0,0.5])
  assert.deepEqual(view().dice,[1,4])
  assert.equal(sessionProgress(room).completed,0)
  play({kind:'reroll',die:0},[0.4,0])
  assert.deepEqual(view().dice,[3,4])
  assert.equal(view().score,4)
  assert.equal(sessionProgress(room).completed,1)
  assert.throws(()=>play({kind:'reroll',die:0}))
})
test('Slots retain exactly the held reels on a respin',()=>{
  const {play,view}=solo('slots')
  play({},[0,0,0.9])
  const prior=view().symbols
  assert.throws(()=>play({kind:'respin',hold:[0,1,2]}))
  play({kind:'respin',hold:[0,1]},[0.4,0.9,0])
  assert.deepEqual(view().symbols,[prior[0],prior[1],prior[0]])
  assert.equal(view().history[0].points,3)
})
test('Mines keeps points locked in a previous field',()=>{
  const {play,view,room}=solo('mines')
  play({tile:0})
  play({kind:'bank'})
  assert.equal(view().score,1)
  play({reset:true})
  play({tile:0})
  play({tile:1})
  assert.equal(view().hit,1)
  assert.equal(view().score,1)
  assert.equal(sessionProgress(room).completed,2)
})
test('Wheel pays a stronger prediction bonus and finalizes once',()=>{
  const {play,view}=solo('wheel-of-fortune')
  play({pick:'peak'},[0])
  play({kind:'respin'},[0.2])
  assert.equal(view().score,13)
  assert.equal(view().spinCount,2)
  assert.equal(view().round,1)
})
test('Roulette covers parity, dozens, exact numbers and zero',()=>{
  assert.equal(roulettePredictionPoints('even',0),0)
  assert.equal(roulettePredictionPoints('green',0),8)
  assert.equal(roulettePredictionPoints('n:0',0),12)
  assert.equal(roulettePredictionPoints('n:37',37),0)
  assert.equal(roulettePredictionPoints('second-dozen',13),3)
  assert.equal(roulettePredictionPoints('second-dozen',25),0)
  assert.equal(roulettePredictionPoints('odd',13),2)
})
test('Crash auto-landing waits for its target and settles across rounds',t=>{
  t.mock.timers.enable({apis:['Date'],now:0})
  const room={game:'crash',state:initGame('crash'),members:new Map([['p',{name:'Player'}]])}
  room.state.seed=Buffer.alloc(32,2)
  otherPlay(room,'p',{kind:'register',round:1,target:1.2},Math.random,check)
  startTimedRound(room,check)
  assert.equal(otherView(room,'p').landing,undefined)
  t.mock.timers.tick(1000)
  assert.equal(otherView(room,'p').landing,1.2)
  t.mock.timers.tick(8000)
  assert.equal(sessionProgress(room).scores[0].score,2)
  startTimedRound(room,check)
  assert.equal(sessionProgress(room).scores[0].score,2)
})
test('Mahjong offers Pon before Chi, then exposes only the claimed set',()=>{
  const seats=['east','south','west','north']
  const room={game:'mahjong',seats,dealt:seats,dealtNames:seats,serial:1,revision:0,
    state:{hand:{hands:[[4,27],[2,3,28],[4,4,29],[30]],wall:[7],discards:[[],[],[],[]],turn:0,
      phase:'discard',winner:null,claimTile:null,drawnTile:4,winBy:null},claims:[],done:false}}
  const play=(id,body)=>otherPlay(room,id,{revision:0,...body},Math.random,check)
  play('east',{kind:'discard',index:0})
  assert.equal(otherView(room,'west').claimPon,true)
  assert.deepEqual(otherView(room,'south').chiPairs,[])
  assert.deepEqual(otherView(room,'viewer').ownTiles,[])
  play('west',{kind:'pass'})
  assert.deepEqual(otherView(room,'south').chiPairs,[[2,3]])
  play('south',{kind:'chi',choice:0})
  const view=otherView(room,'viewer')
  assert.deepEqual(view.melds[1],[[2,3,4]])
  assert.deepEqual(view.discards[0],[])
  assert.equal(view.turn,1)
  assert.deepEqual(view.ownTiles,[])
  assert.deepEqual(otherView(room,'south').ownTiles,[28])
})
test('Blackjack Double draws once, ends the turn and doubles the score',()=>{
  const room={game:'blackjack',seats:['p'],dealt:['p'],dealtNames:['Player'],serial:1,revision:0,
    members:new Map([['p',{name:'Player'}]]),state:{hands:[['5♠','6♥']],dealer:['10♣','7♣'],
      deck:['4♦','K♥'],pending:[0],outcomes:[],done:false,doubled:[]}}
  assert.equal(otherView(room,'p').canDouble,true)
  otherPlay(room,'p',{kind:'double',revision:0},Math.random,check)
  const after=otherView(room,'p')
  assert.equal(after.turn,null)
  assert.deepEqual(after.ownCards,['5♠','6♥','K♥'])
  assert.deepEqual(after.outcomes,[{name:'Player',outcome:'player'}])
  assert.equal(sessionProgress(room).scores[0].score,4)
  assert.deepEqual(otherView(room,'viewer').ownCards,[])
})
