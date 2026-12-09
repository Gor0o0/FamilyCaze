import {recentPokerEvents} from "../src/features/spectator-alpha/pokerJournalEvents.ts"
import {startHoldem,playHoldem,legalHoldem,livePot,nextDealer,holdemBotAction} from '../src/features/spectator-alpha/holdem.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import {choosePokerBotAction,bestPokerScore,comparePokerScores,playPokerDemo,startPokerDemo,shufflePokerDeck,pokerDeck,communityCount} from '../src/features/spectator-alpha/pokerDemo.ts'
import {decodePokerRoom,encodePokerRoom} from "../src/features/spectator-alpha/pokerRoomSave.ts"
import {defaultPokerBot,defaultPokerSetup,normalizePokerSetup} from "../src/features/spectator-alpha/pokerRoom.ts"

test('all nine categories and two-trips full house',()=>{
  const examples = [
    ['A♣ K♦ 9♥ 5♠ 3♣ 7♦ 2♥',[0,14,13,9,7,5]],
    ['A♣ A♦ K♥ 5♠ 3♣ 7♦ 2♥',[1,14,13,7,5]],
    ['A♣ A♦ K♥ K♠ 3♣ 7♦ 2♥',[2,14,13,7]],
    ['A♣ A♦ A♥ K♠ 3♣ 7♦ 2♥',[3,14,13,7]],
    ['A♣ 2♦ 3♥ 4♠ 5♣ 7♦ 9♥',[4,5]],
    ['A♣ K♣ 9♣ 5♣ 3♣ 7♦ 2♥',[5,14,13,9,5,3]],
    ['A♣ A♦ A♥ K♠ K♣ K♦ 2♥',[6,14,13]],
    ['A♣ A♦ A♥ A♠ K♣ K♦ 2♥',[7,14,13]],
    ['T♣ J♣ Q♣ K♣ A♣ 6♦ 2♥',[8,14]],
  ]
  for (const [cards,score] of examples) assert.deepEqual(bestPokerScore(cards.split(' ')),score)
  assert.ok(comparePokerScores([1,14,13,11,7],[1,14,13,10,9])>0)
  assert.ok(comparePokerScores([4,5],[4,6])<0)
})

test('shuffled deck remains unique and six seats receive disjoint cards',()=>{
  const deck=shufflePokerDeck(()=>.2)
  assert.equal(new Set(deck).size,52)
  assert.notDeepEqual(deck,pokerDeck)
  const hand=startPokerDemo(6,1,deck)
  assert.equal(hand.turn,2)
  assert.equal(new Set([...hand.cards.flat(),...hand.board]).size,17)
})

test('turn enforcement, skipping folded seats, automatic streets, showdown',()=>{
  let h=startPokerDemo(3,0,pokerDeck)
  assert.equal(playPokerDemo(h,0,'check'),h)
  h=playPokerDemo(h,1,'fold')
  assert.equal(h.turn,2)
  const counts=[communityCount[h.street]]
  do {
    h=playPokerDemo(h,h.turn,'check')
    if (counts.at(-1)!==communityCount[h.street]) counts.push(communityCount[h.street])
  } while (!h.result)
  assert.deepEqual(counts,[0,3,4,5])
  assert.equal(h.result.reason,'showdown')
  assert.ok(!h.result.winners.includes(1))
  assert.ok(!h.result.scores[1])
  assert.equal(h.turn,null)
  assert.equal(playPokerDemo(h,0,'fold'),h)
})

test('fold heads-up ends immediately without revealing remaining cards',()=>{
  const h=playPokerDemo(startPokerDemo(2,1,pokerDeck),0,'fold')
  assert.deepEqual(h.result,{reason:'last-player',winners:[1],scores:{}})
  assert.equal(communityCount[h.street],0)
})

