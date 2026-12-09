import {createContext,useContext} from 'react'
import type {DemoId} from './DemoSessions'

export type PlayableSession={id:DemoId;name:string;target:string;note:string}
export const PlayableSessionsContext=createContext<readonly PlayableSession[]>([])
export const usePlayableSessions=()=>useContext(PlayableSessionsContext)
