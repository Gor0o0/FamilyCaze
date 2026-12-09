import { useEffect, useId, useRef, useState } from 'react'
import { MessageCircle } from 'lucide-react'
import { useEquippedCharacter } from '../characters/EquippedCharacter'
import type { SpecialArt } from './GameSpecial'
import './poker-expressions.css'

const voice = {
  'goro-rey': {lines:['Продолжим.', 'Я не спешу.', 'Красивый ход.'], reveal:'Вот это карта!'},
  velvet: {lines:['Ну же, удиви меня!', 'Какая интрига.', 'Красиво сыграно!'], reveal:'А теперь самое интересное!'},
  milo: {lines:['Хм… дай подумать.', 'Вот это поворот.', 'Хорошо сыграно.'], reveal:'Ох. Вот и последняя.'},
} as const

type Flash = {id:number; text:string; seat:number}
type Character = ReturnType<typeof useEquippedCharacter>['character']
export function pokerSpecialArt(character:Character):SpecialArt {
  return {image:character.id==='goro-rey' ? '/assets/poker-special/goro-rey.webp' : character.portrait,
    variant:character.id,name:character.name}
}
export const riverCue=(character:Character)=>({key:'river',title:'РИВЕР!',detail:voice[character.id].reveal})

export function usePokerExpressions(character:Character) {
  const [speech,setSpeech] = useState<Flash|null>(null)
  const lines = voice[character.id].lines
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

export function PokerLines({character,lines,onSay}:{character:Character;lines:readonly string[];onSay:(text:string)=>void}) {
  const [open,setOpen]=useState(false)
  const id=useId()
  const anchor=useRef<HTMLDivElement>(null)
  const trigger=useRef<HTMLButtonElement>(null)
  const firstLine=useRef<HTMLButtonElement>(null)

  useEffect(()=>{
    if(!open) return
    firstLine.current?.focus({preventScroll:true})
    function dismiss(event:PointerEvent) {
      if(event.target instanceof Node && !anchor.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown',dismiss,true)
    return ()=>document.removeEventListener('pointerdown',dismiss,true)
  },[open])

  function close() {
    setOpen(false)
    trigger.current?.focus({preventScroll:true})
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
    {open && <div className="poker-voice-popover" id={id} role="group" aria-label={`Реплики · ${character.name}`}>
      <div className="poker-voice-heading"><img src={character.portrait} alt=""/><strong>{character.name}</strong></div>
      <ul>{lines.map((line,index)=><li key={line}>
        <button ref={index===0 ? firstLine : undefined} className="poker-voice-line" type="button"
          onClick={()=>{onSay(line);close()}}>{line}</button>
      </li>)}</ul>
    </div>}
  </div>
}