test('shared royal flush ties exactly, and kickers can decide close matchups',()=>{
  const auto = (deck) => {
    let h = startPokerDemo(2,0,deck.split(' '))
    while(!h.result) h = playPokerDemo(h,h.turn,'check')
    return h.result.winners
  }
  assert.deepEqual(auto('2♥ 3♦ 4♠ 5♥ T♣ J♣ Q♣ K♣ A♣'),[1,0])
  assert.deepEqual(auto('A♥ K♦ J♠ T♥ 8♣ 8♥ 5♦ 4♣ 2♠'),[0])
})

test('Poker room counts the host and limits bots to available seats',()=>{
  const roster=Array.from({length:5},(_,i)=>defaultPokerBot(i))
  assert.deepEqual(normalizePokerSetup({seats:6,bots:roster}).bots,roster)
  assert.deepEqual(normalizePokerSetup({seats:2,bots:roster}),{seats:2,bots:[roster[0]]})
  assert.deepEqual(normalizePokerSetup(defaultPokerSetup),{seats:4,bots:[]})
  const custom={seats:3,bots:[{level:'expert',character:'milo'},{level:'rookie',character:'velvet'}]}
  const copy=normalizePokerSetup(custom)
  assert.deepEqual(copy,custom)
  assert.notEqual(copy.bots[0],custom.bots[0])
})

test('bot policies differ using only their own and visible cards',()=>{
  const weak=['2♥','3♦'], flop=['5♣','Q♦','9♠']
  assert.equal(choosePokerBotAction('rookie',weak,[],()=>.1),'fold')
  assert.equal(choosePokerBotAction('regular',weak,[],()=>.1),'check')
  assert.equal(choosePokerBotAction('regular',weak,flop,()=>.1),'fold')
  assert.equal(choosePokerBotAction('regular',['Q♥','3♦'],flop,()=>.1),'check')
  assert.equal(choosePokerBotAction('regular',weak,[...flop,'T♥'],()=>.1),'fold')
  assert.equal(choosePokerBotAction('regular',weak,[...flop,'T♥','K♥'],()=>.1),'fold')
  assert.equal(choosePokerBotAction('expert',weak,flop,()=>.1),'check')
})

test('editing table capacity keeps the host and seated guests',()=>{
  const roster=Array.from({length:5},(_,i)=>defaultPokerBot(i))
  assert.deepEqual(normalizePokerSetup({seats:2,bots:roster},3),{seats:4,bots:[]})
  assert.deepEqual(normalizePokerSetup({seats:6,bots:roster},3),{seats:6,bots:roster.slice(0,2)})
})

const checkOrCall = h => playHoldem(h,h.turn,{kind:legalHoldem(h,h.turn).check?'check':'call'})

test('Hold’em posts blinds, controls legal raises and deals each street in turn',()=>{
  let h=startHoldem([300,300],0,pokerDeck,10)
  assert.deepEqual(h.bets,[5,10])
  assert.equal(h.turn,0)
  assert.equal(livePot(h),15)
  assert.equal(playHoldem(h,0,{kind:'check'}),h)
  assert.equal(playHoldem(h,0,{kind:'raise',to:19}),h)
  assert.equal(playHoldem(h,1,{kind:'call'}),h)
  h=playHoldem(h,0,{kind:'raise',to:25})
  assert.deepEqual(legalHoldem(h,1),{owed:15,call:15,check:false,raise:{min:40,max:300}})
  h=checkOrCall(h)
  assert.equal(h.street,1)
  assert.equal(h.turn,1)
  assert.deepEqual(h.board,[pokerDeck[5],pokerDeck[6],pokerDeck[7],pokerDeck[9],pokerDeck[11]])
  while(!h.result) h=checkOrCall(h)
  assert.equal(h.result.total,50)
  assert.equal(h.stacks[0]+h.stacks[1],600)
})

