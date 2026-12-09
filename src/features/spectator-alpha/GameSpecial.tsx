import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type {SpecialCue,SpecialGame} from './gameSpecialEvents'
import './game-special.css'

export const specialDuration=1970
export type SpecialArt={image:string;variant:string;name?:string;game?:Exclude<SpecialGame,'poker'>}
type VisibleSpecial=SpecialCue & {art:SpecialArt}
const themes = {
  blackjack:{name:'Rubi Bluff',mark:'♠'},mahjong:{name:'Mahjong',mark:'發'},
  dice:{name:'Dice',mark:'⚅'},slots:{name:'Slots',mark:'★★★'},mines:{name:'Mines',mark:'✦'},
  'wheel-of-fortune':{name:'Wheel of Fortune',mark:'✶'},
  roulette:{name:'Roulette',mark:'0'},crash:{name:'Crash',mark:'↗'},
} satisfies Record<Exclude<SpecialGame,'poker'>,{name:string;mark:string}>
export function gameSpecialArt(game:Exclude<SpecialGame,'poker'>):SpecialArt {
  return {image:`/assets/game-hosts/${game}.webp`,variant:game,game,name:themes[game].name}
}

// A state transition, not a component mount, is what starts a banner.
// Scope includes the room/round so a switch or reset never replays history.
export function useGameSpecial(scope:string, cue:SpecialCue|null, art:SpecialArt, enabled=true, delay=0) {
  const {image,variant,name,game}=art
  const {key:cueKey,title,detail}=cue??{}
  const previous=useRef({scope,key:cueKey})
  const [shown,setShown]=useState<{scope:string;event:VisibleSpecial}|null>(null)
  useEffect(()=>{
    const img=new Image()
    img.src=image
    void img.decode().catch(()=>{})
  },[image])
  useEffect(()=>{
    if(previous.current.scope!==scope) {
      previous.current={scope,key:undefined}
    }
    if(cueKey===undefined || title===undefined || detail===undefined || previous.current.key===cueKey) return
    previous.current.key=cueKey
    if(!enabled || document.hidden) return
    const show=()=>{
      if(!document.hidden) setShown({scope,event:{key:cueKey,title,detail,art:{image,variant,name,game}}})
    }
    if(!delay) return show()
    const handle=window.setTimeout(show,delay)
    return ()=>window.clearTimeout(handle)
  },[scope,cueKey,title,detail,image,variant,name,game,enabled,delay])
  useEffect(()=>{
    if(!shown) return
    const handle=window.setTimeout(()=>setShown(null),specialDuration)
    return ()=>window.clearTimeout(handle)
  },[shown])
  return enabled && shown?.scope===scope ? shown.event : null
}

export function GameSpecial({event}:{event:VisibleSpecial}) {
  const {art,title,detail}=event
  return <div key={event.key} className="poker-cut-in" data-character={art.variant} data-game-special={art.game} role="status" aria-atomic="true"
    style={{'--special-time':`${specialDuration}ms`} as CSSProperties}>
    <div className="poker-cut-slice">
      <span className="poker-cut-edge poker-cut-edge-top" aria-hidden="true"/>
      <span className="poker-cut-edge poker-cut-edge-bottom" aria-hidden="true"/>
      <div className="poker-cut-body">
        <div className="poker-cut-frame" aria-hidden="true"><img alt="" src={art.image}/></div>
        {art.game && <span className="poker-cut-mark" aria-hidden="true">{art.game==='slots' ? detail.replace(/\s/g,'') : themes[art.game].mark}</span>}
        <div className="poker-cut-copy">
          <small>{art.name && `${art.name} · `}{detail}</small>
          <strong>{title}</strong>
        </div>
      </div>
    </div>
  </div>
}
