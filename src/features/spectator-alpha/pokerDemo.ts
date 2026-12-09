// Local, stake-free Hold'em practice: every surviving seat checks or folds once per street.
const ranks = '23456789TJQKA'
const suits = ['♠','♥','♣','♦']
export const pokerDeck = ranks.split('').flatMap(rank=>suits.map(suit=>rank+suit))
export type PokerAction = 'check'|'fold'
export type PokerStreet = 0|1|2|3
type Score = number[]
type PokerResult = {reason:'showdown'|'last-player'; winners:number[]; scores:Record<number,Score>}
export type PokerDemo = {
  cards:string[][]
  board:string[]
  street:PokerStreet
  order:number[]
  turn:number|null
  folded:number[]
  moves:{seat:number;action:PokerAction;street:PokerStreet}[]
  result:PokerResult|null
}

export const communityCount = [0,3,4,5] as const
export const pokerStreets = ['Префлоп','Флоп','Тёрн','Ривер'] as const
export const handNames = ['Старшая карта','Пара','Две пары','Тройка','Стрит','Флеш','Фулл-хаус','Каре','Стрит-флеш']
export const displayPokerCard = (card:string) => card.replace(/^T/,'10')

export function shufflePokerDeck(random = Math.random) {
  const deck = [...pokerDeck]
  for (let i=deck.length-1;i>0;i--) {
    const j = Math.floor(random()*(i+1))
    ;[deck[i],deck[j]] = [deck[j],deck[i]]
  }
  return deck
}

export function startPokerDemo(seats:number, button:number, deck:readonly string[]) : PokerDemo {
  const cards = Array.from({length:seats},(_,i)=>[deck[i],deck[i+seats]])
  const order = Array.from({length:seats},(_,i)=>(button+i+1)%seats)
  return {cards,board:deck.slice(2*seats,2*seats+5),street:0,order,turn:order[0],folded:[],moves:[],result:null}
}

export function comparePokerScores(a:Score,b:Score) {
  for (let i=0;i<Math.max(a.length,b.length);i++) {
    const difference = (a[i]??0)-(b[i]??0)
    if (difference) return difference
  }
  return 0
}

function scoreFive(cards:string[]):Score {
  const values = cards.map(card=>ranks.indexOf(card[0])+2).sort((a,b)=>b-a)
  const counts = new Map<number,number>()
  for (const n of values) counts.set(n,(counts.get(n)??0)+1)
  const groups = [...counts].sort((a,b)=>b[1]-a[1]||b[0]-a[0])
  const flush = cards.every(card=>card[1]===cards[0][1])
  const straight = counts.size!==5 ? 0 : values[0]-values[4]===4 ? values[0] :
    values.join(',')==='14,5,4,3,2' ? 5 : 0
  if (flush && straight) return [8,straight]
  if (groups[0][1]===4) return [7,groups[0][0],groups[1][0]]
  if (groups[0][1]===3 && groups[1][1]===2) return [6,groups[0][0],groups[1][0]]
  if (flush) return [5,...values]
  if (straight) return [4,straight]
  if (groups[0][1]===3) return [3,...groups.map(g=>g[0])]
  if (groups[0][1]===2) return [groups[1][1]===2?2:1,...groups.map(g=>g[0])]
  return [0,...values]
}

// Compare all five-card choices, including the board alone.
export function bestPokerScore(cards:readonly string[]):Score {
  if (cards.length!==7) throw new RangeError('Showdown requires seven cards')
  let best:Score = [-1]
  for (let a=0;a<6;a++) for (let b=a+1;b<7;b++) {
    const score = scoreFive(cards.filter((_,i)=>i!==a&&i!==b))
    if (comparePokerScores(score,best)>0) best=score
  }
  return best
}

// Omaha cannot play the board, even if it is a royal flush.
export function bestOmahaScore(hole:readonly string[], board:readonly string[]):Score {
  if(hole.length!==4 || board.length<3 || board.length>5) throw new RangeError('Omaha requires four private and three to five community cards')
  let best:Score=[-1]
  for(let a=0;a<3;a++) for(let b=a+1;b<4;b++)
    for(let i=0;i<board.length-2;i++) for(let j=i+1;j<board.length-1;j++) for(let k=j+1;k<board.length;k++) {
      const score=scoreFive([hole[a],hole[b],board[i],board[j],board[k]])
      if(comparePokerScores(score,best)>0) best=score
    }
  return best
}

export function playPokerDemo(hand:PokerDemo, seat:number, action:PokerAction):PokerDemo {
  if (hand.result || hand.turn!==seat) return hand
  const folded = action==='fold' ? [...hand.folded,seat] : hand.folded
  const moves = [...hand.moves,{seat,action,street:hand.street}]
  const active = hand.order.filter(n=>!folded.includes(n))
  const next = {...hand,folded,moves}
  if (active.length===1) return {...next,turn:null,result:{reason:'last-player',winners:active,scores:{}}}
  const following = hand.order.slice(hand.order.indexOf(seat)+1).find(n=>active.includes(n))
  if (following!==undefined) return {...next,turn:following}
  if (hand.street<3) return {...next,street:(hand.street+1) as PokerStreet,turn:active[0]}
  const scores = Object.fromEntries(active.map(n=>[n,bestPokerScore([...hand.cards[n],...hand.board])]))
  const best = active.reduce((a,b)=>comparePokerScores(scores[a],scores[b])>=0?a:b)
  return {...next,turn:null,result:{reason:'showdown',winners:active.filter(n=>comparePokerScores(scores[n],scores[best])===0),scores}}
}

// No hidden cards or future board cards are passed to this policy.
export function choosePokerBotAction(
  level:'rookie'|'regular'|'expert', hole:readonly string[], visible:readonly string[], random = Math.random,
):PokerAction {
  if (level==='expert') return 'check'
  if (level==='rookie') return random()<.2 ? 'fold' : 'check'
  const ownRanks=hole.map(card=>card[0])
  const isPaired=ownRanks[0]===ownRanks[1] || visible.some(card=>ownRanks.includes(card[0]))
  const cards=[...hole,...visible]
  const best = cards.length===7 ? bestPokerScore(cards) :
    cards.length===6 ? cards.reduce<Score>((score,_,index)=>{
      const next = scoreFive(cards.filter((_,i)=>i!==index))
      return comparePokerScores(next,score)>0 ? next : score
    },[-1]) : cards.length===5 ? scoreFive(cards) : null
  const improvesBoard = best!==null && (best[0]>=2 && (visible.length!==5 || comparePokerScores(best,scoreFive([...visible]))>0))
  const strong = isPaired || improvesBoard || (!visible.length && ownRanks.some(rank=>'TJQKA'.includes(rank)))
  return visible.length>0 && !strong && random()<.2 ? 'fold' : 'check'
}
