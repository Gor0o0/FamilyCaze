import type { TableHost } from './HostedTable'
import { pokerDeck } from './pokerDemo.ts'
import { blindsFor,startHoldem,playHoldem,startingChips,type HoldemAction } from './holdem.ts'
import { normalizePokerSetup, pokerHoleCount, pokerBotCharacters, pokerBotLevels, pokerSeatCounts, type PokerBot, type PokerSeatCount } from './pokerRoom.ts'

// Retain this private demo only within the current tab.
export const pokerRoomSaveKey = 'caze-hosted-poker-v2'
const asRecord = (value:unknown):Record<string,unknown>|null =>
  value!==null && typeof value==='object' && !Array.isArray(value) ? value as Record<string,unknown> : null
const integer = (value:unknown,min:number,max:number):value is number =>
  typeof value==='number' && Number.isSafeInteger(value) && value>=min && value<=max
const recognizedCards = new Set(pokerDeck)
const legacyKey='caze-hosted-poker-v1'

export function encodePokerRoom(room:TableHost|null):string|null {
  if (room?.id!=='poker' || !room.live || !room.pokerSetup) return null
  const {instance,name,phase,hand,guests,ready,leaving,pokerSetup,poker,pokerLedger} = room
  const deal = poker && phase!=='waiting' ? {
    opening:poker.opening,button:poker.button,deck:poker.deck,
    moves:poker.moves.map(({seat,action})=>({seat,action})),
  } : null
  return JSON.stringify({version:2,instance,name,phase,hand,guests,ready,leaving,setup:pokerSetup,deal,ledger:phase==='waiting'?pokerLedger:null})
}

export function decodePokerRoom(raw:string|null):TableHost|null {
  if (!raw || raw.length>32000) return null
  try {
    const saved=asRecord(JSON.parse(raw))
    if (!saved || saved.version!==2) return null
    const {instance,name,phase,hand,guests,ready,leaving}=saved
    if (!integer(instance,1,Number.MAX_SAFE_INTEGER-1) || typeof name!=='string' || name.trim().length<2 || name.length>32 ||
      (phase!=='waiting' && phase!=='round' && phase!=='result') || !integer(hand,0,Number.MAX_SAFE_INTEGER-1) ||
      !integer(guests,0,5) || !integer(ready,0,guests) || typeof leaving!=='boolean') return null

    const setup=asRecord(saved.setup)
    if (!setup || !pokerSeatCounts.includes(setup.seats as PokerSeatCount) || !Array.isArray(setup.bots)) return null
    const seats=setup.seats as PokerSeatCount
    if (guests+setup.bots.length+1>seats) return null
    const bots:PokerBot[]=[]
    for (const entry of setup.bots) {
      const bot=asRecord(entry)
      const character=pokerBotCharacters.find(item=>item.id===bot?.character)?.id
      const level=pokerBotLevels.find(item=>item.id===bot?.level)?.id
      if (!character || !level) return null
      bots.push({character,level})
    }
    if(setup.rule!==undefined && setup.rule!=='holdem' && setup.rule!=='omaha') return null
    const pokerSetup=normalizePokerSetup({seats,bots,rule:setup.rule},guests)
    const rule=pokerSetup.rule ?? 'holdem'
    const room:TableHost={id:'poker',instance,name,live:true,phase,hand,guests,ready,leaving,pokerSetup}
    if (leaving) return null
    const seatsTaken=guests+bots.length+1, minted=seatsTaken*startingChips
    const validStacks=(value:unknown):value is number[]=>Array.isArray(value) && value.length===seatsTaken &&
      value.every(chips=>integer(chips,0,minted)) && value.reduce((a,b)=>a+b,0)===minted
    if(phase==='waiting') {
      if(saved.deal!==null) return null
      if(hand===0) return saved.ledger==null ? room : null
      const ledger=asRecord(saved.ledger)
      return hand>0 && ledger && validStacks(ledger.stacks) && integer(ledger.button,0,seatsTaken-1) && (ledger.bigSeat===undefined || integer(ledger.bigSeat,0,seatsTaken-1)) ?
        {...room,pokerLedger:{stacks:ledger.stacks,button:ledger.button,...(ledger.bigSeat===undefined?{}:{bigSeat:ledger.bigSeat})}} : null
    }
    const deal=asRecord(saved.deal)
    if (!deal || hand<1 || !validStacks(deal.opening) || !integer(deal.button,0,seatsTaken-1) || !Array.isArray(deal.deck) ||
        deal.deck.length!==deal.opening.filter(chips=>chips>0).length*pokerHoleCount(rule)+8 ||
        deal.deck.some(card=>typeof card!=='string' || !recognizedCards.has(card)) ||
        new Set(deal.deck).size!==deal.deck.length || !Array.isArray(deal.moves) || deal.moves.length>1440) return null
    let poker=startHoldem(deal.opening,deal.button,deal.deck,blindsFor(hand),rule)
    for (const entry of deal.moves) {
      const move=asRecord(entry)
      const action=asRecord(move?.action)
      if (!move || !action || poker.result || poker.turn===null || move.seat!==poker.turn) return null
      const checked:HoldemAction|null=action.kind==='check'||action.kind==='fold'||action.kind==='call' ? {kind:action.kind}
        : action.kind==='raise' && integer(action.to,1,minted) ? {kind:'raise',to:action.to} : null
      if(!checked) return null
      const next=playHoldem(poker,poker.turn,checked)
      if(next===poker) return null
      poker=next
    }
    if(!!poker.result!==(phase==='result')) return null
    return {...room,poker,pokerLedger:poker.result?{stacks:poker.stacks,button:poker.button,bigSeat:poker.bigSeat}:
      hand>1?{stacks:poker.opening,button:poker.button}:undefined}
  } catch {
    return null
  }
}

