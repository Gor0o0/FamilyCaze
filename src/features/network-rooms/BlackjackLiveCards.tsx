import {useLayoutEffect,useRef,useState,type CSSProperties} from 'react'
import type {Card} from '../spectator-alpha/blackjack'
import './blackjack-live-cards.css'

type Face = Card | null

export function BlackjackLiveCards({cards,label,hand,hidden=false,dealer=false}:{
  cards:Card[];label:string;hand:string|number;hidden?:boolean;dealer?:boolean
}){
  // The server masks the hole card. Never display a face while hidden.
  const faces:Face[]=dealer&&hidden&&cards.length?[cards[0],null]:cards
  const previous=useRef({hand,faces,revealed:false})
  const [leaving,setLeaving]=useState<{hand:typeof hand;faces:Face[]}|null>(null)
  useLayoutEffect(()=>{
    const past=previous.current
    if(past.hand!==hand&&past.faces.length)setLeaving(past)
    previous.current={hand,faces,revealed:past.hand===hand&&(past.revealed||(past.faces[1]===null&&!!faces[1]))}
  })
  useLayoutEffect(()=>{
    if(!leaving)return
    const timeout=window.setTimeout(()=>setLeaving(null),380)
    return ()=>window.clearTimeout(timeout)
  },[leaving])

  const render=(values:Face[],isLeaving:boolean,key:typeof hand)=>
    <div key={key} className={`bj-card-fan${isLeaving?' bj-fan-leaving':''}`} aria-hidden={isLeaving||undefined}
      style={{'--bj-n':Math.max(values.length,1)} as CSSProperties}>
      {values.map((card,index)=><div className="bj-fan-slot" key={index}
        style={{'--bj-card-delay':Math.min(index,5)*48+'ms'} as CSSProperties}>
        <span key={card??'hidden'} className={'bj-fan-card'+(card?(dealer&&index===1&&previous.current.hand===hand&&(previous.current.revealed||previous.current.faces[index]===null)?' bj-card-reveal':''):' bj-live-back')} title={card??undefined}
          data-suit={card?.slice(-1)} data-red={!!card&&/[♥♦]/.test(card)} aria-hidden={card===null||undefined}>
          {card?<><b>{card.slice(0,-1)}</b><i>{card.slice(-1)}</i></>:'♦'}
        </span>
      </div>)}
    </div>

  return <div className={`bj-card-lane${dealer?' bj-dealer-cards bj-live-cards':''}`} aria-label={label}>
    {render(faces,false,hand)}
    {leaving&&leaving.hand!==hand&&render(leaving.faces,true,leaving.hand)}
  </div>
}