test('all-ins allocate main and side pots, with unmatched chips returned',()=>{
  const deck='K♥ Q♥ A♥ K♦ Q♦ A♦ 4♥ 2♣ 5♦ 7♣ J♦ 9♥ 8♣ 3♦'.split(' ')
  let h=startHoldem([30,60,100],0,deck,10)
  h=playHoldem(h,0,{kind:'raise',to:30})
  h=playHoldem(h,1,{kind:'raise',to:60})
  h=playHoldem(h,2,{kind:'call'})
  assert.deepEqual(h.result.pots,[{amount:90,winners:[0]},{amount:60,winners:[1]}])
  assert.deepEqual(h.stacks,[90,60,40])
  assert.equal(h.street,3)
  h=startHoldem([30,60],0,pokerDeck,10)
  h=playHoldem(h,0,{kind:'raise',to:30})
  h=playHoldem(h,1,{kind:'fold'})
  assert.deepEqual(h.result.returned,[20,0])
  assert.equal(h.result.total,20)
  assert.deepEqual(h.stacks,[40,50])
})

test('short all-in does not reopen a prior raise; eliminated seats are skipped',()=>{
  let h=startHoldem([100,35,100],0,pokerDeck,10)
  h=playHoldem(h,0,{kind:'raise',to:30})
  h=playHoldem(h,1,{kind:'raise',to:35})
  assert.equal(h.turn,2)
  h=checkOrCall(h)
  assert.equal(h.turn,0)
  assert.equal(legalHoldem(h,0).raise,null)
  assert.equal(legalHoldem(h,0).call,5)
  assert.equal(nextDealer([0,72,48],2),1)
  const next=startHoldem([0,72,48],1,pokerDeck,10)
  assert.deepEqual(next.cards[0],[])
  assert.deepEqual(next.order,[2,1])
})

test('the button-relative odd chip is assigned correctly when two players split',()=>{
  const deck='2♥ 5♦ 9♣ 3♥ 6♦ 8♣ 4♥ T♠ J♠ Q♠ 7♦ K♠ 8♦ A♠'.split(' ')
  let h=startHoldem([300,300,300],0,deck,10)
  h=playHoldem(h,0,{kind:'raise',to:21})
  h=playHoldem(h,1,{kind:'call'})
  h=playHoldem(h,2,{kind:'call'})
  h=playHoldem(h,1,{kind:'check'})
  h=playHoldem(h,2,{kind:'fold'})
  while(!h.result) h=checkOrCall(h)
  assert.deepEqual(h.result.pots,[{amount:63,winners:[1,0]}])
  assert.deepEqual(h.result.won,[31,32,0])
})

test('Poker saves the exact betting state, final payout, and next-hand stacks',()=>{
  const base={
    id:'poker',instance:123456,name:'Resume test',live:true,phase:'waiting',hand:0,guests:1,ready:1,leaving:false,
    pokerSetup:{seats:4,bots:[{level:'expert',character:'milo'}]},
  }
  assert.deepEqual(decodePokerRoom(encodePokerRoom(base)),base)
  assert.equal(encodePokerRoom({...base,live:false}),null)
  assert.equal(encodePokerRoom({...base,id:'blackjack'}),null)
  let poker=startHoldem([300,300,300],0,pokerDeck,10)
  poker=playHoldem(poker,poker.turn,{kind:'raise',to:25})
  poker=checkOrCall(poker)
  const round={...base,phase:'round',hand:1,poker}
  const restored=decodePokerRoom(encodePokerRoom(round))
  assert.deepEqual(restored.poker,poker)
  while(!poker.result) poker=checkOrCall(poker)
  const pokerLedger={stacks:poker.stacks,button:poker.button,bigSeat:poker.bigSeat}
  const result={...round,phase:'result',poker,pokerLedger}
  assert.deepEqual(decodePokerRoom(encodePokerRoom(result)),result)
  assert.deepEqual(decodePokerRoom(encodePokerRoom({...base,hand:1,pokerLedger})).pokerLedger,pokerLedger)
})