export function loadHostedPokerRoom() {
  try {
    const current=window.sessionStorage.getItem(pokerRoomSaveKey)
    if(current) return decodePokerRoom(current)
    const legacy=window.sessionStorage.getItem(legacyKey)
    if(!legacy || legacy.length>6000) return null
    const saved=asRecord(JSON.parse(legacy))
    // The old check/fold demo had no bankroll; carry over its room, not that game.
    return saved?.version===1 ? decodePokerRoom(JSON.stringify({...saved,version:2,hand:0,phase:'waiting',deal:null,leaving:false})) : null
  }
  catch { return null }
}

export function saveHostedPokerRoom(room:TableHost|null) {
  try {
    const value=encodePokerRoom(room)
    if (value) window.sessionStorage.setItem(pokerRoomSaveKey,value)
    else window.sessionStorage.removeItem(pokerRoomSaveKey)
    window.sessionStorage.removeItem(legacyKey)
  } catch { /* The local demo still works when storage is disabled. */ }
}

// Each room carries its own independently replayable deal, rule and chip ledger.
export const pokerSessionsSaveKey='caze-hosted-poker-sessions-v1'

export function decodePokerSessions(raw:string):TableHost[] {
  try {
    if(raw.length>380000) return []
    const values:unknown=JSON.parse(raw)
    if(!Array.isArray(values)) return []
    const rooms:TableHost[]=[]
    for(const value of values.slice(0,10)) {
      const room=typeof value==='string' ? decodePokerRoom(value) : null
      if(room && !rooms.some(r=>r.instance===room.instance)) rooms.push(room)
    }
    return rooms
  } catch { return [] }
}

export function loadPokerSessions():TableHost[] {
  try {
    const raw=window.sessionStorage.getItem(pokerSessionsSaveKey)
    if(raw!==null) return decodePokerSessions(raw)
    const legacy=loadHostedPokerRoom()
    return legacy ? [legacy] : []
  } catch { return [] }
}

export function savePokerSessions(rooms:TableHost[]) {
  try {
    window.sessionStorage.setItem(pokerSessionsSaveKey,JSON.stringify(rooms.map(encodePokerRoom).filter(Boolean)))
    window.sessionStorage.removeItem(pokerRoomSaveKey)
    window.sessionStorage.removeItem(legacyKey)
  } catch { /* Continue without restoring rooms if storage is unavailable. */ }
}
