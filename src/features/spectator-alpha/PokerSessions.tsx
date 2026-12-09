import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { holdemBotAction, playHoldem } from './holdem'
import { finishHoldem, type TableHost } from './HostedTable'
import {defaultPokerBot,defaultPokerSetup, normalizePokerSetup, type PokerRoomSetup } from './pokerRoom'
import { loadPokerSessions, savePokerSessions } from './pokerRoomSave'

export const sessionLimit=10
export const pokerSessionPath=(id:number)=>`/rooms/host/poker/${id}`
type Update=(id:number,change:(room:TableHost)=>TableHost)=>void
const PokerSessionsContext=createContext<{rooms:TableHost[];update:Update;create:(name:string,setup:PokerRoomSetup,demoCount:number)=>number|null}|null>(null)

function PokerClock({room,update}:{room:TableHost;update:Update}) {
  const {instance,phase,poker,pokerSetup}=room
  useEffect(()=>{
    if(phase!=='round' || !poker || poker.turn===null || poker.turn===0) return
    const seat=poker.turn, level=pokerSetup?.bots[seat-1]?.level ?? 'regular'
    const timer=window.setTimeout(()=>{
      const action=holdemBotAction(poker,seat,level)
      update(instance,current=>current.poker===poker && current.phase==='round'
        ? finishHoldem(current,playHoldem(poker,seat,action)) : current)
    },poker.folded.includes(0) ? 300 : 520)
    return ()=>window.clearTimeout(timer)
  },[instance,phase,poker,pokerSetup,update])
  return null
}

export function PokerSessionsProvider({children}:{children:ReactNode}) {
  const [rooms,setRooms]=useState(()=>loadPokerSessions().map(room=>{
    if(!room.guests)return room
    const setup=room.pokerSetup??defaultPokerSetup
    const bots=[...setup.bots,...Array.from({length:room.guests},(_,i)=>defaultPokerBot(setup.bots.length+i))]
    return {...room,guests:0,ready:0,pokerSetup:normalizePokerSetup({...setup,bots})}
  }))
  const serial=useRef(Math.max(Date.now(),...rooms.map(room=>room.instance)))
  const update=useCallback<Update>((id,change)=>setRooms(previous=>{
    const current=previous.find(room=>room.instance===id)
    if(!current) return previous
    const next=change(current)
    return next===current ? previous : next.live ? previous.map(room=>room===current?next:room) : previous.filter(room=>room!==current)
  }),[])
  useEffect(()=>savePokerSessions(rooms),[rooms])
  function create(rawName:string,setup:PokerRoomSetup,demoCount:number) {
    const name=rawName.trim().slice(0,32)
    if(name.length<2 || rooms.length+demoCount>=sessionLimit) return null
    const instance=++serial.current
    const room:TableHost={id:'poker',instance,name,phase:'waiting',live:true,hand:0,guests:0,ready:0,leaving:false,pokerSetup:normalizePokerSetup(setup)}
    setRooms(previous=>previous.length+demoCount<sessionLimit?[...previous,room]:previous)
    return instance
  }
  return <PokerSessionsContext.Provider value={{rooms,update,create}}>
    {rooms.map(room=><PokerClock key={room.instance} room={room} update={update}/>)}
    {children}
  </PokerSessionsContext.Provider>
}
export function usePokerSessions(){
  const model=useContext(PokerSessionsContext)
  if(!model) throw new Error('PokerSessionsProvider is required')
  return model
}
