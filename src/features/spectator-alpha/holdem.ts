import { pokerHoleCount, type PokerRule } from './pokerRoom.ts'
import { bestOmahaScore, bestPokerScore, comparePokerScores, communityCount, pokerDeck, type PokerStreet } from './pokerDemo.ts'

export const startingChips=300
export const blindsFor = (hand:number) => 10*2**Math.min(4,Math.floor((hand-1)/5))
export type HoldemAction = {kind:'fold'|'check'|'call'} | {kind:'raise';to:number}
export type HoldemMove = {seat:number;action:HoldemAction;street:PokerStreet;put:number}
type Award = {amount:number;winners:number[]}
export type HoldemResult = {
  reason:'showdown'|'last-player'; winners:number[]; scores:Record<number,number[]>
  pots:Award[]; won:number[]; returned:number[]; total:number;
}
export type HoldemHand = {
  rule:PokerRule; opening:number[]; deck:string[]; button:number; bigBlind:number; smallSeat:number; bigSeat:number
  cards:string[][]; board:string[]; street:PokerStreet; order:number[]; turn:number|null
  stacks:number[]; paid:number[]; bets:number[]; currentBet:number; raiseBy:number
  pending:number[]; actedAt:(number|null)[]; folded:number[]; moves:HoldemMove[]; result:HoldemResult|null
}

const sum = (values:readonly number[])=>values.reduce((a,b)=>a+b,0)
const after = (order:readonly number[], seat:number) => {
  const idx=order.indexOf(seat)
  return [...order.slice(idx+1),...order.slice(0,idx+1)]
}
export function nextDealer(stacks:readonly number[], previous:number, previousBigBlind?:number) {
  const funded=stacks.map((chips,seat)=>chips>0?seat:-1).filter(seat=>seat>=0)
  // When the table goes heads-up, avoid making the surviving big blind post twice.
  if(funded.length===2 && previousBigBlind!==undefined && funded.includes(previousBigBlind))return previousBigBlind
  for (let step=1;step<=stacks.length;step++) {
    const seat=(previous+step)%stacks.length
    if (stacks[seat]>0) return seat
  }
  return -1
}

export function startHoldem(opening:readonly number[], button:number, deck:readonly string[], bigBlind:number,rule:PokerRule='holdem'):HoldemHand {
  const holeCount=pokerHoleCount(rule)
  const seated=opening.map((chips,i)=>chips>0?i:-1).filter(i=>i>=0)
  if (seated.length<2 || !seated.includes(button) || !Number.isInteger(bigBlind) || bigBlind<2 || deck.length<seated.length*holeCount+8)
    throw new RangeError('A Hold’em hand requires two funded seats, a live dealer, blinds, and a deck')
  const order=after(seated,button)
  const smallSeat=seated.length===2 ? button : order[0]
  const bigSeat=seated.length===2 ? order[0] : order[1]
  const stacks=[...opening], paid=opening.map(()=>0)
  for(const [seat,amount] of [[smallSeat,Math.floor(bigBlind/2)],[bigSeat,bigBlind]]) {
    paid[seat]=Math.min(stacks[seat],amount)
    stacks[seat]-=paid[seat]
  }
  const cards=opening.map((_,seat)=>{
    const at=order.indexOf(seat)
    return at<0?[]:Array.from({length:holeCount},(_,round)=>deck[at+round*order.length])
  })
  const at=order.length*holeCount
  // Burn one before each street.
  const board=[deck[at+1],deck[at+2],deck[at+3],deck[at+5],deck[at+7]]
  const pending=after(order,bigSeat).filter(seat=>stacks[seat]>0)
  return settle({rule,opening:[...opening],deck:deck.slice(0,at+8),button,bigBlind,smallSeat,bigSeat,cards,board,street:0,order,turn:pending[0]??null,
    stacks,paid,bets:[...paid],currentBet:bigBlind,raiseBy:bigBlind,pending,actedAt:opening.map(()=>null),folded:[],moves:[],result:null})
}

export function legalHoldem(hand:HoldemHand,seat:number) {
  if (hand.result || hand.turn!==seat) return null
  const canContest=hand.order.some(other=>other!==seat && !hand.folded.includes(other) && hand.stacks[other]>0)
  // Nobody can match a fresh bet when all opponents are all-in.
  const target=canContest ? hand.currentBet : Math.max(0,...hand.bets.filter((_,i)=>i!==seat && !hand.folded.includes(i)))
  const owed=Math.max(0,target-hand.bets[seat])
  const stackTo=hand.bets[seat]+hand.stacks[seat]
  // PLO counts the nominal blinds preflop even if a player posted short.
  const blindDeficit=hand.street===0
    ? Math.max(0,Math.floor(hand.bigBlind/2)-hand.opening[hand.smallSeat])+Math.max(0,hand.bigBlind-hand.opening[hand.bigSeat])
    : 0
  const maxTo=hand.rule==='omaha' ? Math.min(stackTo,hand.bets[seat]+livePot(hand)+blindDeficit+2*owed) : stackTo
  const fullTo=hand.currentBet===0 ? hand.bigBlind : hand.currentBet+hand.raiseBy
  const seen=hand.actedAt[seat]
  const reopen=seen===null || hand.currentBet-seen>=hand.raiseBy
  const raise=canContest && reopen && maxTo>hand.currentBet && (maxTo>=fullTo || maxTo===stackTo) ? {min:Math.min(fullTo,maxTo),max:maxTo} : null
  return {owed,call:Math.min(owed,hand.stacks[seat]),check:owed===0,raise}
}