test('Poker discards corrupted saved rooms and impossible action sequences',()=>{
  const room={
    id:'poker',instance:456789,name:'Invalid save test',live:true,phase:'round',hand:1,guests:0,ready:0,leaving:false,
    pokerSetup:{seats:2,bots:[{level:'expert',character:'milo'}]},
    poker:startHoldem([300,300],0,pokerDeck,10),
  }
  const value=()=>JSON.parse(encodePokerRoom(room))
  assert.equal(decodePokerRoom(null),null)
  assert.equal(decodePokerRoom('{bad'),null)
  const invalidCard=value()
  invalidCard.deal.deck[1]=invalidCard.deal.deck[0]
  assert.equal(decodePokerRoom(JSON.stringify(invalidCard)),null)
  const invalidMove=value()
  invalidMove.deal.moves.push({seat:0,action:{kind:'check'}})
  assert.equal(decodePokerRoom(JSON.stringify(invalidMove)),null)
  const wrongVersion=value()
  wrongVersion.version=9
  assert.equal(decodePokerRoom(JSON.stringify(wrongVersion)),null)
})

test('simulated bots terminate hands and conserve chips across many tables',()=>{
  let seed=5
  const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296}
  for(let trial=0;trial<250;trial++){
    const count=2+trial%5
    const stacks=Array.from({length:count},()=>1+Math.floor(rng()*300))
    let h=startHoldem(stacks,trial%count,shufflePokerDeck(rng),10)
    let moves=0
    while(!h.result){
      assert.ok(moves++<150)
      const next=playHoldem(h,h.turn,holdemBotAction(h,h.turn,['rookie','regular','expert'][h.turn%3],rng))
      assert.notEqual(h,next)
      h=next
    }
    assert.equal(h.stacks.reduce((a,b)=>a+b),stacks.reduce((a,b)=>a+b))
    assert.ok(h.stacks.every(x=>x>=0))
  }
})

test('Omaha uses four private cards and exactly two at showdown',()=>{
  const front='K♥ A♠ J♥ A♥ 4♦ 3♣ 6♦ 2♣ 7♣ T♥ Q♥ 5♥ 9♥ 8♣ 3♥ 2♥'.split(' ')
  let hand=startHoldem([300,300],0,front,10,'omaha')
  assert.deepEqual(hand.cards,[['A♠','A♥','3♣','2♣'],['K♥','J♥','4♦','6♦']])
  do {
    const seat=hand.turn
    hand=playHoldem(hand,seat,{kind:legalHoldem(hand,seat).check?'check':'call'})
  } while(!hand.result)
  // The board itself is a flush, but only seat 1 has two hearts to use.
  assert.deepEqual(hand.result.winners,[1])
  assert.equal(hand.result.scores[1][0],5)
  assert.equal(hand.result.scores[0][0],1)
})

test('pot limit counts the call and previous contribution, and respects short stacks',()=>{
  let h=startHoldem([300,300],0,pokerDeck,10,'omaha')
  assert.deepEqual(legalHoldem(h,0).raise,{min:20,max:30})
  assert.equal(playHoldem(h,0,{kind:'raise',to:31}),h)
  h=playHoldem(h,0,{kind:'raise',to:30})
  assert.deepEqual(legalHoldem(h,1).raise,{min:50,max:90})
  const short=startHoldem([17,583],0,pokerDeck,10,'omaha')
  assert.deepEqual(legalHoldem(short,0).raise,{min:17,max:17})
})

test('Omaha room resumes before and during a hand with unchanged rules and cards',()=>{
  const room={id:'poker',instance:1,name:'Omaha table',live:true,phase:'waiting',hand:0,guests:0,ready:0,leaving:false,
    pokerSetup:{seats:2,bots:[{level:'expert',character:'milo'}],rule:'omaha'}}
  assert.deepEqual(decodePokerRoom(encodePokerRoom(room)),room)
  const poker=playHoldem(startHoldem([300,300],0,pokerDeck,10,'omaha'),0,{kind:'raise',to:30})
  const round={...room,phase:'round',hand:1,poker}
  assert.deepEqual(decodePokerRoom(encodePokerRoom(round)).poker,poker)
  const tampered=JSON.parse(encodePokerRoom(round))
  tampered.setup.rule='holdem'
  assert.equal(decodePokerRoom(JSON.stringify(tampered)),null)
})

