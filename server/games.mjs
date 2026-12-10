import {createHmac,randomBytes} from 'node:crypto'
import {rollDice,diceBand,spinSlots,slotCombination,dealMines,spinWheel,wheelPoints,rouletteColor,flightMultiplier,crashAfter} from '../src/features/spectator-alpha/practiceRules.ts'
import {cardTotal,shuffleBlackjack,isNatural} from '../src/features/spectator-alpha/blackjack.ts'
import {roulettePredictions,roulettePredictionPoints} from '../src/features/network-rooms/sessionScoring.ts'
import {mahjongWall,startMahjong,mahjongComplete,drawTile,toss,canClaim} from '../src/features/spectator-alpha/mahjongRules.ts'

export const solos=['dice','slots','mines','wheel-of-fortune']
export const timed=['roulette','crash']
export const shared=['mahjong','blackjack']
export const supported=['poker',...solos,...shared,...timed]
export function initGame(game) {
  if(timed.includes(game)) return {epoch:null,round:0,seed:randomBytes(32),entries:new Map()}
  if(solos.includes(game)) return {score:0,round:0,history:[],opened:[],hit:null,mines:null}
  return null
}
function soloPlay(room,b,random,check){
  const s=room.state
  let result,points=0
  if(room.game==='mines'){
    const done=s.banked||s.hit!==null||s.opened.length===22
    if(b.reset){
      check(done,'Finish the current field')
      s.mines=null;s.opened=[];s.hit=null;s.banked=false
      return
    }
    check(!done,'Start the next field first')
    if(b.kind==='bank'){
      check(s.opened.length>0,'Open a safe cell first')
      s.banked=true;points=s.opened.length;result='Secured '+points+' safe tiles'
    }else{
      check(Number.isInteger(b.tile)&&b.tile>=0&&b.tile<25&&!s.opened.includes(b.tile),'Choose an unopened cell')
      s.mines??=dealMines(b.tile,3,random)
      if(s.mines.includes(b.tile))s.hit=b.tile
      else s.opened.push(b.tile)
      if(s.hit===null&&s.opened.length<22)return
      points=s.hit===null?22:0
      result=s.hit===null?'Cleared all 22 tiles':'Mine hit · field lost'
    }
  }else{
    if(!s.pending){
      check(!b.kind||b.kind==='begin','Start another round first')
      if(room.game==='dice'){
        check(['under','seven','over'].includes(b.pick),'Choose a prediction',400)
        s.dice=[...rollDice(random)];s.pick=b.pick;s.rerolledDie=undefined
      }else if(room.game==='slots'){
        s.symbols=spinSlots(random);s.slotsLastHeld=[]
        s.slotsReelTurns=(s.slotsReelTurns??[0,0,0]).map(n=>n+1)
      }
      else{
        check(['low','high','peak'].includes(b.pick),'Choose a sector prediction',400)
        s.pick=b.pick;s.sector=spinWheel(random);s.spinCount=(s.spinCount??0)+1
      }
      s.pending=true
      return
    }
    if(room.game==='dice'){
      check(b.kind==='bank'||b.kind==='reroll'&&[0,1].includes(b.die),'Keep the dice or reroll one die')
      if(b.kind==='reroll'){s.dice[b.die]=rollDice(random)[0];s.rerolledDie=b.die}
      const sum=s.dice[0]+s.dice[1]
      points=diceBand(sum)===s.pick?(s.pick==='seven'?4:2):0
      result=s.dice.join(' + ')+' = '+sum+(b.kind==='reroll'?' · rerolled':' · kept')
    }else if(room.game==='slots'){
      check(b.kind==='bank'||b.kind==='respin'&&Array.isArray(b.hold)&&b.hold.length<=2&&new Set(b.hold).size===b.hold.length&&b.hold.every(i=>[0,1,2].includes(i)),'Collect or hold up to two reels')
      if(b.kind==='respin'){
        s.symbols=spinSlots(random).map((symbol,i)=>b.hold.includes(i)?s.symbols[i]:symbol)
        s.slotsLastHeld=b.hold
        s.slotsReelTurns=(s.slotsReelTurns??[0,0,0]).map((n,i)=>b.hold.includes(i)?n:n+1)
      }
      points=slotCombination(s.symbols)
      result=s.symbols.join(' · ')+(b.kind==='respin'?' · respun':' · collected')
    }else{
      check(b.kind==='bank'||b.kind==='respin','Keep the sector or spin again')
      if(b.kind==='respin'){s.sector=spinWheel(random);s.spinCount=(s.spinCount??0)+1}
      const value=wheelPoints[s.sector]
      const correct=s.pick==='peak'?value===7:s.pick==='low'?value<=4:value>=5
      points=value+(correct?(s.pick==='peak'?6:3):0)
      result='Sector '+(s.sector+1)+' · '+(correct?'prediction hit':'base points')
    }
    s.pending=false
  }
  s.score+=points
  s.history=[{round:++s.round,result,points},...s.history].slice(0,10)
}

