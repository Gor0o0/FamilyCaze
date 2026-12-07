type Rank = 'A'|'2'|'3'|'4'|'5'|'6'|'7'|'8'|'9'|'10'|'J'|'Q'|'K'
type Card = `${Rank}${'♠'|'♥'|'♦'|'♣'}`
export type BlackjackDemo = {
  player: Card[]; dealer: Card[]; remaining: Card[];
  outcome: 'player'|'dealer'|'draw'|null;
}

// Scripted hands to exercise both choices and different outcomes. No wagers.
const hands: ReadonlyArray<readonly Card[]> = [
  ['8♠','9♣','7♦','6♥','4♠','5♥','K♦'],
  ['K♠','6♣','10♦','7♥','9♠','3♣','J♥'],
  ['A♥','6♦','K♣','7♠','3♣','2♥','8♥'],
]

export function cardTotal(cards: Card[]): number {
  let total = 0, aces = 0
  for (const card of cards) {
    const rank = card.slice(0,-1)
    if (rank==='A') { aces++; total++ }
    else total += Number(rank) || 10
  }
  return total + (aces>0 && total<=11 ? 10 : 0)
}
export function startBlackjack(hand: number): BlackjackDemo {
  const [a,b,c,d,...remaining] = hands[(hand-1)%hands.length]
  return {player:[a,b],dealer:[c,d],remaining,outcome:null}
}

export function playBlackjack(game: BlackjackDemo, action:'hit'|'stand'): BlackjackDemo {
  if (game.outcome) return game
  const remaining = [...game.remaining]
  const player = [...game.player]
  if (action==='hit') {
    const card = remaining.shift()
    if (card) player.push(card)
    const total = cardTotal(player)
    if (total>21) return {...game,player,remaining,outcome:'dealer'}
    if (total<21 && remaining.length) return {...game,player,remaining}
  }
  const dealer = [...game.dealer]
  while (cardTotal(dealer)<17 && remaining.length) dealer.push(remaining.shift()!)
  const ours = cardTotal(player), theirs = cardTotal(dealer)
  return {...game,player,dealer,remaining,outcome:theirs>21 || ours>theirs ? 'player' : ours===theirs ? 'draw' : 'dealer'}
}
