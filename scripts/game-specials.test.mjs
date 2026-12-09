import test from 'node:test'
import assert from 'node:assert/strict'
import {soloSpecial,blackjackSpecial,timedSpecial,mahjongSpecial} from '../src/features/spectator-alpha/gameSpecialEvents.ts'
import {startBlackjack,playBlackjack} from '../src/features/spectator-alpha/blackjack.ts'
import {mahjongReady,mahjongDiscard} from '../src/features/spectator-alpha/mahjongRules.ts'

const room={id:'dice',round:1,dice:[6,6],dicePick:'over',opened:[],safeCells:22,hit:null}
test('Dice requires actual double six and correct prediction',()=>{
  assert.equal(soloSpecial(room)?.title,'ДВЕ ШЕСТЁРКИ!')
  assert.equal(soloSpecial({...room,dicePick:'seven'}),null)
  assert.equal(soloSpecial({...room,dice:[5,6]}),null)
  assert.equal(soloSpecial({...room,round:0}),null)
})
test('Slots, Mines and Wheel cue only on their top outcomes',()=>{
  assert.equal(soloSpecial({...room,id:'slots',symbols:['★','★','★']})?.title,'ТРИ В РЯД!')
  assert.equal(soloSpecial({...room,id:'slots',symbols:['★','★','7']}),null)
  const opened=Array.from({length:22},(_,i)=>i)
  assert.equal(soloSpecial({...room,id:'mines',opened})?.title,'ПОЛЕ ЧИСТО!')
  assert.equal(soloSpecial({...room,id:'mines',opened:opened.slice(1)}),null)
  assert.equal(soloSpecial({...room,id:'mines',opened,hit:23}),null)
  assert.equal(soloSpecial({...room,id:'wheel-of-fortune',sector:1})?.title,'ГЛАВНЫЙ СЕКТОР!')
  assert.equal(soloSpecial({...room,id:'wheel-of-fortune',sector:4}),null)
})
test('Only a winning opening blackjack is announced, not a draw or 21 after a hit',()=>{
  assert.equal(blackjackSpecial(1,startBlackjack(['A♠','7♦','K♠','J♦']))?.title,'БЛЭКДЖЕК!')
  assert.equal(blackjackSpecial(1,startBlackjack(['A♠','A♦','K♠','J♦'])),null)
  assert.equal(blackjackSpecial(1,playBlackjack(startBlackjack(['6♠','7♦','5♠','J♦','K♠']),'hit')),null)
})
test('Tenpai is detected on the 13 tiles left by the player’s discard',()=>{
  const ready=[0,1,2,3,4,5,9,10,11,27,27,27,31]
  assert.equal(mahjongReady(ready),true)
  assert.equal(mahjongReady([0,2,4,6,8,10,12,14,16,18,20,22,24]),false)
  assert.equal(mahjongReady([...ready,33]),false)
  const game={hands:[[...ready,33],[],[],[]],wall:[],discards:[[],[],[],[]],turn:0,
    phase:'discard',winner:null,claimTile:null,drawnTile:33,winBy:null}
  const out=mahjongDiscard(game,13)
  assert.equal(out.readyOnDiscard,true)
  assert.equal(game.readyOnDiscard,undefined)
  assert.equal(mahjongSpecial(1,!!out.readyOnDiscard)?.title,'ТЭНПАЙ!')
})
test('Timed games never show future zero or announce an unconfirmed flight exit',()=>{
  assert.equal(timedSpecial('roulette',5,false,0),null)
  assert.equal(timedSpecial('roulette',5,true,17),null)
  assert.equal(timedSpecial('roulette',5,true,0)?.title,'ЗЕРО!')
  assert.equal(timedSpecial('crash',5,false,0),null)
  assert.equal(timedSpecial('crash',5,false,0,1.99),null)
  assert.equal(timedSpecial('crash',5,false,0,2)?.title,'ТОЧНЫЙ ВЫХОД!')
})
