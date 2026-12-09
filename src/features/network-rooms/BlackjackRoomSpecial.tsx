import {playableCharacters} from '../characters/EquippedCharacter'
import {pokerBotCharacters} from '../spectator-alpha/pokerRoom'
import {isNatural} from '../spectator-alpha/blackjack'
import {BlackjackWinLayer,useBlackjackSettlement} from '../spectator-alpha/BlackjackWinSpecial'
import type {RoomView} from './client'

// A sibling of the approved table. Mirror its seat order without changing its
// markup, styles or lifecycle, including when a guest sees the room.
export function BlackjackRoomSpecial({room}:{room:RoomView}){
  const round=room.state?.kind==='blackjack'?room.state:undefined
  const won=useBlackjackSettlement(round?.round,room.role!=='visitor'&&!!round?.done)
  if(!won||!round)return null
  const seats=room.seats.flatMap((seat,i)=>{
    const dealt=round.players?.[i]
    if(dealt?.id)return [{id:dealt.id,character:dealt.character,cards:dealt.cards,win:dealt.outcome==='player'}]
    return seat?[{id:seat.id,character:seat.character,cards:[],win:false}]:[]
  })
  const myIndex=seats.findIndex(seat=>seat.id===room.seats[room.seat]?.id)
  const offset=myIndex<0?0:(myIndex-Math.floor((seats.length-1)/2)+seats.length)%seats.length
  const arc=[...seats.slice(offset),...seats.slice(0,offset)]
  return <BlackjackWinLayer lanes={arc.map(p=>{
    if(!p.win)return null
    const portrait=(playableCharacters.find(c=>c.id===p.character)??pokerBotCharacters.find(c=>c.id===p.character))?.portrait
    return {id:p.id,portrait,character:p.character,blackjack:isNatural(p.cards)}
  })}/>
}
