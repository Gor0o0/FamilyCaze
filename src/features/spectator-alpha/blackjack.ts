export const MAX_BLACKJACK_PLAYERS=5
const ranks = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'] as const
const suits = ['♠','♥','♦','♣'] as const
export type Card = `${typeof ranks[number]}${typeof suits[number]}`
export type BlackjackOutcome = 'player'|'dealer'|'draw'
export type BlackjackHand = {
  player: Card[]; dealer: Card[]; remaining: Card[];
  outcome: BlackjackOutcome|null;
  reason: 'naturals'|'player-bust'|'dealer-bust'|'points'|null;
}
export type BlackjackScore = Record<BlackjackOutcome,number>
export type BlackjackRoundSummary = {
  round:number; outcome:BlackjackOutcome; reason:BlackjackHand['reason']; player:number; dealer:number;
}
export function summarizeBlackjack(round:number,hand:BlackjackHand):BlackjackRoundSummary|null {
  return hand.outcome ? {round,outcome:hand.outcome,reason:hand.reason,player:cardTotal(hand.player),dealer:cardTotal(hand.dealer)} : null
}
export const emptyBlackjackScore:BlackjackScore={player:0,dealer:0,draw:0}

export function shuffleBlackjack(random=Math.random):Card[] {
  const deck = suits.flatMap(suit=>ranks.map(rank=>`${rank}${suit}` as Card))
  for(let i=deck.length-1;i>0;i--) {
    const j=Math.floor(random()*(i+1))
    ;[deck[i],deck[j]]=[deck[j],deck[i]]
  }
  return deck
}

export function cardTotal(cards:readonly Card[]):number {
  let total=0, aces=0
  for(const card of cards) {
    const rank=card.slice(0,-1)
    if(rank==='A') {aces++;total++}
    else total+=Number(rank)||10
  }
  return total+(aces>0 && total<=11?10:0)
}
export const isNatural=(cards:readonly Card[])=>cards.length===2 && cardTotal(cards)===21

export function startBlackjack(deck:readonly Card[]):BlackjackHand {
  if(deck.length<4) throw new RangeError('Blackjack needs four opening cards')
  const [a,b,c,d,...remaining]=deck
  const player=[a,c],dealer=[b,d]
  const ours=isNatural(player),theirs=isNatural(dealer)
  return {player,dealer,remaining,outcome:ours && theirs?'draw':ours?'player':theirs?'dealer':null,reason:ours || theirs?'naturals':null}
}

export function playBlackjack(game:BlackjackHand,action:'hit'|'stand'):BlackjackHand {
  if(game.outcome) return game
  const remaining=[...game.remaining],player=[...game.player]
  if(action==='hit') {
    const card=remaining.shift()
    if(card) player.push(card)
    const total=cardTotal(player)
    if(total>21) return {...game,player,remaining,outcome:'dealer',reason:'player-bust'}
    if(total<21 && remaining.length) return {...game,player,remaining}
  }
  const dealer=[...game.dealer]
  // Practice table: stand on all 17s, including soft 17.
  while(cardTotal(dealer)<17 && remaining.length) dealer.push(remaining.shift()!)
  const ours=cardTotal(player),theirs=cardTotal(dealer)
  return {...game,player,dealer,remaining,
    outcome:theirs>21 || ours>theirs?'player':ours===theirs?'draw':'dealer',
    reason:theirs>21?'dealer-bust':'points'}
}
