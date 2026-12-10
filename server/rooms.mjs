import {MAX_SLOTS_ROOM_ATTENDEES} from '../src/features/spectator-alpha/practiceRules.ts'
import {initMultiplayerDice,touchMultiplayerDice,advanceMultiplayerDice,playMultiplayerDice,multiplayerDiceView,multiplayerDiceProgress} from './dice-multiplayer.mjs'
import {isPlayableCharacter} from '../src/features/characters/roster.ts'
import {MAX_BLACKJACK_PLAYERS} from '../src/features/spectator-alpha/blackjack.ts'
import {solos,timed,shared,supported,initGame,otherPlay,otherView,advanceBlackjackCards,startTable,startTimedRound,tableTurn,settleDepartures,clockRoster,sessionProgress,recordCompletedGame} from './games.mjs'
import { randomBytes, randomUUID, randomInt } from 'node:crypto'
import { startHoldem, playHoldem, legalHoldem, livePot, nextDealer, startingChips, blindsFor, holdemBotAction, pokerMatchWinner } from '../src/features/spectator-alpha/holdem.ts'
import {recentPokerEvents} from '../src/features/spectator-alpha/pokerJournalEvents.ts'
import {pokerBotCharacters,pokerBotLevels} from '../src/features/spectator-alpha/pokerRoom.ts'
import {blackjackBotMove,mahjongBotMove} from './tableBots.mjs'
import { shufflePokerDeck, communityCount } from '../src/features/spectator-alpha/pokerDemo.ts'

class RoomError extends Error {
  constructor(message, status = 409) { super(message); this.status = status }
}
function requireThat(condition, message, status) {
  if (!condition) throw new RoomError(message, status)
}
const random = () => randomInt(2 ** 32) / 2 ** 32
const running = room => room.game==='poker' ? Boolean(room.hand && (!room.hand.result || room.pokerReveal)) : shared.includes(room.game) && !!room.state && !room.state.done
const occupied = room => room.seats.filter(Boolean)
const readySeats = room => room.seats.every((who,i)=>!who || room.stacks[i]===0 || who===room.owner || !!room.members.get(who)?.botLevel || room.ready.has(who))
const blackjackAutoMs=3500
const blackjackPresent = (room,at) => room.seats.some(id=>id && !room.leaving.has(id) && !room.members.get(id)?.botLevel && at-(room.seen.get(id)??-Infinity)<30000)
const blackjackCanRedeal = (room,at) => !room.closed && occupied(room).length>0 && !room.offer && readySeats(room) && blackjackPresent(room,at)

