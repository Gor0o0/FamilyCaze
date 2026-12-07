import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'

type RoomRole = 'Host' | 'Player' | 'Spectator'
type RoomVisit = {id:string; key:string; name:string; game:string; role:RoomRole}
type HistoryEntry = RoomVisit & {visitedAt:number}
const RoomHistoryContext = createContext<{
  entries:HistoryEntry[]
  record:(visit:RoomVisit)=>void
}|null>(null)

export function RoomHistoryProvider({children}: {children:ReactNode}) {
  const [entries,set] = useState<HistoryEntry[]>([])
  const record = useCallback((visit:RoomVisit)=>{
    const entry = {...visit,visitedAt:Date.now()}
    set(previous=>[entry,...previous.filter(item=>item.key!==entry.key)].slice(0,20))
  },[])
  return <RoomHistoryContext.Provider value={{entries,record}}>{children}</RoomHistoryContext.Provider>
}
export function useRoomHistory() {
  const api = useContext(RoomHistoryContext)
  if (!api) throw new Error('RoomHistoryProvider is required')
  return api
}
export function useRoomHistoryVisit(visit:RoomVisit|null) {
  const {record} = useRoomHistory()
  const key=visit?.key, id=visit?.id, name=visit?.name, game=visit?.game, role=visit?.role
  useEffect(()=>{
    if (key && id && name && game && role) record({key,id,name,game,role})
  },[record,key,id,name,game,role])
}
