import {createHmac,randomBytes} from 'node:crypto'
import {rollDice,diceBand,spinSlots,slotCombination,dealMines,spinWheel,wheelPoints,rouletteColor,flightMultiplier,crashAfter} from '../src/features/spectator-alpha/practiceRules.ts'
import {cardTotal,shuffleBlackjack,isNatural} from '../src/features/spectator-alpha/blackjack.ts'
import {mahjongWall,startMahjong,mahjongComplete,drawTile,toss,canClaim} from '../src/features/spectator-alpha/mahjongRules.ts'

export const solos=['dice','slots','mines','wheel-of-fortune']
export const timed=['roulette','crash']
export const shared=['mahjong','blackjack']
export const supported=['poker',...solos,...shared,...timed]
export function initGame(game) {
  if(timed.includes(game)) return {epoch:Date.now(),seed:randomBytes(32),entries:new Map()}
  if(solos.includes(game)) return {score:0,round:0,history:[],opened:[],hit:null,mines:null}
  return null
}
function soloPlay(room,b,random,check){
  const s=room.state
  let result
  switch(room.game){
    case 'dice':
      check(['under','seven','over'].includes(b.pick),'Choose a prediction',400)
      s.dice=rollDice(random)
      s.pick=b.pick
      s.score+=Number(diceBand(s.dice[0]+s.dice[1])===b.pick)
      result=s.dice.join(' + ')+' · '+b.pick
      break
    case 'slots':
      s.symbols=spinSlots(random)
      s.score+=slotCombination(s.symbols)
      result=s.symbols.join(' · ')
      break
    case 'wheel-of-fortune':
      s.sector=spinWheel(random)
      s.score+=wheelPoints[s.sector]
      result='Sector '+(s.sector+1)+' · +'+wheelPoints[s.sector]
      break
    case 'mines': {
      const done=s.hit!==null || s.opened.length===22
      if(b.reset){
        check(done,'Finish the current field')
        s.mines=null;s.opened=[];s.hit=null
        return
      }
      check(!done && Number.isInteger(b.tile) && b.tile>=0 && b.tile<25 && !s.opened.includes(b.tile),'Choose an unopened cell')
      s.mines??=dealMines(b.tile,3,random)
      if(s.mines.includes(b.tile)) s.hit=b.tile
      else s.opened.push(b.tile)
      s.score=Math.max(s.score,s.opened.length)
      if(s.hit===null && s.opened.length<22)return
      result=s.opened.length+' / 22'
      break
    }
  }
  s.history=[{round:++s.round,result},...s.history].slice(0,10)
}

