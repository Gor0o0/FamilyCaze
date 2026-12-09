import {createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode} from 'react'
import type {PokerBotLevel,PokerRule} from '../spectator-alpha/pokerRoom'
import type {recentPokerEvents} from '../spectator-alpha/pokerJournalEvents'
import type {HoldemHand,legalHoldem} from '../spectator-alpha/holdem'

import type {Game,GameState} from './games'

export type RoomRow={id:string; name:string; game:Game; rule:PokerRule|null; visibility:'public'|'private'; capacity:number; players:number; phase:'lobby'|'round'|'result'; joined:boolean; host:string; yourTurn:boolean}
type Seat={id:string;name:string;character:string;ready:boolean;leaving:boolean;chips:number;botLevel?:PokerBotLevel}
export type RoomView=RoomRow & {
  state:GameState|null;owner:string;inviteKey?:string;serial:number;revision:number;turnDeadline:number|null;serverNow:number;role:'visitor'|'owner'|'player'|'spectator';seat:number;seats:(Seat|null)[];
  session:{completed:number;unit:'chips'|'pts';scores:{name:string;score:number;rounds?:number}[]};watchers:number;messages:{id:string;sender:string;name:string;text:string;at:number}[];reactions:{id:string;name:string;symbol:string}[];queued:number;offered:number|null;canSit:boolean;canStart:boolean;
  hand:{players:({name:string;character:string}|null)[];journal:ReturnType<typeof recentPokerEvents>;result:HoldemHand['result'];street:number;board:string[];ownCards:string[];pot:number;turn:number|null;folded:number[];bets:number[];button:number;bigBlind:number;winners:string[];legal:ReturnType<typeof legalHoldem>}|null
}
export type SeatOffer={id:string;name:string;until:number}
type Directory={serverNow:number;clockOffset:number;offers:SeatOffer[];invites:Pick<RoomRow,'id'|'name'|'game'|'rule'>[];rooms:RoomRow[];history:Pick<RoomRow,'id'|'name'|'game'|'rule'>[]}
const base='/api/game-rooms'
class ApiError extends Error {
  status:number
  constructor(message:string,status:number){super(message);this.status=status}
}
async function request<T>(suffix:string, body?:object):Promise<T>{
  const response=await fetch(base+suffix,body ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)} : {})
  const value=await response.json()
  if(!response.ok) throw new ApiError(value.error??'Room server unavailable',response.status)
  return value
}
let identity:Promise<unknown>|undefined
function connect(){
  const initialize=()=>request('/identity',{})
  identity??=(navigator.locks?navigator.locks.request('caze-room-identity',initialize):initialize()).catch(error=>{identity=undefined;throw error})
  return identity
}
export async function roomApi<T>(suffix:string,body?:object):Promise<T>{
  await connect()
  try{return await request<T>(suffix,body)}
  catch(error){
    if(!(error instanceof ApiError) || error.status!==401) throw error
    identity=undefined
    await connect()
    return request<T>(suffix,body)
  }
}
export const roomPath=(id:string)=>'/rooms/live/'+id
export const errorText=(e:unknown)=>e instanceof Error?e.message:'Room server unavailable'
const Context=createContext<{directory:Directory|null;error:string;refresh:()=>Promise<void>}|null>(null)
export function NetworkProvider({children}:{children:ReactNode}){
  const [directory,setDirectory]=useState<Directory|null>(null)
  const [error,setError]=useState('')
  const ticket=useRef(0)
  const refresh=useCallback(async()=>{
    const current=++ticket.current
    try {
      const result=await roomApi<Omit<Directory,'clockOffset'>>('')
      if(ticket.current===current){setDirectory({...result,clockOffset:result.serverNow-Date.now()});setError('')}
    } catch(e){if(ticket.current===current)setError(errorText(e))}
  },[])
  useEffect(()=>{
    void refresh()
    const timer=window.setInterval(refresh,1250)
    return ()=>{clearInterval(timer);ticket.current++}
  },[refresh])
  return <Context.Provider value={{directory,error,refresh}}>{children}</Context.Provider>
}
export function useNetworkRooms(){return useContext(Context)!}
