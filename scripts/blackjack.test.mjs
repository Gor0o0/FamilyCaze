import test from 'node:test'
import assert from 'node:assert/strict'
import {cardTotal,isNatural,playBlackjack,shuffleBlackjack,startBlackjack} from '../src/features/spectator-alpha/blackjack.ts'

test('shuffle has 52 unique cards; the opening deals alternate',()=>{
  const deck=shuffleBlackjack(()=>.36)
  assert.equal(new Set(deck).size,52)
  const h=startBlackjack(deck)
  assert.deepEqual(h.player,[deck[0],deck[2]])
  assert.deepEqual(h.dealer,[deck[1],deck[3]])
  assert.equal(h.remaining.length,48)
})
test('natural settles immediately, including a push or dealer natural',()=>{
  assert.equal(startBlackjack(['A♣','5♣','K♦','8♣']).outcome,'player')
  assert.equal(startBlackjack(['A♣','A♥','K♦','K♥']).outcome,'draw')
  assert.equal(startBlackjack(['9♣','A♥','K♦','K♥']).outcome,'dealer')
  assert.equal(isNatural(['A♠','7♦','3♥']),false)
})
test('aces adjust, dealer hits to hard 17 and stands on soft 17',()=>{
  assert.equal(cardTotal(['A♣','A♥','9♣','K♦']),21)
  const h=startBlackjack(['9♥','A♥','9♠','6♣','K♦'])
  const r=playBlackjack(h,'stand')
  assert.equal(r.dealer.length,2)
  assert.equal(r.outcome,'player')
  const hard=playBlackjack(startBlackjack(['9♥','10♥','9♠','6♣','A♦']),'stand')
  assert.equal(hard.dealer.length,3)
  assert.equal(cardTotal(hard.dealer),17)
})
test('player bust stops play immediately, dealer bust wins, and equal points push',()=>{
  const h=startBlackjack(['K♠','10♥','6♠','6♣','K♦'])
  const bust=playBlackjack(h,'hit')
  assert.equal(bust.reason,'player-bust')
  assert.equal(bust.dealer.length,2)
  assert.equal(playBlackjack(bust,'hit'),bust)
  assert.equal(playBlackjack(h,'stand').reason,'dealer-bust')
  assert.equal(playBlackjack(startBlackjack(['8♠','10♦','9♣','7♣']),'stand').outcome,'draw')
})