function startBlackjackTable(room,random) {
  const deck=shuffleBlackjack(random),hands=room.seats.map(()=>[]),dealer=[]
  for(let pass=0;pass<2;pass++){
    room.seats.forEach((id,i)=>{if(id)hands[i].push(deck.pop())})
    dealer.push(deck.pop())
  }
  const pending=room.seats.flatMap((id,i)=>id&&!isNatural(hands[i])&&!isNatural(dealer)?[i]:[])
  const state={deck,hands,dealer,pending,done:false,outcomes:[]}
  finishBlackjack(state)
  return state
}
function finishBlackjack(s) {
  if(s.pending.length)return
  if(s.hands.some(h=>h.length && !isNatural(h) && cardTotal(h)<=21))
    while(cardTotal(s.dealer)<17 && s.deck.length)s.dealer.push(s.deck.pop())
  s.done=true
  const dealer=cardTotal(s.dealer)
  s.outcomes=s.hands.map(h=>{
    if(!h.length)return null
    const mine=cardTotal(h)
    if(isNatural(h))return isNatural(s.dealer)?'draw':'player'
    if(isNatural(s.dealer)||mine>21)return 'dealer'
    return dealer>21||mine>dealer?'player':mine===dealer?'draw':'dealer'
  })
}
function playBlackjack(s,seat,body,check){
  check(s.pending[0]===seat && ['hit','stand'].includes(body.kind),'Wait for your blackjack turn')
  if(body.kind==='hit'){
    s.hands[seat].push(s.deck.pop())
    if(cardTotal(s.hands[seat])<21 && s.deck.length)return
  }
  s.pending.shift()
  finishBlackjack(s)
}
function mahjongAction(s,seat,b,check){
  const hand=s.hand
  if(hand.phase==='claim'){
    check(s.claims[0]===seat && ['win','pass'].includes(b.kind),'Wait for your claim')
    if(b.kind==='win')s.hand={...hand,winner:seat,phase:'done',winBy:'discard'}
    else if(s.claims.shift()!==undefined && !s.claims.length)s.hand=drawTile(hand,(hand.turn+1)%4)
  } else {
    check(hand.phase==='discard' && hand.turn===seat,'Wait for your discard')
    if(b.kind==='win'){
      check(mahjongComplete(hand.hands[seat]),'Hand is incomplete')
      s.hand={...hand,winner:seat,phase:'done',winBy:'draw'}
    } else {
      check(b.kind==='discard' && Number.isInteger(b.index) && hand.hands[seat][b.index]!==undefined,'Choose a tile in your hand')
      const next=toss(hand,seat,b.index)
      s.claims=[1,2,3].map(n=>(seat+n)%4).filter(i=>canClaim(next,i,next.claimTile))
      s.hand=s.claims.length?{...next,phase:'claim'}:drawTile(next,(seat+1)%4)
    }
  }
  s.done=s.hand.phase==='done'
}
export function tableTurn(room){
  if(!room.state || room.state.done)return null
  if(room.game==='mahjong')return room.state.claims[0]??room.state.hand.turn
  if(room.game==='blackjack')return room.state.pending[0]??null
  return null
}
export function startTable(room,random){
  room.dealt=[...room.seats]
  room.dealtNames=room.seats.map(id=>room.members.get(id)?.name)
  room.serial++
  room.state=room.game==='mahjong'?{hand:startMahjong(mahjongWall(random)),claims:[],done:false}:startBlackjackTable(room,random)
}
function clock(room,number){
  const roulette=room.game==='roulette',activeMs=roulette?12000:9000,cycle=activeMs+(roulette?6000:5000)
  const now=Date.now()-room.state.epoch
  const current=Math.floor(now/cycle)+1
  const round=number??current
  const sample=createHmac('sha256',room.state.seed).update(String(round)).digest().readUInt32BE()/2**32
  const offset=now-(round-1)*cycle,limit=crashAfter(sample)
  return {number:round,done:offset>=activeMs,seconds:Math.ceil(((offset>=activeMs?cycle:activeMs)-offset)/1000),
    slot:Math.floor(sample*37),crashed:offset>=limit,multiplier:flightMultiplier(Math.min(limit,offset))}
}
function timedPlay(room,id,b,check) {
  const c=clock(room),entries=room.state.entries
  let mine=entries.get(id)??[]
  mine=mine.filter(e=>e.round>=c.number-5)
  const current=mine.find(e=>e.round===c.number)
  if(b.kind==='land'){
    check(b.round===c.number && !c.crashed && current && current.landing===undefined,'Flight is unavailable')
    current.landing=c.multiplier
  }else{
    check(b.round===c.number+1 && ['register','cancel'].includes(b.kind),'Choose the displayed next round')
    mine=mine.filter(e=>e.round!==b.round)
    if(b.kind==='register'){
      check(room.game==='crash'||['green','red','black'].includes(b.pick),'Choose red, black or zero')
      mine.push({round:b.round,pick:b.pick})
    }
  }
  entries.set(id,mine)
}
export function otherPlay(room,id,body,random,check){
  if(timed.includes(room.game))return timedPlay(room,id,body,check)
  check(body.revision===room.revision,'State changed. Try again.')
  if(solos.includes(room.game)){
    check(room.owner===id,'Only the owner can play this game',403)
    soloPlay(room,body,random,check)
  }else{
    const seat=room.seats.indexOf(id)
    check(seat>=0 && tableTurn(room)===seat,'It is not your turn',403)
    if(room.game==='blackjack')playBlackjack(room.state,seat,body,check)
    else mahjongAction(room.state,seat,body,check)
  }
}
export function settleDepartures(room,remove,check){
  if(!room.state || !shared.includes(room.game))return
  // Mahjong players can finish their own turns before the seat is released.
  while(room.game==='blackjack' && !room.state.done && room.leaving.has(room.seats[tableTurn(room)]))
    playBlackjack(room.state,tableTurn(room),{kind:'stand'},check)
  if(room.state.done){
    for(const id of [...room.leaving])remove(room,id)
    room.ready.clear()
  }
}
export function clockRoster(room){
  const c=clock(room)
  const playing=[...room.state.entries].filter(([,entries])=>entries.some(e=>e.round===c.number)).map(([id])=>id)
  return {phase:c.done?'result':'round',playing}
}

export function otherView(room,id){
  const s=room.state
  if(solos.includes(room.game)){
    return {score:s.score,round:s.round,history:s.history,dice:s.dice,symbols:s.symbols,sector:s.sector,
      opened:s.opened,hit:s.hit,pick:s.pick,finished:s.hit!==null||s.opened.length===22}
  }
  if(timed.includes(room.game)){
    const c=clock(room), entries=s.entries.get(id)??[]
    const current=entries.find(e=>e.round===c.number),next=entries.find(e=>e.round===c.number+1)
    return {round:c.number,done:c.done,seconds:c.seconds,slot:c.done&&room.game==='roulette'?c.slot:null,
      crashed:room.game==='crash'&&c.crashed,multiplier:room.game==='crash'?c.multiplier:null,
      current:!!current,pick:current?.pick,next:!!next,nextPick:next?.pick,landing:current?.landing,
      history:Array.from({length:Math.min(5,c.number-1)},(_,i)=>{
        const old=clock(room,c.number-i-1)
        return {round:old.number,result:room.game==='roulette'?old.slot+' · '+rouletteColor(old.slot):'×'+old.multiplier.toFixed(2)}
      })}
  }
  if(!s)return null
  const seat=room.dealt.indexOf(id), mine=seat>=0 && room.seats[seat]===id
  if(room.game==='blackjack')
    return {round:room.serial,done:s.done,turn:tableTurn(room),ownCards:mine?s.hands[seat]:[],
      dealer:s.done?s.dealer:s.dealer.slice(0,1),outcomes:s.outcomes.map((outcome,i)=>({name:room.dealtNames[i],outcome})).filter(row=>row.outcome)}
  const h=s.hand
  return {round:room.serial,done:s.done,turn:tableTurn(room),discards:h.discards,wallCount:h.wall.length,
    ownTiles:mine?h.hands[seat]:[],canWin:mine && tableTurn(room)===seat && (h.phase==='claim'||mahjongComplete(h.hands[seat])),
    claiming:h.phase==='claim' && s.claims[0]===seat,winner:h.winner===null?null:room.dealtNames[h.winner]}
}
