import {useEffect,useId,useRef,useState,type ReactNode} from 'react'
import {ChevronDown,Star,X} from 'lucide-react'

export function RouletteHud({completed,progress}:{completed:number;progress:ReactNode}){
  const [open,setOpen]=useState(false)
  const root=useRef<HTMLDivElement>(null)
  const trigger=useRef<HTMLButtonElement>(null)
  const id=useId()
  const close=(focus=false)=>{setOpen(false);if(focus)trigger.current?.focus()}
  useEffect(()=>{
    if(!open)return
    function outside(e:PointerEvent){if(e.target instanceof Node&&!root.current?.contains(e.target))close()}
    function escape(e:KeyboardEvent){if(e.key==='Escape'&&!e.defaultPrevented){e.preventDefault();close(true)}}
    document.addEventListener('pointerdown',outside)
    document.addEventListener('keydown',escape)
    return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape)}
  },[open])
  return <div ref={root} className="roulette-hud">
    <button ref={trigger} type="button" className="poker-table-trigger" aria-expanded={open} aria-controls={open?id:undefined} onClick={()=>setOpen(!open)}>
      <Star size={14} aria-hidden="true"/><span>Session progress</span><small>{completed}</small><ChevronDown size={12} aria-hidden="true"/>
    </button>
    {open&&<section id={id} className="poker-table-popover spect-panel roulette-hud-popover network-match-sheet" aria-label="Session progress">
      <h2><Star size={14} aria-hidden="true"/> Session progress <button type="button" aria-label="Close Session progress" className="poker-table-popover-close" onClick={()=>close(true)}><X size={14}/></button></h2>
      {progress}
    </section>}
  </div>
}