const reactions = ['♥', '👏', '✨', '👍']
const membership = (room, id) => room.members.has(id)
const canView = (room,user) => room.visibility!=='private'||membership(room,user.id)||user.invites.has(room.id)
const finishedPoker = room => room.game==='poker' && room.hand?.result && !room.pokerReveal && pokerMatchWinner(room.hand.stacks)!==null
const canSeat = room => !running(room) && !finishedPoker(room) && room.seats.includes(null) && (room.game!=='blackjack'||occupied(room).length<MAX_BLACKJACK_PLAYERS)
function minesFieldStatus(field){
  if(field.hit!==null)return {status:'lost',points:0}
  if(field.banked||field.opened.length===22)return {status:field.banked?'banked':'cleared',points:field.history[0]?.points??0}
  return {status:field.opened.length?'playing':'ready'}
}
function phase(room) {
  if(room.personalMines){
    const fields=[...room.personalMines.values()]
    return fields.some(field=>minesFieldStatus(field).status==='playing')?'round':fields.some(field=>field.round>0)?'result':'lobby'
  }
  if(room.diceMulti)return room.diceMulti.stage==='betting'?'round':room.diceMulti.history.length?'result':'lobby'
  if(timed.includes(room.game))return clockRoster(room).phase
  if(solos.includes(room.game) && (room.state.pending || room.game==='mines' && !room.state.banked && room.state.opened.length && room.state.hit===null && room.state.opened.length<22))return 'round'
  if(solos.includes(room.game))return room.state.round?'result':'lobby'
  return running(room)?'round':room.hand||room.state?.done?'result':'lobby'
}
function updateOffer(room) {
  if (room.offer && room.offer.until <= Date.now()) {
    room.queue = room.queue.filter(id => id !== room.offer.id)
    room.offer = null
  }
  if (!room.offer && room.queue.length && canSeat(room))
    room.offer = { id: room.queue[0], until: Date.now() + 15000 }
}
function sit(room, id) {
  const seat = room.seats.indexOf(null)
  requireThat(canSeat(room), 'No open seat between rounds')
  room.seats[seat] = id
  room.stacks[seat] = startingChips
  if(room.personalMines)room.personalMines.set(id,{...initGame('mines'),revision:++room.minesFieldRevision})
  room.ready.delete(id)
  room.queue = room.queue.filter(item => item !== id)
  if (room.offer?.id === id) room.offer = null
  updateOffer(room)
}
function remove(room, id) {
  const seat = room.seats.indexOf(id)
  room.personalMines?.delete(id)
  if (seat >= 0) { room.seats[seat] = null; room.stacks[seat] = 0 }
  if(room.releasing.has(id))room.releasing.delete(id)
  else{room.members.delete(id);room.seen.delete(id)}
  if(timed.includes(room.game))room.state.entries.delete(id)
  room.ready.delete(id)
  room.leaving.delete(id)
  room.queue = room.queue.filter(item => item !== id)
  if (room.offer?.id === id) room.offer = null
}
function settle(room, at=Date.now()) {
  if(room.game!=='poker'){
    recordCompletedGame(room)
    settleDepartures(room,remove,requireThat)
    if(room.game==='blackjack' && room.state?.stage){
      updateOffer(room)
      if(room.state.done && blackjackCanRedeal(room,at))room.blackjackNextDealAt??=at+blackjackAutoMs
      return
    }
    // Each draw, discard, claim or pass reduces the remaining actions of the hand.
    while(running(room)){
      const seat=tableTurn(room), id=room.seats[seat], bot=room.members.get(id)?.botLevel
      if(!bot)break
      const play=room.game==='blackjack'?blackjackBotMove(room.state,seat,bot,random):mahjongBotMove(otherView(room,id),bot,random)
      otherPlay(room,id,{...play,revision:room.revision},random,requireThat)
      // Save scores before departures can remove the player profiles.
      recordCompletedGame(room)
      settleDepartures(room,remove,requireThat)
    }
    recordCompletedGame(room)
    updateOffer(room)
    return
  }
  // Legacy/test callers can still use synchronous play; live bot tables use the server clock.
  while(!room.hand?.result && running(room)){
    const seat=room.hand.turn,id=room.seats[seat],bot=room.members.get(id)?.botLevel
    if(room.pokerPaced && bot && !room.leaving.has(id))break
    if(!bot&&!room.leaving.has(id))break
    playPokerBot(room,seat,bot)
  }
  if(room.hand?.result){
    if(room.pokerPaced){
      room.pokerReveal??={street:room.hand.moves.at(-1)?.street??0,at:at+1100}
    }else finalizePoker(room)
  }
}
function playPokerBot(room,seat,bot){
  const next=playHoldem(room.hand,seat,bot?holdemBotAction(room.hand,seat,bot,random):{kind:'fold'})
  if(next===room.hand)throw new Error('Invalid automated poker action')
  room.hand=next
}
function finalizePoker(room){
  room.stacks=[...room.hand.stacks]
  for(const id of [...room.leaving])remove(room,id)
  room.ready.clear()
  updateOffer(room)
}
const fundedPokerSeats=room=>room.seats.flatMap((id,seat)=>id&&room.stacks[seat]>0?[seat]:[])
function botFinale(room){
  const owner=room.seats.indexOf(room.owner)
  const funded=fundedPokerSeats(room)
  return room.game==='poker' && room.pokerPaced && owner>=0 && room.stacks[owner]===0 &&
    funded.length>=2 && funded.every(i=>room.members.get(room.seats[i])?.botLevel)
}
function dealPoker(room,at,pace){
  room.dealer=nextDealer(room.stacks,room.dealer,room.hand?.bigSeat)
  room.serial++
  room.pokerClock=null
  room.pokerReveal=null
  room.pokerPaced=pace && fundedPokerSeats(room).some(i=>room.members.get(room.seats[i])?.botLevel)
  room.dealt=[...room.seats]
  room.dealtProfiles=room.dealt.map(who=>room.members.get(who)??null)
  room.dealtNames=room.dealtProfiles.map(p=>p?.name)
  room.hand=startHoldem(room.stacks,room.dealer,shufflePokerDeck(random),blindsFor(room.serial),room.rule)
  settle(room,at)
}
function advancePoker(room,at,turnMs){
  if(room.closed || room.game!=='poker' || !room.pokerPaced || !room.hand)return false
  let advanced=false
  if(room.pokerReveal){
    if(at<room.pokerReveal.at)return false
    if(room.pokerReveal.street<room.hand.street){
      room.pokerReveal.street++
      room.pokerReveal.at=at+1150
    }else{
      room.pokerReveal=null
      finalizePoker(room)
    }
    advanced=true
  }else if(!room.hand.result){
    const seat=room.hand.turn,id=room.seats[seat],bot=room.members.get(id)?.botLevel
    if(!bot)return false
    const key='turn:'+room.serial+':'+room.hand.moves.length+':'+seat
    if(room.pokerClock?.key!==key){
      const large=legalHoldem(room.hand,seat)?.call>=room.hand.bigBlind*2
      room.pokerClock={key,at:at+randomInt(900,1701)+(large?450:0)}
      return true
    }
    if(at<room.pokerClock.at)return false
    room.pokerClock=null
    playPokerBot(room,seat,bot)
    settle(room,at)
    advanced=true
  }else if(botFinale(room) && !room.pokerPaused && !room.offer){
    const key='deal:'+room.serial
    if(room.pokerClock?.key!==key){
      room.pokerClock={key,at:at+6500}
      return true
    }
    if(at<room.pokerClock.at)return false
    dealPoker(room,at,true)
    advanced=true
  }
  if(advanced){
    room.revision++
    resetTurnDeadline(room,at,turnMs)
  }
  return advanced
}
function dealBlackjack(room,at){
  room.blackjackActionAt=null
  room.blackjackNextDealAt=null
  startTable(room,random,at)
}
function advanceBlackjack(room,at,turnMs){
  if(room.closed || room.game!=='blackjack' || !room.blackjackPaced || !room.state?.stage)return false
  let advanced=false
  if(room.state.done){
    updateOffer(room)
    if(!blackjackCanRedeal(room,at)){
      if(room.blackjackNextDealAt==null)return false
      room.blackjackNextDealAt=null
      return true
    }
    if(room.blackjackNextDealAt==null){
      room.blackjackNextDealAt=at+blackjackAutoMs
      return true
    }
    if(at<room.blackjackNextDealAt)return false
    dealBlackjack(room,at)
    advanced=true
  }else if(advanceBlackjackCards(room,at)){
    room.blackjackActionAt=null
    settle(room,at)
    advanced=true
  }else if(room.state.stage==='player'){
    const seat=tableTurn(room),id=room.seats[seat],bot=room.members.get(id)?.botLevel
    const leaving=room.leaving.has(id)
    if(!bot&&!leaving)return false
    const key=`${room.serial}:${seat}:${room.state.hands[seat].length}:${leaving}`
    if(room.blackjackActionAt?.key!==key){
      room.blackjackActionAt={key,at:at+(leaving?320:randomInt(880,1551))}
      return true
    }
    if(at<room.blackjackActionAt.at)return false
    const move=leaving?{kind:'stand'}:blackjackBotMove(room.state,seat,bot,random)
    room.blackjackActionAt=null
    otherPlay(room,id,{...move,revision:room.revision},random,requireThat,at)
    settle(room,at)
    advanced=true
  }
  if(advanced){
    room.revision++
    resetTurnDeadline(room,at,turnMs)
  }
  return advanced
}
const humanTurn = room => {
  if(room.closed || !running(room))return null
  const seat=room.game==='poker'?room.hand.turn:tableTurn(room)
  const id=room.seats[seat]
  return id&&!room.members.get(id)?.botLevel&&!(room.state?.stage&&room.game==='blackjack'&&room.leaving.has(id))?id:null
}
function resetTurnDeadline(room, now, turnMs){
  const next=humanTurn(room)?now+turnMs:null
  if((room.turnDeadline??null)===next)return false
  room.turnDeadline=next
  return true
}
function expireTurn(room, now, turnMs){
  const id=humanTurn(room)
  if(!id || !Number.isFinite(room.turnDeadline))return resetTurnDeadline(room,now,turnMs)
  if(now<room.turnDeadline)return false
  if(room.game==='poker'){
    const seat=room.hand.turn
    const legal=legalHoldem(room.hand,seat)
    const next=playHoldem(room.hand,seat,{kind:legal?.check?'check':'fold'})
    if(next===room.hand)throw new Error('Invalid timed poker action')
    room.hand=next
  }else{
    const seat=tableTurn(room)
    const hand=room.state.hand
    const move=room.game==='blackjack'?{kind:'stand'}:hand.phase==='claim'?{kind:'pass'}:{
      kind:'discard',index:Math.max(0,hand.hands[seat].lastIndexOf(hand.drawnTile)),
    }
    otherPlay(room,id,{...move,revision:room.revision},random,requireThat,now)
  }
  settle(room,now)
  room.revision++
  resetTurnDeadline(room,now,turnMs)
  return true
}
function summary(room, id) {
  return { id: room.id, name: room.name, game:room.game, rule: room.rule, visibility:room.visibility??'public', capacity: room.seats.length,
    ...(room.game==='slots'?{slotsAttendance:{count:room.members.size,max:MAX_SLOTS_ROOM_ATTENDEES}}:{}),
    players: timed.includes(room.game)?clockRoster(room).playing.length:occupied(room).length, phase: phase(room), joined: membership(room,id),
    host: room.members.get(room.owner)?.name, yourTurn: running(room) && room.seats[room.game==='poker'?room.hand.turn:tableTurn(room)] === id }
}
function project(room, id) {
  updateOffer(room)
  const seat=room.seats.indexOf(id), hand=room.hand
  const playing=timed.includes(room.game)?clockRoster(room).playing:room.seats
  const dealt=hand && room.dealt[seat] === id
  const reveal=room.pokerReveal
  const visibleStreet=reveal?.street??hand?.street
  const result=reveal?null:hand?.result
  const matchWinner=result?pokerMatchWinner(hand.stacks):null
  const tabled=hand?.result?.reason==='showdown' ? hand.result.scores : null
  const roomScores=reveal?{...room,hand:{...hand,result:null,stacks:hand.opening.map((chips,i)=>chips-hand.paid[i])}}:room
  const mine=room.personalMines?.get(id)
  const personalRoom=room.personalMines?{...room,owner:id,state:mine??initGame('mines')}:room
  const minesLobby=room.personalMines?{personal:!!mine,fieldRevision:mine?.revision,
    players:room.seats.flatMap(who=>{
      if(!who)return []
      const {name,character}=room.members.get(who)
      return [{id:who,name,character,mine:who===id,host:who===room.owner,...minesFieldStatus(room.personalMines.get(who))}]
    })}:undefined
  const state=room.state?{kind:room.game,...otherView(personalRoom,id),
    ...(room.diceMulti?multiplayerDiceView(room.diceMulti,id,room.seats):{}),...(minesLobby?{minesLobby}:{})}:null
  const nonWatchers=state?.roulettePlayers?.map(player=>player.id)??playing
  const projectedAt=Date.now()
  const watching=[...room.seen].filter(([who,seen])=>!nonWatchers.includes(who) && room.members.has(who) && projectedAt-seen<30000)
  const slotsViewers=room.game==='slots'&&membership(room,id)?[...room.members].flatMap(([who,{name,character}])=>
    who===room.owner?[]:[{id:who,name,character}]):undefined
  return { ...summary(room,id), owner: room.owner, serial:room.serial, revision:room.revision,
    turnDeadline:room.turnDeadline??null,
    ...(room.owner===id&&room.inviteKey?{inviteKey:room.inviteKey}:{}),
    ...(room.game==='poker'?{pokerTempo:reveal?(tabled?'runout':'settling'):botFinale(room)?(room.pokerPaused?'paused':'autoplay'):null}:{}),
    role: !membership(room,id) ? 'visitor' : id === room.owner ? 'owner' : playing.includes(id) ? 'player' : 'spectator',
    seat, seats:room.seats.map((who,i)=> who ? {id:who,...room.members.get(who), ready:!!room.members.get(who)?.botLevel||room.ready.has(who),
      leaving:room.leaving.has(who), chips:running(room) && hand ? roomScores.hand.stacks[i] : room.stacks[i]} : null),
    session:room.diceMulti?multiplayerDiceProgress(room.diceMulti):room.personalMines?(mine?sessionProgress(personalRoom):{completed:0,unit:'pts',scores:[]}):sessionProgress(roomScores),
    watchers:watching.length,...(slotsViewers?{slotsViewers}:{}), reactions:room.reactions, messages:(room.game==='blackjack'||room.game==='roulette'||room.game==='dice'||room.game==='slots'||room.game==='mines')?room.messages.map(m=>({...m,mine:m.sender===id})):room.messages,
    queued:room.queue.indexOf(id)+1, offered:room.offer?.id === id ? room.offer.until : null,
    canSit:canSeat(room) && !room.queue.length, canStart:!running(room) && !finishedPoker(room) && !room.offer && !(botFinale(room)&&!room.pokerPaused) && !(room.game==='blackjack'&&room.state?.stage) &&
      (room.game==='mahjong' ? occupied(room).length===4 : room.game==='blackjack' ? occupied(room).length>=1 : room.seats.filter((who,i)=>who && room.stacks[i]>0).length >= 2) &&
      readySeats(room),
    state,
    hand: !hand ? null : { journal:recentPokerEvents(reveal?{...hand,street:visibleStreet}:hand), players:room.dealtProfiles,
      result:result??null,matchWinner,...(matchWinner===null?{}:{matchWinnerChips:hand.stacks[matchWinner]}),
      // Only tabled hands are public. Folded cards never enter the room feed.
      shownCards:hand.cards.map((cards,seat)=>tabled && Object.hasOwn(tabled,seat) ? cards : []),
      street:visibleStreet, board:hand.board.slice(0,communityCount[visibleStreet]),
      ownCards:dealt ? hand.cards[seat] : [], pot:livePot(hand), turn:hand.turn,
      folded:hand.folded, bets:hand.bets, button:hand.button, bigBlind:hand.bigBlind, smallSeat:hand.smallSeat, bigSeat:hand.bigSeat,
      winners:result ? result.winners.map(i=>room.dealtNames[i]) : [],
      legal:dealt ? legalHoldem(hand,seat) : null } }
}
const cleanRoomName = name => name.normalize('NFC').trim().replace(/\s+/gu,' ')
const roomNameKey = name => cleanRoomName(name).toLowerCase()
function suggestRoomName(rooms, current) {
  const taken=new Set([...rooms.values()].filter(room=>!room.closed).map(room=>roomNameKey(room.name)))
  taken.add(roomNameKey(current))
  const moods=['Алый','Лунный','Янтарный','Тихий','Неоновый','Бархатный','Ночной','Сиреневый']
  const places=['зал','салон','клуб','уголок']
  const names=moods.flatMap(mood=>places.map(place=>mood+' '+place))
  const available=names.filter(name=>!taken.has(roomNameKey(name)))
  if(available.length)return available[randomInt(available.length)]
  const base=names[randomInt(names.length)]
  for(let n=2;;n++){
    const name=base+' '+n
    if(!taken.has(roomNameKey(name)))return name
  }
}
function createRoom(body, user, blackjackPacing, at, rooms) {
  const {name,game,visibility='public'}=body
  requireThat(supported.includes(game),'Unknown game',400)
  requireThat(visibility==='public'||visibility==='private','Unknown room visibility',400)
  const capacity=game==='dice'||game==='mines'?(body.capacity??1):game==='mahjong'?4:solos.includes(game)||timed.includes(game)?1:body.capacity
  const rule=game==='poker'?body.rule:null
  const cleanName=typeof name==='string'?cleanRoomName(name):''
  requireThat(cleanName.length>=2 && cleanName.length<=32,'Choose a 2–32 character room name',400)
  const key=roomNameKey(cleanName)
  for(const existing of rooms.values()){
    requireThat(existing.closed || roomNameKey(existing.name)!==key,'That room name is already taken. Choose another name.',409)
  }
  requireThat((game!=='poker'||['holdem','omaha'].includes(rule)) && Number.isInteger(capacity) && capacity>=(game==='poker'?2:1) && capacity<=(game==='blackjack'?MAX_BLACKJACK_PLAYERS:6),'Invalid table settings',400)
  const bots=body.bots===undefined?[]:body.bots
  requireThat(Array.isArray(bots)&&bots.length<=capacity-1&&(game==='poker'||shared.includes(game)||!bots.length),'Too many bots for this table',400)
  const choices=bots.map(bot=>{
    const character=pokerBotCharacters.find(x=>x.id===bot?.character)
    requireThat(character&&pokerBotLevels.some(x=>x.id===bot?.level),'Invalid bot difficulty or character',400)
    return {character,level:bot.level}
  })
  const room={game,state:initGame(game),id:randomUUID(),name:cleanName,owner:user.id,rule,visibility,inviteKey:visibility==='private'?randomBytes(24).toString('base64url'):null,seats:Array(capacity).fill(null),
    stacks:Array(capacity).fill(0),members:new Map([[user.id,profile(user,body)]]),ready:new Set(),
    leaving:new Set(),releasing:new Set(),seen:new Map(),queue:[],offer:null,hand:null,serial:0,revision:0,dealer:-1,reactions:[],messages:[]}
  if(game==='dice'&&capacity>1)room.diceMulti=initMultiplayerDice(at)
  if(game==='mines'&&capacity>1){room.personalMines=new Map();room.minesFieldRevision=0}
  if(game==='blackjack'){room.blackjackPaced=blackjackPacing; room.seen.set(user.id,at)}
  sit(room,user.id)
  choices.forEach(({character,level},i)=>{
    // Bots are seat records, never browser identities and never able to authenticate.
    const id='bot:'+randomUUID()
    sit(room,id)
    room.members.set(id,{name:character.name+' · Bot '+(i+1),character:character.id,botLevel:level})
  })
  return room
}
function profile(user,body) {
  const character=isPlayableCharacter(body.character)?body.character:'goro-rey'
  return {name:user.name,character}
}
function mutate(room,user,body,at,pokerPacing) {
  const id=user.id, seat=room.seats.indexOf(id)
  updateOffer(room)
  if (body.action==='join' || body.action==='watch') {
    if (membership(room,id)) return
    if(room.game==='slots')requireThat(room.members.size<MAX_SLOTS_ROOM_ATTENDEES,'Комната Slots заполнена. Дождись, пока освободится место.')
    if (body.action==='join') {
      requireThat(canSeat(room) && !room.queue.length,'Seat unavailable. You can watch this room.')
      sit(room,id)
    }
    room.members.set(id,profile(user,body))
    return
  }
  requireThat(membership(room,id),'Join the room first',403)
  switch (body.action) {
    case 'ready':
      requireThat(seat>=0 && id!==room.owner && !running(room),'Cannot change readiness')
      if (body.value === true) room.ready.add(id)
      else room.ready.delete(id)
      break
    case 'startTimed':
      requireThat(id===room.owner && timed.includes(room.game),'Only the owner can start this round',403)
      startTimedRound(room,requireThat)
      break
    case 'start':
      requireThat(id===room.owner,'Only the owner can deal',403)
      const pacedStart=room.game==='blackjack'&&room.blackjackPaced
      const current=pacedStart?(body.serial===undefined||body.serial===room.serial):body.revision===room.revision
      requireThat(current && project(room,id).canStart,'Wait for ready players and resolve seat offers')
      requireThat(room.game==='poker' || shared.includes(room.game),'This game has no deal action')
      if(pacedStart){dealBlackjack(room,at);break}
      if(room.game!=='poker'){startTable(room,random,at);settle(room,at);break}
      dealPoker(room,at,pokerPacing)
      break
    case 'move': {
      requireThat(room.game==='poker' && seat>=0 && running(room) && room.hand.turn===seat && !room.leaving.has(id),'It is not your turn',403)
      requireThat(body.revision===room.revision,'This move is out of date')
      requireThat(['fold','check','call','raise'].includes(body.move?.kind),'Unknown move',400)
      const move=body.move.kind==='raise'?{kind:'raise',to:body.move.to}:{kind:body.move.kind}
      const next=playHoldem(room.hand,seat,move)
      requireThat(next!==room.hand,'Illegal move')
      room.hand=next
      settle(room,at)
      break
    }
    case 'play':
      if(room.diceMulti){playMultiplayerDice(room,id,body,at,requireThat);return}
      if(room.personalMines){
        const field=room.personalMines.get(id)
        requireThat(seat>=0&&field,'Займи место, чтобы открыть личное поле.',403)
        requireThat(body.fieldRevision===field.revision,'Поле уже изменилось. Повтори ход.')
        otherPlay({...room,owner:id,state:field},id,{...body,revision:room.revision},random,requireThat,at)
        field.revision=++room.minesFieldRevision
        return
      }
      requireThat(room.game!=='poker','Choose a poker move')
      requireThat(!room.state?.stage||room.game!=='blackjack'||!room.leaving.has(id),'You released this seat',403)
      otherPlay(room,id,body,random,requireThat,at)
      if(shared.includes(room.game))settle(room,at)
      if(timed.includes(room.game))return
      break
    case 'queue':
      requireThat(room.game==='poker'||shared.includes(room.game),'There is no seat queue for this game')
      requireThat(seat<0,'You already hold a seat')
      if (!room.queue.includes(id)) room.queue.push(id)
      updateOffer(room)
      break
    case 'cancel':
      room.queue=room.queue.filter(who=>who!==id)
      if(room.offer?.id===id) room.offer=null
      updateOffer(room)
      break
    case 'acceptOffer':
      requireThat(room.offer?.id===id && room.offer.until===body.until,'This seat offer expired')
      sit(room,id)
      break
    case 'sit':
      requireThat(seat<0 && (!room.queue.length || room.offer?.id===id),'Wait for a seat offer')
      sit(room,id)
      break
    case 'pauseBots':
      requireThat(id===room.owner && botFinale(room) && !running(room) && room.hand?.result,'Bots can pause between hands')
      room.pokerPaused=body.value===true
      room.pokerClock=null
      break
    case 'newMatch':
      requireThat(room.game==='poker' && id===room.owner && room.hand?.result && !running(room),'Finish the hand first')
      room.hand=null
      room.pokerReveal=null
      room.pokerClock=null
      room.pokerPaused=false
      room.serial=0
      room.dealer=-1
      room.ready.clear()
      room.stacks=room.seats.map(who=>who?startingChips:0)
      break
    case 'message': {
      const message=typeof body.text==='string'?body.text.trim():''
      requireThat(message.length>0 && message.length<=200,'Messages must contain 1–200 characters',400)
      room.messages=[...room.messages.slice(-29),{id:randomUUID(),sender:id,name:user.name,text:message,at:Date.now(),
        ...(room.game==='blackjack'?{character:room.members.get(id)?.character,line:body.line===true&&seat>=0&&running(room)}:
          room.game==='roulette'||room.game==='dice'||room.game==='slots'||room.game==='mines'?{character:room.members.get(id)?.character,line:body.line===true&&(room.game==='roulette'||id===room.owner||!!(room.diceMulti||room.personalMines)&&seat>=0)}:{})}]
      return
    }
    case 'react':
      requireThat(reactions.includes(body.symbol),'Unknown reaction',400)
      room.reactions=[...room.reactions.slice(-11),{id:randomUUID(),name:user.name,symbol:body.symbol}]
      return
    case 'release':
      requireThat(seat>=0 && id!==room.owner,'Only a guest player can release their seat')
      room.releasing.add(id)
      if(running(room)){room.leaving.add(id);settle(room,at)}
      else{remove(room,id);updateOffer(room)}
      break
    case 'leave':
      room.releasing.delete(id)
      requireThat(id!==room.owner,'Use Close room to end your table')
      if (seat>=0 && running(room)) { room.leaving.add(id); settle(room,at) }
      else { remove(room,id); updateOffer(room) }
      break
    case 'close':
      requireThat(id===room.owner,'Only the owner can close this session',403)
      room.closed=true
      break
    default: throw new RoomError('Unknown room action',400)
  }
  room.revision++
}
async function jsonBody(req) {
  requireThat(req.headers['content-type']?.split(';')[0]==='application/json','Expected JSON',415)
  let raw=''
  for await (const chunk of req) {
    raw+=chunk
    requireThat(Buffer.byteLength(raw)<=8192,'Request too large',413)
  }
  let body
  try { body=JSON.parse(raw) } catch { throw new RoomError('Invalid JSON',400) }
  requireThat(body && typeof body==='object' && !Array.isArray(body),'Invalid request',400)
  return body
}
export function roomMiddleware(store,{now=Date.now,turnMs=45000,background=false,pokerPacing=background,blackjackPacing=true,secureCookies=false,accountIdentity}={}) {
  let {rooms,sessions}=store?.load()??{rooms:new Map(),sessions:new Map()}
  function persist(){
    if(!store)return
    try{store.save({rooms,sessions})}
    catch(error){;({rooms,sessions}=store.load());throw error}
  }
  function tick(){
    const at=now()
    let changed=false
    for(const room of rooms.values()){
      if(room.game==='blackjack')room.blackjackPaced=blackjackPacing
      const advanced=advancePoker(room,at,turnMs)||advanceBlackjack(room,at,turnMs)
      if(advanced || expireTurn(room,at,turnMs))changed=true
      if(advanceMultiplayerDice(room,at,random))changed=true
    }
    if(changed)persist()
  }
  const clock=background?setInterval(()=>{
    try{tick()}catch(error){console.error(error)}
  },250).unref():null
  const middleware=async (req,res,next)=>{
    const path=req.url.split('?')[0]
    if (!path.startsWith('/api/game-rooms')) return next()
    const send=(status,value)=>{
      if(req.method==='POST' && status<300){
        try{persist()}
        catch(error){res.removeHeader('Set-Cookie');throw error}
      }
      res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','Vary':res.hasHeader('Vary')?'Authorization, Cookie':'Cookie'})
      res.end(JSON.stringify(value))
    }
    try {
      const post=req.method==='POST'
      requireThat(post || req.method==='GET','Unsupported method',405)
      if (post && req.headers.origin) requireThat(new URL(req.headers.origin).host===req.headers.host,'Origin mismatch',403)
      // Parse the body before taking the state snapshot. From tick through the
      // response, there is no await where a deadline or another move can interleave.
      const body=post?await jsonBody(req):null
      tick()
      const account=accountIdentity?.(req)
      if(accountIdentity&&!account){res.setHeader('X-Caze-Auth','required');return send(401,{error:'Sign in to Caze.exe'})}
      const token=account?'account:'+account.id:(req.headers.cookie??'').match(/(?:^|; *)caze_participant=([a-f0-9]{64})(?:;|$)/)?.[1]
      let user=sessions.get(token)
      if(path==='/api/game-rooms/identity' && post) {
        if (!user) {
          const secret=account?token:randomBytes(32).toString('hex')
          user={id:account?.id??randomUUID(),name:account?.name??('Player '+(sessions.size+1)), history:new Map(), invites:new Map()}
          sessions.set(secret,user)
          if(!account)res.setHeader('Set-Cookie','caze_participant='+secret+'; HttpOnly; SameSite=Strict; Path=/api/game-rooms; Max-Age=2592000'+(secureCookies?'; Secure':''))
        }
        return send(200,{id:user.id})
      }
      requireThat(user,'Reconnect to the room server',401)
      const limit=()=>requireThat([...rooms.values()].filter(r=>membership(r,user.id)).length<10,'Ten active sessions already open')
      const record=room=>{
        user.history.delete(room.id)
        user.history.set(room.id,{visitedAt:Date.now(),role:project(room,user.id).role,id:room.id,name:room.name,game:room.game,rule:room.rule})
        if(user.history.size>100) user.history.delete(user.history.keys().next().value)
      }
      if(path==='/api/game-rooms/suggest-name'&&!post) {
        const current=new URL(req.url,'http://localhost').searchParams.get('current')??''
        return send(200,{name:suggestRoomName(rooms,current.slice(0,128))})
      }
      if(path==='/api/game-rooms') {
        if(!post) {
          const offers=[]
          for(const room of rooms.values()) {
            if(!room.queue.includes(user.id)) continue
            updateOffer(room)
            if(room.offer?.id===user.id) offers.push({id:room.id,name:room.name,until:room.offer.until})
          }
          offers.sort((a,b)=>a.until-b.until)
          return send(200,{serverNow:Date.now(),account:account?.name??null,offers,invites:[...user.invites.values()].reverse(),rooms:[...rooms.values()].filter(r=>canView(r,user)).map(r=>summary(r,user.id)),history:[...user.history.values()].reverse()})
        }
        limit()
        const room=createRoom(body,user,blackjackPacing,now(),rooms)
        rooms.set(room.id,room); record(room)
        return send(201,{...project(room,user.id),serverNow:now()})
      }
      const room=rooms.get(path.slice('/api/game-rooms/'.length))
      requireThat(room,'Room is closed or does not exist',404)
      if(post) {
        requireThat(!room.closed,'Room is closed',404)
        if(body.action==='previewInvite') {
          requireThat(canView(room,user)||(typeof room.inviteKey==='string' && body.inviteKey===room.inviteKey),'Room is closed or does not exist',404)
          user.invites.set(room.id,{id:room.id,name:room.name,game:room.game,rule:room.rule})
          return send(200,{...project(room,user.id),serverNow:now()})
        }
        requireThat(canView(room,user),'Room is closed or does not exist',404)
        if(['join','watch'].includes(body.action) && !membership(room,user.id)) limit()
        const before=humanTurn(room)
        mutate(room,user,body,now(),pokerPacing)
        if(before!==humanTurn(room)||['start','move','play','newMatch'].includes(body.action))
          resetTurnDeadline(room,now(),turnMs)
        if(['join','watch','sit','acceptOffer'].includes(body.action)) record(room)
        if(room.closed) {rooms.delete(room.id);return send(200,{closed:true})}
      }
      requireThat(canView(room,user),'Room is closed or does not exist',404)
      if(membership(room,user.id))room.seen.set(user.id,room.game==='blackjack'?now():Date.now())
      if(touchMultiplayerDice(room,user.id,now())&&!post)persist()
      return send(200,{...project(room,user.id),serverNow:now()})
    } catch(error) {
      if(!(error instanceof RoomError)) console.error(error)
      send(error.status??500,{error:error instanceof RoomError ? error.message : 'Room server error'})
    }
  }
  middleware.stop=()=>{if(clock)clearInterval(clock)}
  return middleware
}
