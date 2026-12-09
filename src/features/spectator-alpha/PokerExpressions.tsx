import { useEffect, useId, useRef, useState } from 'react'
import { MessageCircle } from 'lucide-react'
import { useEquippedCharacter } from '../characters/EquippedCharacter'
import type { SpecialArt } from './GameSpecial'
import type { HoldemResult } from './holdem'
import { handNames } from './pokerDemo'
import './poker-expressions.css'

const voice = {
  'goro-rey': {lines:['Продолжим.', 'Я не спешу.', 'Красивый ход.'], reveal:'Вот это карта!'},
  velvet: {lines:['Ну же, удиви меня!', 'Какая интрига.', 'Красиво сыграно!'], reveal:'А теперь самое интересное!'},
  milo: {lines:['Хм… дай подумать.', 'Вот это поворот.', 'Хорошо сыграно.'], reveal:'Ох. Вот и последняя.'},
} as const

const defaultVoice={lines:['Продолжаем.', 'Хорошо сыграно.', 'Интересный ход.'],reveal:'Последняя карта.'} as const
const voiceFor=(id:string)=>Object.hasOwn(voice,id)?voice[id as keyof typeof voice]:defaultVoice
type Flash = {id:number; text:string; seat:number}
type Character = ReturnType<typeof useEquippedCharacter>['character']
export function pokerSpecialArt(character:Character):SpecialArt {
  return {image:character.id==='goro-rey' ? '/assets/poker-special/goro-rey.webp' : character.portrait,
    variant:character.id,name:character.name}
}
export const riverCue=(character:Character)=>({key:'river',title:'РИВЕР!',detail:voiceFor(character.id).reveal})
export function handPayoutCue(result:HoldemResult) {
  const first=result.winners[0], paid=result.won.filter(chips=>chips>0).length
  return {key:'hand-payout',title:paid>1?'БАНК РАСПРЕДЕЛЁН':'БАНК ЗАБРАН',
    detail:`${result.total} ф. · ${paid>1?`игроков: ${paid}`:result.reason==='last-player'?'без вскрытия':handNames[result.scores[first][0]].toLowerCase()}`}
}


export function usePokerExpressions(character:Character) {
  const [speech,setSpeech] = useState<Flash|null>(null)
  const lines = voiceFor(character.id).lines
  function say(text:string, seat=0) {
    setSpeech(previous=>({id:(previous?.id??0)+1,text,seat}))
  }
  useEffect(()=>{
    if (!speech) return
    const timer = window.setTimeout(()=>setSpeech(null),3200)
    return ()=>window.clearTimeout(timer)
  },[speech])
  return {say,speech,lines,reset:()=>setSpeech(null)}
}

const pokerReactions=[['♥','Сердце'],['👏','Аплодисменты'],['✨','Искры'],['👍','Лайк']] as const

export function PokerLines({character,lines,onSay,onReact,disabled=false}:{
  character:Character;lines:readonly string[];onSay:(text:string)=>void;onReact?:(symbol:string)=>void;disabled?:boolean
}) {
  const [open,setOpen]=useState(false)
  const id=useId()
  const anchor=useRef<HTMLDivElement>(null)
  const trigger=useRef<HTMLButtonElement>(null)

  useEffect(()=>{
    if(!open) return
    anchor.current?.querySelector<HTMLButtonElement>('.poker-voice-popover button:not(:disabled)')?.focus({preventScroll:true})
    function dismiss(event:PointerEvent) {
      if(event.target instanceof Node && !anchor.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown',dismiss,true)
    return ()=>document.removeEventListener('pointerdown',dismiss,true)
  },[open])

  function close() {
    trigger.current?.focus({preventScroll:true})
    setOpen(false)
  }

  return <div className="poker-voice" ref={anchor}
    onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget)) setOpen(false)}}
    onKeyDown={event=>{
      if(open && event.key==='Escape'){
        event.preventDefault()
        event.stopPropagation()
        close()
      }
    }}>
    <button className="poker-voice-trigger" type="button" ref={trigger}
      aria-expanded={open} aria-controls={open ? id : undefined} onClick={()=>setOpen(!open)}>
      <MessageCircle size={15} aria-hidden="true"/><span>Реплики</span>
    </button>
    {open && <div className="poker-voice-popover" id={id} role="group" aria-label={onReact?'Реплики и реакции':`Реплики · ${character.name}`}>
      {onReact&&<div className="poker-voice-reactions" role="group" aria-label="Реакции">
        {pokerReactions.map(([symbol,label])=><button type="button" key={symbol} title={label} aria-label={label} disabled={disabled}
          onClick={()=>{onReact(symbol);close()}}>{symbol}</button>)}
      </div>}
      {lines.length>0&&<><div className="poker-voice-heading"><img src={character.portrait} alt=""/><strong>{character.name}</strong></div>
        <ul>{lines.map(line=><li key={line}>
          <button className="poker-voice-line" type="button" disabled={disabled}
            onClick={()=>{onSay(line);close()}}>{line}</button>
        </li>)}</ul></>}
    </div>}
  </div>
}
