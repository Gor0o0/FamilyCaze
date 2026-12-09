import type {HoldemHand} from './holdem.ts'
import type {PokerStreet} from './pokerDemo.ts'

type JournalEntry =
  | {id:string; kind:'blinds'; small:number; big:number}
  | {id:string; kind:'street'; street:PokerStreet}
  | {id:string; kind:'check'|'fold'|'call'|'bet'|'raise'; seat:number; amount?:number; allIn:boolean}

export function recentPokerEvents(hand:HoldemHand):JournalEntry[] {
  const small=Math.min(hand.opening[hand.smallSeat],Math.floor(hand.bigBlind/2))
  const big=Math.min(hand.opening[hand.bigSeat],hand.bigBlind)
  const remaining=[...hand.opening]
  remaining[hand.smallSeat]-=small
  remaining[hand.bigSeat]-=big
  const entries:JournalEntry[]=[{id:'blinds',kind:'blinds',small,big}]
  let street=0
  let bet=hand.bigBlind
  function revealUntil(to:PokerStreet) {
    while(street<to) {
      street++
      bet=0
      entries.push({id:`street-${street}`,kind:'street',street:street as PokerStreet})
    }
  }
  hand.moves.forEach(({seat,street:playedOn,action,put},index)=>{
    revealUntil(playedOn)
    remaining[seat]-=put
    const base={id:`move-${index}`,seat,allIn:put>0 && remaining[seat]===0}
    if(action.kind==='raise') {
      entries.push({...base,kind:bet===0?'bet':'raise',amount:action.to})
      bet=action.to
    } else {
      entries.push({...base,kind:action.kind,amount:action.kind==='call'?put:undefined})
    }
  })
  revealUntil(hand.street)
  return entries.slice(-5)
}
