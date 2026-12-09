import {useEffect,useRef,useState,type CSSProperties} from 'react'
import type {RoomView} from './client'

type Reaction=RoomView['reactions'][number]
type Flight=Reaction & {lane:number}

export function ReactionFlights({reactions,announce=false}:{reactions:Reaction[];announce?:boolean}){
  const previous=useRef(new Set(reactions.map(item=>item.id)))
  const serial=useRef(0)
  const timers=useRef(new Set<number>())
  const [flights,setFlights]=useState<Flight[]>([])
  useEffect(()=>{
    const fresh=reactions.filter(item=>!previous.current.has(item.id))
    previous.current=new Set(reactions.map(item=>item.id))
    if(!fresh.length)return
    const next=fresh.slice(-8).map(item=>({...item,lane:serial.current++%4}))
    setFlights(current=>[...current,...next].slice(-8))
    const finished=new Set(next.map(item=>item.id))
    const timer=window.setTimeout(()=>{
      timers.current.delete(timer)
      setFlights(current=>current.filter(item=>!finished.has(item.id)))
    },1120)
    timers.current.add(timer)
  },[reactions])
  useEffect(()=>()=>{timers.current.forEach(timer=>window.clearTimeout(timer));timers.current.clear()},[])
  const last=flights.at(-1)
  return <><div className="spect-floats network-reaction-flights" aria-hidden="true">
    {flights.map(item=><span key={item.id} style={{'--lane':item.lane} as CSSProperties}>{item.symbol}</span>)}
  </div>{announce&&<div className="poker-reaction-announcer" aria-live="polite" aria-atomic="true">{last&&<span key={last.id}>{last.name} {last.symbol}</span>}</div>}</>
}
