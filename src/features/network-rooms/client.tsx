import {createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode} from 'react'
import type {PokerBotLevel,PokerRule} from '../spectator-alpha/pokerRoom'
import type {recentPokerEvents} from '../spectator-alpha/pokerJournalEvents'
import type {HoldemHand,legalHoldem} from '../spectator-alpha/holdem'

import type {Game,GameState} from './games'

export type RoomRow={id:string; name:string; game:Game; rule:PokerRule|null; visibility:'public'|'private'; capacity:number; slotsAttendance?:{count:number;max:number}; players:number; phase:'lobby'|'round'|'result'; joined:boolean; host:string; yourTurn:boolean}
type Seat={id:string;name:string;character:string;ready:boolean;leaving:boolean;chips:number;botLevel?:PokerBotLevel}
export type RoomView=RoomRow & {
  state:GameState|null;pokerTempo?:'runout'|'settling'|'autoplay'|'paused'|null;owner:string;inviteKey?:string;serial:number;revision:number;turnDeadline:number|null;serverNow:number;role:'visitor'|'owner'|'player'|'spectator';seat:number;seats:(Seat|null)[];
  session:{completed:number;unit:'chips'|'pts';scores:{name:string;score:number;rounds?:number}[]};watchers:number;slotsViewers?:{id:string;name:string;character?:string}[];messages:{id:string;sender:string;name:string;text:string;at:number;character?:string;line?:boolean;mine?:boolean}[];reactions:{id:string;name:string;symbol:string}[];queued:number;offered:number|null;canSit:boolean;canStart:boolean;
  hand:{players:({name:string;character:string}|null)[];journal:ReturnType<typeof recentPokerEvents>;result:HoldemHand['result'];matchWinner:number|null;matchWinnerChips?:number;street:number;board:string[];shownCards:string[][];ownCards:string[];pot:number;turn:number|null;folded:number[];bets:number[];button:number;bigBlind:number;smallSeat:number;bigSeat:number;winners:string[];legal:ReturnType<typeof legalHoldem>}|null
}
export type SeatOffer={id:string;name:string;until:number}
type Directory={serverNow:number;account?:string|null;clockOffset:number;offers:SeatOffer[];invites:Pick<RoomRow,'id'|'name'|'game'|'rule'>[];rooms:RoomRow[];history:Pick<RoomRow,'id'|'name'|'game'|'rule'>[]}
const base='/api/game-rooms'
class ApiError extends Error {
  status:number
  constructor(message:string,status:number){super(message);this.status=status}
}
async function request<T>(suffix:string, body?:object):Promise<T>{
  const response=await fetch(base+suffix,{signal:AbortSignal.timeout(10_000),...(body ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)} : {})})
  if(response.status===401 && response.headers.get('X-Caze-Auth')==='required'){
    location.assign('/login?next='+encodeURIComponent(location.pathname+location.search))
    throw new ApiError('Sign in to Caze.exe',401)
  }
  const value=await response.json().catch(()=>null)
  if(!response.ok || value===null) throw new ApiError(value?.error??'Room server unavailable',response.ok?502:response.status)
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
export const isRoomConflict=(error:unknown)=>error instanceof ApiError && error.status===409
export const isRoomUnavailable=(error:unknown)=>error instanceof ApiError && (error.status===404||error.status===403)
export const isConnectionError=(error:unknown)=>!(error instanceof ApiError)||error.status>=500||error.status===408||error.status===429||error.status===401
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
    let active=true
    let timer:number
    const poll=async()=>{await refresh();if(active)timer=window.setTimeout(poll,1250)}
    void poll()
    return ()=>{active=false;clearTimeout(timer);ticket.current++}
  },[refresh])
  return <Context.Provider value={{directory,error,refresh}}>{children}</Context.Provider>
}
export function useNetworkRooms(){return useContext(Context)!}