export function playHoldem(hand:HoldemHand,seat:number,action:HoldemAction):HoldemHand {
  const legal=legalHoldem(hand,seat)
  if (!legal) return hand
  if (action.kind==='check' && !legal.check || action.kind==='call' && legal.owed===0 ||
    action.kind==='raise' && (!legal.raise || !Number.isSafeInteger(action.to) || action.to<legal.raise.min || action.to>legal.raise.max)) return hand
  const stacks=[...hand.stacks], paid=[...hand.paid], bets=[...hand.bets], actedAt=[...hand.actedAt]
  const put=action.kind==='raise' ? action.to-bets[seat] : action.kind==='call' ? legal.call : 0
  stacks[seat]-=put; paid[seat]+=put; bets[seat]+=put
  const currentBet=action.kind==='raise' ? action.to : hand.currentBet
  const fullTo=hand.currentBet===0 ? hand.bigBlind : hand.currentBet+hand.raiseBy
  const raiseBy=action.kind==='raise' && action.to>=fullTo ? Math.max(hand.bigBlind,action.to-hand.currentBet) : hand.raiseBy
  actedAt[seat]=currentBet
  const folded=action.kind==='fold'?[...hand.folded,seat]:hand.folded
  const pending=after(hand.order,seat).filter(i=>i!==seat && !folded.includes(i) && stacks[i]>0 &&
    (hand.pending.includes(i) || (action.kind==='raise' && bets[i]<currentBet)))
  return settle({...hand,stacks,paid,bets,actedAt,currentBet,raiseBy,folded,pending,turn:pending[0]??null,
    moves:[...hand.moves,{seat,action,street:hand.street,put}]})
}

function settle(hand:HoldemHand):HoldemHand {
  const active=hand.order.filter(i=>!hand.folded.includes(i))
  if (active.length===1) return finish(hand,active,false)
  const able=active.filter(i=>hand.stacks[i]>0)
  if (able.length<2) {
    if (able.length===1) {
      const current=able[0]
      const owed=Math.max(0,...active.filter(i=>i!==current).map(i=>hand.bets[i]))-hand.bets[current]
      if (owed>0) return {...hand,pending:[current],turn:current}
    }
    return finish({...hand,street:3},active,true)
  }
  if (hand.pending.length>0) return hand
  if (hand.street===3) return finish(hand,active,true)
  return {...hand,street:(hand.street+1) as PokerStreet,bets:hand.bets.map(()=>0),actedAt:hand.actedAt.map(()=>null),
    currentBet:0,raiseBy:hand.bigBlind,pending:able,turn:able[0]}
}

function finish(hand:HoldemHand,active:number[],showdown:boolean):HoldemHand {
  const won=hand.paid.map(()=>0), returned=hand.paid.map(()=>0), pots:Award[]=[]
  const scores=showdown ? Object.fromEntries(active.map(i=>[i,hand.rule==='omaha' ? bestOmahaScore(hand.cards[i],hand.board) : bestPokerScore([...hand.cards[i],...hand.board])])) : {}
  const tiers=[...new Set(hand.paid.filter(chips=>chips>0))].sort((a,b)=>a-b)
  let previous=0, previousEligible=''
  for(const tier of tiers) {
    const contributors=hand.order.filter(i=>hand.paid[i]>=tier)
    const portion=tier-previous, amount=portion*contributors.length
    previous=tier
    if(contributors.length===1) { returned[contributors[0]]+=portion; continue }
    let eligible=active.filter(i=>contributors.includes(i))
    // On an uncontested fold, award remaining matched chips to the last player.
    if(!eligible.length) eligible=active
    let winners=eligible
    if(showdown) {
      const best=eligible.reduce((a,b)=>comparePokerScores(scores[a],scores[b])>=0?a:b)
      winners=eligible.filter(i=>comparePokerScores(scores[i],scores[best])===0)
    }
    const signature=eligible.join(',')
    const last=pots.at(-1)
    if(last && signature===previousEligible) last.amount+=amount
    else pots.push({amount,winners})
    previousEligible=signature
  }
  for(const {amount,winners} of pots) winners.forEach((seat,index)=>{
    won[seat]+=Math.floor(amount/winners.length)+Number(index<amount%winners.length)
  })
  const result:HoldemResult={reason:showdown?'showdown':'last-player',winners:pots[0]?.winners??active,scores,pots,won,returned,total:sum(won)}
  return {...hand,stacks:hand.stacks.map((chips,i)=>chips+won[i]+returned[i]),pending:[],turn:null,result}
}