test('multi-table restores independent variants and drops only invalid or duplicate rooms',async()=>{
  const {decodePokerSessions}=await import('../src/features/spectator-alpha/pokerRoomSave.ts')
  const base={id:'poker',name:'Practice table',live:true,phase:'round',hand:1,guests:0,ready:0,leaving:false}
  const bots=[{level:'expert',character:'milo'}]
  const a={...base,instance:1,pokerSetup:{seats:2,bots},poker:startHoldem([300,300],0,pokerDeck,10)}
  const b={...base,instance:2,pokerSetup:{seats:2,bots,rule:'omaha'},poker:startHoldem([300,300],0,[...pokerDeck].reverse(),10,'omaha')}
  b.poker=playHoldem(b.poker,0,{kind:'raise',to:30})
  const restored=decodePokerSessions(JSON.stringify([encodePokerRoom(a),'bad',encodePokerRoom(a),encodePokerRoom(b)]))
  assert.deepEqual(restored.map(r=>r.poker),[a.poker,b.poker])
  assert.deepEqual(restored.map(r=>r.poker.cards[0].length),[2,4])
})

test('table journal records actual action and street order and retains five events',()=>{
  let h=startHoldem([300,300],0,pokerDeck,10)
  assert.deepEqual(recentPokerEvents(h),[{id:'blinds',kind:'blinds',small:5,big:10}])
  h=playHoldem(h,0,{kind:'call'})
  h=playHoldem(h,1,{kind:'check'})
  assert.deepEqual(recentPokerEvents(h).map(e=>e.kind),['blinds','call','check','street'])
  h=playHoldem(h,1,{kind:'raise',to:10})
  h=playHoldem(h,0,{kind:'raise',to:20})
  const events=recentPokerEvents(h)
  assert.deepEqual(events.map(e=>e.kind),['call','check','street','bet','raise'])
  assert.deepEqual(events.slice(-2).map(e=>e.amount),[10,20])
})

test('table journal does not reveal streets after a preflop fold; logs automatic runout',()=>{
  const folded=playHoldem(startHoldem([300,300],0,pokerDeck,10),0,{kind:'fold'})
  assert.deepEqual(recentPokerEvents(folded).map(e=>e.kind),['blinds','fold'])
  const allIn=playHoldem(startHoldem([6,300],0,pokerDeck,10),0,{kind:'call'})
  const rows=recentPokerEvents(allIn)
  assert.equal(rows[1].allIn,true)
  assert.deepEqual(rows.slice(2).map(e=>e.street),[1,2,3])
})

test('opening all-in makes strong bots call and weak bots fold, without looking at hidden cards',()=>{
  const seedRandom=()=>{let seed=913;return ()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296}}
  const deal=(first)=>{
    const original=startHoldem([300,300],0,[...first,...pokerDeck.filter(c=>!first.includes(c))],10)
    return playHoldem(original,0,{kind:'raise',to:legalHoldem(original,0).raise.max})
  }
  const strong=deal(['A♠','K♠','A♥','K♥'])
  const weak=deal(['7♠','K♠','2♥','K♥'])
  assert.equal(legalHoldem(strong,1).call,290)
  for(const level of ['rookie','regular','expert']){
    const call=holdemBotAction(strong,1,level,seedRandom())
    assert.equal(call.kind,'call',level)
    assert.equal(playHoldem(strong,1,call).result.reason,'showdown')
    const fold=holdemBotAction(weak,1,level,seedRandom())
    assert.equal(fold.kind,'fold',level)
    const result=playHoldem(weak,1,fold).result
    assert.equal(result.reason,'last-player')
    assert.deepEqual(result.returned,[290,0])
    // Even the actual future runout and other seat's hole cards cannot influence the decision.
    const unseen=deal(['A♠','3♠','A♥','4♥','2♣','3♣','4♣','5♣','6♣','7♣','8♣','9♣'])
    assert.notDeepEqual(unseen.board,strong.board)
    assert.deepEqual(holdemBotAction(unseen,1,level,seedRandom()),call)
  }
})

