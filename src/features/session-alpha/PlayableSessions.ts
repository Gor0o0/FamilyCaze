import {createContext,useContext} from 'react'
import type {Game} from '../network-rooms/games'

export type PlayableSession={id:Game;name:string;target:string;note:string;urgent?:boolean}
export const PlayableSessionsContext=createContext<readonly PlayableSession[]>([])
export const usePlayableSessions=()=>useContext(PlayableSessionsContext)