const blackjackDealMs=300, blackjackFlipMs=520, blackjackDealerMs=640
function startBlackjackTable(room,random,at) {
  const deck=shuffleBlackjack(random),hands=room.seats.map(()=>[]),dealer=[]
  if(room.blackjackPaced){
    const steps=room.seats.flatMap((id,seat)=>id?[seat]:[]).concat(null)
    return {deck,hands,dealer,pending:[],done:false,outcomes:[],doubled:[],
      stage:'dealing',dealSteps:[...steps,...steps],cardAt:at+blackjackDealMs,dealerHidden:false}
  }
  for(let pass=0;pass<2;pass++){
    room.seats.forEach((id,i)=>{if(id)hands[i].push(deck.pop())})
    dealer.push(deck.pop())
  }
  const pending=room.seats.flatMap((id,i)=>id&&!isNatural(hands[i])&&!isNatural(dealer)?[i]:[])
  const state={deck,hands,dealer,pending,done:false,outcomes:[],doubled:[]}
  finishBlackjack(state)
  return state
}
function finishBlackjack(s) {
  if(s.pending.length)return
  if(blackjackDealerMustPlay(s))
    while(cardTotal(s.dealer)<17 && s.deck.length)s.dealer.push(s.deck.pop())
  scoreBlackjack(s)
}
function blackjackDealerMustPlay(s){
  return s.hands.some(h=>h.length && !isNatural(h) && cardTotal(h)<=21)
}
function scoreBlackjack(s) {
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
function blackjackDealerTurn(s,at){
  s.stage='dealer'
  s.cardAt=at+blackjackFlipMs
}
export function advanceBlackjackCards(room,at){
  const s=room.state
  if(!s || !['dealing','dealer'].includes(s.stage) || at<s.cardAt)return false
  if(s.stage==='dealing'){
    const seat=s.dealSteps.shift()
    if(seat===null){
      s.dealer.push(s.deck.pop())
      s.dealerHidden=s.dealer.length===2
    }else s.hands[seat].push(s.deck.pop())
    if(s.dealSteps.length)s.cardAt=at+blackjackDealMs
    else{
      s.pending=room.dealt.flatMap((id,i)=>id&&!isNatural(s.hands[i])&&!isNatural(s.dealer)?[i]:[])
      if(s.pending.length){s.stage='player'; s.cardAt=null}
      else blackjackDealerTurn(s,at)
    }
  }else if(s.dealerHidden){
    s.dealerHidden=false
    s.cardAt=at+blackjackDealerMs
  }else if(blackjackDealerMustPlay(s) && cardTotal(s.dealer)<17 && s.deck.length){
    s.dealer.push(s.deck.pop())
    s.cardAt=at+blackjackDealerMs
  }else{
    scoreBlackjack(s)
    s.stage='result'
    s.cardAt=null
  }
  return true
}
function playBlackjack(s,seat,body,check,at){
  check(s.pending[0]===seat && ['hit','stand','double'].includes(body.kind),'Wait for your blackjack turn')
  if(body.kind==='double'){
    check(s.hands[seat].length===2,'Double is available on the opening two cards only')
    ;(s.doubled??=[]).push(seat)
  }
  if(body.kind==='hit'||body.kind==='double'){
    s.hands[seat].push(s.deck.pop())
    if(body.kind==='hit' && cardTotal(s.hands[seat])<21 && s.deck.length)return
  }
  s.pending.shift()
  if(!s.stage)finishBlackjack(s)
  else if(!s.pending.length)blackjackDealerTurn(s,at)
}
function chiPairs(tiles,tile){
  if(tile>=27)return []
  const suit=Math.floor(tile/9)
  return [tile-2,tile-1,tile].filter(start=>start>=suit*9&&start+2<suit*9+9)
    .map(start=>[start,start+1,start+2].filter(v=>v!==tile)).filter(pair=>pair.every(v=>tiles.includes(v)))
}
function activeClaim(s){
  const first=s.claims[0]
  return Number.isInteger(first)?{seat:first,kind:'win'}:first
}
function afterMahjongDiscard(s,hand,seat){
  const order=[1,2,3].map(step=>(seat+step)%4)
  const tile=hand.claimTile
  const won=order.filter(i=>canClaim(hand,i,tile,s.melds[i].length)).map(i=>({seat:i,kind:'win'}))
  const pon=order.filter(i=>s.melds[i].length<4&&hand.hands[i].filter(v=>v===tile).length>=2).map(i=>({seat:i,kind:'pon'}))
  const neighbor=order[0]
  const pairs=s.melds[neighbor].length<4?chiPairs(hand.hands[neighbor],tile):[]
  s.claims=[...won,...pon,...(pairs.length?[{seat:neighbor,kind:'chi',pairs}]:[])]
  return s.claims.length?{...hand,phase:'claim'}:drawTile(hand,neighbor)
}
function mahjongAction(s,seat,b,check){
  const hand=s.hand
  s.melds??=[[],[],[],[]]
  if(hand.phase==='claim'){
    const claim=activeClaim(s)
    check(claim?.seat===seat && (b.kind==='pass'||b.kind===claim.kind),'Wait for your claim')
    if(b.kind==='win')s.hand={...hand,winner:seat,phase:'done',winBy:'discard'}
    else if(b.kind==='pass'){
      s.claims.shift()
      if(!s.claims.length)s.hand=drawTile(hand,(hand.turn+1)%4)
    }else{
      const used=b.kind==='pon'?[hand.claimTile,hand.claimTile]:claim.pairs[b.choice]
      check(used?.length===2,'Choose an offered sequence')
      const own=[...hand.hands[seat]]
      for(const tile of used){
        const index=own.indexOf(tile)
        check(index>=0,'Claim tiles unavailable')
        own.splice(index,1)
      }
      s.melds[seat].push([...used,hand.claimTile].sort((a,b)=>a-b))
      s.claims=[]
      s.hand={...hand,phase:'discard',turn:seat,drawnTile:null,claimTile:null,
        hands:hand.hands.map((tiles,i)=>i===seat?own:tiles),
        discards:hand.discards.map((tiles,i)=>i===hand.turn?tiles.slice(0,-1):tiles)}
    }
  } else {
    check(hand.phase==='discard' && hand.turn===seat,'Wait for your discard')
    if(b.kind==='win'){
      check(hand.drawnTile!==null&&mahjongComplete(hand.hands[seat],s.melds[seat].length),'Hand is incomplete')
      s.hand={...hand,winner:seat,phase:'done',winBy:'draw'}
    } else {
      check(b.kind==='discard' && Number.isInteger(b.index) && hand.hands[seat][b.index]!==undefined,'Choose a tile in your hand')
      s.hand=afterMahjongDiscard(s,toss(hand,seat,b.index),seat)
    }
  }
  s.done=s.hand.phase==='done'
}

export function tableTurn(room){
  if(!room.state || room.state.done)return null
  if(room.game==='mahjong')return activeClaim(room.state)?.seat??room.state.hand.turn
  if(room.game==='blackjack')return !room.state.stage||room.state.stage==='player'?room.state.pending[0]??null:null
  return null
}
export function startTable(room,random,at=Date.now()){
  room.dealt=[...room.seats]
  room.dealtNames=room.seats.map(id=>room.members.get(id)?.name)
  room.serial++
  room.state=room.game==='mahjong'?{hand:startMahjong(mahjongWall(random),(room.serial-1)%4),claims:[],melds:[[],[],[],[]],done:false}:startBlackjackTable(room,random,at)
}
function clock(room,number){
  const state=room.state, roulette=room.game==='roulette', activeMs=roulette?12000:9000
  // Existing saves used a repeating clock. Keep its current round, then wait for the owner.
  if(state.round===undefined){
    const cycle=activeMs+(roulette?6000:5000)
    state.round=Math.max(1,Math.floor((Date.now()-state.epoch)/cycle)+1)
    state.epoch+=(state.round-1)*cycle
  }
  const round=number??state.round
  const offset=round===state.round ? Math.max(0,Date.now()-(state.epoch??Date.now())) : activeMs
  const done=round===0||offset>=activeMs
  const sample=createHmac('sha256',state.seed).update(String(round)).digest().readUInt32BE()/2**32
  const limit=crashAfter(sample)
  return {number:round,done,seconds:done?0:Math.ceil((activeMs-offset)/1000),
    slot:Math.floor(sample*37),crashed:round>0&&(done||offset>=limit),multiplier:flightMultiplier(Math.min(limit,offset))}
}
export function startTimedRound(room,check) {
  const c=clock(room)
  check(c.done,'Finish the current round first')
  recordCompletedGame(room)
  room.state.round=c.number+1
  room.state.epoch=Date.now()
  for (const [id,entries] of room.state.entries) {
    const next=entries.filter(entry=>entry.round>=room.state.round-5)
    if(next.length) room.state.entries.set(id,next)
    else room.state.entries.delete(id)
  }
}
function timedPlay(room,id,b,check) {
  const c=clock(room),entries=room.state.entries
  let mine=entries.get(id)??[]
  mine=mine.filter(e=>e.round>=c.number-5)
  const current=mine.find(e=>e.round===c.number)
  if(b.kind==='land'){
    check(c.number>0 && !c.done && b.round===c.number && !c.crashed && current && landingFor(current,c)===undefined,'Flight is unavailable')
    current.landing=c.multiplier
  }else{
    check(b.round===c.number+1 && ['register','cancel'].includes(b.kind),'Choose the displayed next round')
    mine=mine.filter(e=>e.round!==b.round)
    if(b.kind==='register'){
      check(room.game==='crash'||typeof b.pick==='string'&&(Object.hasOwn(roulettePredictions,b.pick)&&b.pick!=='number'||/^n:(?:[0-9]|[12][0-9]|3[0-6])$/.test(b.pick)),'Choose a valid roulette prediction')
      check(room.game!=='crash'||b.target===undefined||[1.2,1.5,2,3,4].includes(b.target),'Choose a valid auto-land target')
      mine.push({round:b.round,pick:b.pick,target:b.target})
    }
  }
  entries.set(id,mine)
}
export function otherPlay(room,id,body,random,check,at=Date.now()){
  if(timed.includes(room.game)){recordCompletedGame(room);return timedPlay(room,id,body,check)}
  check(body.revision===room.revision,'State changed. Try again.')
  if(solos.includes(room.game)){
    check(room.owner===id,'Only the owner can play this game',403)
    soloPlay(room,body,random,check)
  }else{
    const seat=room.seats.indexOf(id)
    check(seat>=0 && tableTurn(room)===seat,'It is not your turn',403)
    if(room.game==='blackjack')playBlackjack(room.state,seat,body,check,at)
    else mahjongAction(room.state,seat,body,check)
  }
}
export function settleDepartures(room,remove,check){
  if(!room.state || !shared.includes(room.game))return
  // Mahjong players can finish their own turns before the seat is released.
  while(room.game==='blackjack' && !room.state.stage && !room.state.done && room.leaving.has(room.seats[tableTurn(room)]))
    playBlackjack(room.state,tableTurn(room),{kind:'stand'},check)
  if(room.state.done){
    for(const id of [...room.leaving])remove(room,id)
    if(!room.state.stage)room.ready.clear()
  }
}
export function clockRoster(room){
  const c=clock(room)
  const playing=[...room.state.entries].filter(([,entries])=>entries.some(e=>e.round===c.number)).map(([id])=>id)
  return {phase:c.number===0?'lobby':c.done?'result':'round',playing}
}

export function otherView(room,id){
  const s=room.state
  if(solos.includes(room.game)){
    return {score:s.score,round:s.round,history:s.history,dice:s.dice,symbols:s.symbols,sector:s.sector,...(room.game==='dice'?{rerolledDie:s.rerolledDie}:{}),...(room.game==='slots'?{slotsReelTurns:s.slotsReelTurns,slotsLastHeld:s.slotsLastHeld}:{}),
      opened:s.opened,hit:s.hit,...(room.game==='mines'&&s.hit!==null?{visibleMines:s.mines}:{}),pick:s.pick,pending:!!s.pending,spinCount:s.spinCount??s.round,banked:!!s.banked,finished:!!s.banked||s.hit!==null||s.opened.length===22}
  }
  if(timed.includes(room.game)){
    const c=clock(room), entries=s.entries.get(id)??[]
    const current=entries.find(e=>e.round===c.number),next=entries.find(e=>e.round===c.number+1)
    const roulettePlayers=room.game==='roulette'?[...room.members].flatMap(([player,profile])=>{
      const rounds=s.entries.get(player)??[]
      const entry=rounds.find(e=>e.round===c.number)
      const queued=rounds.some(e=>e.round===c.number+1)
      if(player!==room.owner&&!entry&&!queued)return []
      // Show participation, never somebody else's prediction.
      return [{id:player,name:profile.name,character:profile.character,host:player===room.owner,mine:player===id,
        active:!!entry,queued,...(entry&&c.done?{points:roulettePredictionPoints(entry.pick,c.slot)}:{})}]
    }):undefined
    return {round:c.number,done:c.done,seconds:c.seconds,slot:c.number>0&&c.done&&room.game==='roulette'?c.slot:null,
      ...(roulettePlayers?{roulettePlayers}:{}),
      crashed:room.game==='crash'&&c.crashed,multiplier:room.game==='crash'?c.multiplier:null,
      current:!!current,pick:current?.pick,next:!!next,nextPick:next?.pick,nextTarget:next?.target,target:current?.target,landing:landingFor(current,c),
      points:current&&c.done?(room.game==='roulette'?roulettePredictionPoints(current.pick,c.slot):flightPoints(current,c)):undefined,
      history:Array.from({length:Math.min(5,Math.max(0,c.number-1))},(_,i)=>{
        const old=clock(room,c.number-i-1)
        return {round:old.number,result:room.game==='roulette'?old.slot+' · '+rouletteColor(old.slot):'×'+old.multiplier.toFixed(2)}
      })}
  }
  if(!s)return null
  const seat=room.dealt.indexOf(id), mine=seat>=0 && room.seats[seat]===id
  if(room.game==='blackjack'){
    const turn=tableTurn(room)
    // Hands on the blackjack table are face up; never send the deck or dealer hole card.
    const players=s.hands.map((cards,i)=>{
      if(!cards.length)return null
      const member=room.members.get(room.dealt[i])
      return {id:room.dealt[i],name:room.dealtNames[i],character:member?.character,bot:!!member?.botLevel,
        cards,pending:s.pending.includes(i),
        ...(s.done?{outcome:s.outcomes[i]}:{})}
    })
    return {round:room.serial,done:s.done,turn,players,ownCards:mine?s.hands[seat]:[],
      ...(s.stage?{stage:s.stage,dealerHidden:s.dealerHidden,botThinking:s.stage==='player'&&!!room.members.get(room.seats[turn])?.botLevel,nextDealAt:room.blackjackNextDealAt??null}:{}),
      dealer:(s.stage?!s.dealerHidden:s.done)?s.dealer:s.dealer.slice(0,1),canDouble:mine&&turn===seat&&s.hands[seat].length===2,outcomes:s.outcomes.map((outcome,i)=>({name:room.dealtNames[i],outcome})).filter(row=>row.outcome)}
  }
  const h=s.hand,melds=s.melds??[[],[],[],[]]
  const claim=mine&&h.phase==='claim'&&activeClaim(s)?.seat===seat?activeClaim(s):null
  return {round:room.serial,done:s.done,turn:tableTurn(room),discards:h.discards,wallCount:h.wall.length,melds,
    ownTiles:mine?h.hands[seat]:[],ownMelds:mine?melds[seat].length:0,
    canWin:claim?.kind==='win'||mine&&tableTurn(room)===seat&&h.phase==='discard'&&h.drawnTile!==null&&mahjongComplete(h.hands[seat],melds[seat].length),
    claiming:!!claim,claimPon:claim?.kind==='pon',chiPairs:claim?.kind==='chi'?claim.pairs:[],
    claimTile:h.phase==='claim'?h.claimTile:null,winner:h.winner===null?null:room.dealtNames[h.winner]}
}

function landingFor(entry,c){
  if(!entry)return
  return entry.landing??(entry.target!==undefined&&entry.target<=c.multiplier?entry.target:undefined)
}
function flightPoints(entry,c){return Math.floor((landingFor(entry,c)??0)*2)}
function finishedRound(room){
  if(room.game==='poker')return room.hand?.result?room.serial:Math.max(0,room.serial-1)
  if(timed.includes(room.game)){const c=clock(room);return c.done?c.number:Math.max(0,c.number-1)}
  if(solos.includes(room.game))return room.state.round
  return room.state?.done?room.serial:Math.max(0,room.serial-1)
}
function resultEntries(room){
  const s=room.state
  if(timed.includes(room.game)){
    const c=clock(room)
    if(!c.done||c.number===0)return []
    return [...s.entries].flatMap(([id,entries])=>{
      const entry=entries.find(x=>x.round===c.number)
      return entry?[[id,room.game==='roulette'?roulettePredictionPoints(entry.pick,c.slot):flightPoints(entry,c)]]:[]
    })
  }
  if(room.game==='blackjack'&&s?.done)return room.dealt.flatMap((id,i)=>id?[[id,(s.outcomes[i]==='player'?2:s.outcomes[i]==='draw'?1:0)*((s.doubled??[]).includes(i)?2:1)]]:[])
  if(room.game==='mahjong'&&s?.done)return room.dealt.flatMap((id,i)=>id?[[id,s.hand.winner===i?(s.hand.winBy==='draw'?3:2):0]]:[])
  return []
}
export function recordCompletedGame(room){
  if(!shared.includes(room.game)&&!timed.includes(room.game))return
  const serial=finishedRound(room)
  if(!serial||serial<=(room.sessionBook?.serial??0))return
  const rows=resultEntries(room)
  if(!rows.length&&!(room.state?.done||timed.includes(room.game)&&clock(room).done))return
  const book=room.sessionBook??={serial:0,scores:new Map()}
  for(const [id,delta] of rows){
    const player=book.scores.get(id)??{name:room.members.get(id)?.name??'Player',score:0,rounds:0}
    book.scores.set(id,{...player,score:player.score+delta,rounds:player.rounds+1})
  }
  book.serial=serial
}
export function sessionProgress(room){
  const completed=finishedRound(room)
  if(room.game==='poker')return {completed,unit:'chips',scores:room.seats.flatMap((id,i)=>id?[{name:room.members.get(id)?.name,score:room.hand&&!room.hand.result?room.hand.stacks[i]:room.stacks[i]}]:[])}
  if(solos.includes(room.game))return {completed,unit:'pts',scores:[{name:room.members.get(room.owner)?.name,score:room.state.score}]}
  const book=room.sessionBook
  const scores=new Map(book?.scores??[])
  if(completed>(book?.serial??0))for(const [id,delta] of resultEntries(room)){
    const prev=scores.get(id)??{name:room.members.get(id)?.name,score:0,rounds:0}
    scores.set(id,{...prev,score:prev.score+delta,rounds:prev.rounds+1})
  }
  return {completed,unit:'pts',scores:[...scores.values()].sort((a,b)=>b.score-a.score).slice(0,10)}
}