test('fold ends a heads-up hand but leaves other opponents playing at a three-seat table',()=>{
  let h=startHoldem([300,300],0,pokerDeck,10)
  h=playHoldem(h,0,{kind:'fold'})
  assert.equal(h.result.reason,'last-player')
  assert.deepEqual(h.result.winners,[1])
  assert.equal(h.street,0)

  h=startHoldem([300,300,300],0,pokerDeck,10)
  h=playHoldem(h,0,{kind:'fold'})
  assert.equal(h.result,null)
  assert.equal(h.turn,1)
  assert.deepEqual(h.folded,[0])
  while(!h.result)h=checkOrCall(h)
  assert.equal(h.result.reason,'showdown')
  assert.ok(!h.result.winners.includes(0))
})

test('short opening all-in demands a full raise and does not reopen a prior check',()=>{
  let h=startHoldem([300,300,16,300],0,pokerDeck,10)
  while(h.street===0)h=checkOrCall(h)
  assert.equal(h.turn,1)
  h=playHoldem(h,1,{kind:'check'})
  h=playHoldem(h,2,{kind:'raise',to:6})
  assert.equal(legalHoldem(h,3).raise.min,16)
  assert.equal(playHoldem(h,3,{kind:'raise',to:10}),h)
  h=playHoldem(h,3,{kind:'call'})
  h=playHoldem(h,0,{kind:'call'})
  assert.equal(legalHoldem(h,1).raise,null)
  assert.equal(legalHoldem(h,1).call,6)
})

test('cumulative short all-ins reopen the action at the last full raise size',()=>{
  let h=startHoldem([300,25,30,300],0,pokerDeck,10)
  for(const [seat,to] of [[3,20],[0,20],[1,25],[2,30]]){
    assert.equal(h.turn,seat)
    h=playHoldem(h,seat,to===20&&seat===0?{kind:'call'}:{kind:'raise',to})
  }
  assert.equal(h.turn,3)
  assert.equal(legalHoldem(h,3).raise.min,40)
  h=playHoldem(h,3,{kind:'raise',to:40})
  assert.equal(legalHoldem(h,0).raise.min,50)
})

test('Omaha uses full nominal blinds for the preflop pot limit, not for payouts',()=>{
  let h=startHoldem([300,300,5],0,pokerDeck,10,'omaha')
  assert.equal(livePot(h),10)
  assert.deepEqual(legalHoldem(h,0).raise,{min:20,max:35})
  assert.equal(playHoldem(h,0,{kind:'raise',to:36}),h)
  h=playHoldem(h,0,{kind:'call'})
  h=playHoldem(h,1,{kind:'call'})
  assert.equal(h.street,1)
  assert.equal(livePot(h),25)
  assert.equal(legalHoldem(h,1).raise.max,25)
  while(!h.result)h=checkOrCall(h)
  assert.equal(h.result.total,25)
})

test('when three seats become two, a surviving big blind becomes the small blind',()=>{
  const prior=startHoldem([110,90,4],0,pokerDeck,10)
  assert.equal(prior.bigSeat,2)
  const stacks=[0,125,79]
  const dealer=nextDealer(stacks,prior.button,prior.bigSeat)
  const h=startHoldem(stacks,dealer,pokerDeck,10)
  assert.equal(h.smallSeat,2)
  assert.equal(h.bigSeat,1)
  assert.equal(h.turn,2)
  assert.equal(nextDealer(stacks,dealer,h.bigSeat),1)
})
