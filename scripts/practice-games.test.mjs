import test from 'node:test'
import assert from 'node:assert/strict'
import {rollDice,diceBand,spinSlots,slotCombination,dealMines,spinWheel,rouletteColor,roundSample,crashAfter,flightMultiplier} from '../src/features/spectator-alpha/practiceRules.ts'
import {mahjongWall,startMahjong,mahjongComplete,mahjongDiscard,mahjongWin,mahjongPass} from '../src/features/spectator-alpha/mahjongRules.ts'

test('solo rules: valid rolls and slots, first mine click safe, valid wheel sectors',()=>{
  let i=0
  assert.deepEqual(rollDice(()=>[0,.999][i++]),[1,6])
  assert.deepEqual([2,7,12].map(diceBand),['under','seven','over'])
  assert.deepEqual(spinSlots(()=>0),['★','★','★'])
  assert.deepEqual([['★','★','★'],['★','♥','★'],['★','♥','♣']].map(slotCombination),[3,2,0])
  for(let n=0;n<25;n++){
    const mines=dealMines(n,3,()=>.13)
    assert.equal(new Set(mines).size,3)
    assert.ok(!mines.includes(n) && mines.every(m=>m>=0&&m<25))
  }
  assert.equal(spinWheel(()=>0),0)
  assert.equal(spinWheel(()=>.999),7)
})
test('roulette color distribution and stable random timed rounds',()=>{
  const counts={green:0,red:0,black:0}
  for(let n=0;n<37;n++) counts[rouletteColor(n)]++
  assert.deepEqual(counts,{green:1,red:18,black:18})
  const samples=Array.from({length:400},(_,i)=>roundSample(48971,i+1))
  assert.equal(new Set(samples).size,400)
  assert.ok(samples.every(x=>x>=0&&x<1))
  assert.equal(samples[100],roundSample(48971,101))
  assert.equal(flightMultiplier(0),1)
  assert.ok(flightMultiplier(crashAfter(.9))>flightMultiplier(crashAfter(.5)))
})
test('mahjong parses legal shapes, rejects cross-suit sequences and impossible duplicates',()=>{
  assert.equal(mahjongComplete([0,1,2,3,4,5,9,10,11,27,27,27,31,31]),true)
  assert.equal(mahjongComplete([7,8,9,3,4,5,12,13,14,27,27,27,31,31]),false)
  assert.equal(mahjongComplete([0,0,1,1,2,2,3,3,4,4,5,5,13,13]),true)
  assert.equal(mahjongComplete([0,0,8,9,17,18,26,27,28,29,30,31,32,33]),true)
  assert.equal(mahjongComplete([0,0,0,0,0,1,2,3,4,5,13,13,13,13]),false)
})
test('mahjong matches have 136 tiles and finish without getting stuck',()=>{
  for(let run=0;run<16;run++){
    let seed=run+123
    const wall=mahjongWall(()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296))
    for(let i=0;i<34;i++) assert.equal(wall.filter(t=>t===i).length,4)
    let game=startMahjong(wall)
    assert.deepEqual(game.hands.map(h=>h.length),[14,13,13,13])
    assert.equal(mahjongDiscard(game,100),game)
    let steps=0
    while(game.phase!=='done' && steps++<40){
      const next=game.phase==='claim' ? (run%2?mahjongPass(game):mahjongWin(game)) :
        mahjongComplete(game.hands[0])?mahjongWin(game):mahjongDiscard(game,steps%game.hands[0].length)
      assert.notEqual(game,next)
      game=next
      assert.equal(game.hands.flat().length+game.discards.flat().length+game.wall.length,136)
    }
    assert.equal(game.phase,'done')
  }
})