export const livePot=(hand:HoldemHand)=>sum(hand.paid)

// A hand winner is not necessarily the match winner. Zero chips means elimination.
export function pokerMatchWinner(stacks:readonly number[]):number|null {
  const funded=stacks.flatMap((chips,seat)=>chips>0?[seat]:[])
  return funded.length===1 ? funded[0] : null
}


type BotLevel='rookie'|'regular'|'expert'

// Estimate the share against unknown hands using only the bot's own cards and exposed board.
function estimatedBotShare(rule:PokerRule,hole:string[],visible:string[],opponents:number,level:BotLevel,random:()=>number) {
  const unknown=pokerDeck.filter(card=>!hole.includes(card)&&!visible.includes(card))
  const samples=level==='rookie'?24:level==='regular'?40:64
  const toDraw=5-visible.length+opponents*hole.length
  const score=(cards:string[],board:string[])=>rule==='omaha'?bestOmahaScore(cards,board):bestPokerScore([...cards,...board])
  let share=0
  for(let trial=0;trial<samples;trial++){
    const pool=[...unknown]
    for(let i=0;i<toDraw;i++){
      const j=i+Math.floor(random()*(pool.length-i))
      ;[pool[i],pool[j]]=[pool[j],pool[i]]
    }
    const board=[...visible,...pool.slice(0,5-visible.length)]
    const ours=score(hole,board)
    let tied=1
    for(let n=0;n<opponents;n++){
      const from=5-visible.length+n*hole.length
      const cmp=comparePokerScores(ours,score(pool.slice(from,from+hole.length),board))
      if(cmp<0){tied=0;break}
      if(cmp===0)tied++
    }
    if(tied)share+=1/tied
  }
  return share/samples
}

export function holdemBotAction(hand:HoldemHand, seat:number, level:BotLevel, random=Math.random):HoldemAction {
  const legal=legalHoldem(hand,seat)
  if(!legal) return {kind:'fold'}
  const hole=hand.cards[seat], visible=hand.board.slice(0,communityCount[hand.street])
  const ranks='23456789TJQKA', hi=Math.max(...hole.map(card=>ranks.indexOf(card[0])))
  const pocket=new Set(hole.map(card=>card[0])).size<hole.length
  const boardMatch=visible.some(card=>hole.some(own=>own[0]===card[0]))
  const cards=[...hole,...visible]
  const counts=cards.reduce<Record<string,number>>((acc,card)=>({...acc,[card[0]]:(acc[card[0]]??0)+1}),{})
  const category=hand.rule==='omaha' ? (visible.length>=3 ? bestOmahaScore(hole,visible)[0] : 0) : cards.length===7 ? bestPokerScore(cards)[0] : Object.values(counts).filter(count=>count>1).length>1 ? 2 : 0
  const score=Math.min(1,(pocket ? .27 : 0)+(boardMatch ? .24 : 0)+category*.16+hi*.025)
  const roll=random()
  // Chips above what this seat can match are not part of the price of calling.
  const ceiling=hand.paid[seat]+legal.call
  const contestable=hand.paid.reduce((pot,chips)=>pot+Math.min(chips,ceiling),0)
  const pressure=legal.call/Math.max(1,contestable+legal.call)
  if(legal.owed>0 && (legal.call===hand.stacks[seat] || legal.call>=4*hand.bigBlind || (legal.call>hand.bigBlind && pressure>=.29))){
    const opponents=hand.order.filter(other=>other!==seat&&!hand.folded.includes(other)).length
    const share=estimatedBotShare(hand.rule,hole,visible,opponents,level,random)
    // Unknown opponents that make big bets are usually stronger than a uniformly random hand.
    const last=hand.moves.at(-1)
    const allIn=legal.call===hand.stacks[seat] || (!!last && last.action.kind==='raise' && hand.stacks[last.seat]===0)
    const margin=(level==='rookie'?.01:level==='regular'?.05:.08)*(allIn?1:.6)
    return {kind:share>=pressure+margin?'call':'fold'}
  }
  const raiseChance=level==='rookie' ? .04 : level==='regular' ? .17 : .35
  const canAffordRaise=legal.raise && legal.raise.min-hand.bets[seat]<=hand.stacks[seat]*(level==='expert' ? .55 : .35)
  if(legal.raise && canAffordRaise && score>.46 && roll<raiseChance) return {kind:'raise',to:legal.raise.min}
  if(legal.check) return {kind:'check'}
  const cheap=legal.call<=hand.bigBlind && legal.call<hand.stacks[seat]
  if(cheap || score+(level==='rookie' ? .13 : 0)+roll*.21>pressure+.08) return {kind:'call'}
  return {kind:'fold'}
}
