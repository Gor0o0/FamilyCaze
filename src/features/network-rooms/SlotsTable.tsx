import {useState,type CSSProperties,type ReactNode} from 'react'
import {Dices,Lock,RotateCcw,Ticket,Unlock,UserRound} from 'lucide-react'
import {playableCharacters} from '../characters/roster'
import {slotCombination} from '../spectator-alpha/practiceRules'
import type {RoomView} from './client'
import './slots-table.css'

type State=Extract<NonNullable<RoomView['state']>,{score:number}>
const names:Record<string,string>={'★':'звезда','7':'семёрка','♥':'червы','◆':'бубны','♣':'трефы','♠':'пики'}
const indices=[0,1,2]

export function SlotsTable({room,state,busy,play,voice}:{room:RoomView;state:State;busy:boolean;play:(body:object)=>void;voice?:ReactNode}){
  const [selection,setSelection]=useState<{round:number;reels:number[]}>()
  const {pending,round,symbols,history,score,slotsReelTurns,slotsLastHeld}=state
  const next=round+1
  const held=pending&&selection?.round===next?selection.reels:[]
  const owner=room.role==='owner'
  const host=room.seats.find(p=>p?.id===room.owner)
  const viewers=room.slotsViewers??[]
  const participants=[{id:room.owner,name:host?.name??room.host,character:host?.character,player:true},
    ...viewers.map(viewer=>({...viewer,player:false}))]
  const line=room.messages.filter(m=>m.line&&m.sender===room.owner&&room.serverNow-m.at<4000).at(-1)
  const points=symbols?slotCombination(symbols):0
  const last=history[0]
  const canHold=owner&&pending
  function toggle(i:number){
    setSelection(previous=>{
      const current=previous?.round===next?previous.reels:[]
      return {round:next,reels:current.includes(i)?current.filter(n=>n!==i):current.length<2?[...current,i]:current}
    })
  }
  return <div className="slots-room-table">
    <div className="slots-room-main">
      <div className="slots-machine-column">
      <section className="slots-machine" aria-label="Барабаны Slots">
        <header><span aria-hidden="true">✦</span><strong>LUCKY REELS</strong><span aria-hidden="true">✦</span></header>
        <div className="slots-machine-body" data-winning={!!last&&!pending&&points>0}>
          <div className="slots-machine-reels">
            {indices.map(i=>{
              const symbol=symbols?.[i], isHeld=canHold?held.includes(i):!pending&&!!slotsLastHeld?.includes(i)
              return <div className="slots-machine-reel" data-held={isHeld} key={i}>
                <span className="slots-reel-number">0{i+1}</span>
                <div className="slots-reel-window" role="img" aria-label={'Барабан '+(i+1)+': '+(names[symbol??'']??'пусто')}>
                  <span className="slots-reel-symbol" key={slotsReelTurns?.[i]??0} data-spun={Boolean(slotsReelTurns?.[i])} data-symbol={symbol} style={{'--reel-index':i} as CSSProperties}>{symbol??'·'}</span>
                </div>
                {canHold?<button type="button" className="slots-hold" aria-label={'Удержать барабан '+(i+1)} aria-pressed={isHeld} disabled={busy||held.length===2&&!isHeld} onClick={()=>toggle(i)}>
                  {isHeld?<Lock size={13} aria-hidden="true"/>:<Unlock size={13} aria-hidden="true"/>}{isHeld?'Удержан':'Удержать'}
                </button>:<span className="slots-hold slots-hold-label">{isHeld?'Удержан':symbol?names[symbol]:'Готов'}</span>}
              </div>
            })}
          </div>
          <p className="slots-machine-result" role="status">{pending?'Сейчас: '+points+' очк.':last?'Последний итог: +'+last.points+' очк.':'Автомат готов'}</p>
          <div className="slots-machine-controls">
            {owner&&(!pending?<button type="button" className="spect-primary slots-action" disabled={busy} onClick={()=>play({kind:'begin'})}><Dices size={16} aria-hidden="true"/> Крутить барабаны</button>
              :<><button type="button" className="spect-primary slots-action" disabled={busy} onClick={()=>play({kind:'bank'})}><Ticket size={16} aria-hidden="true"/> Забрать результат</button>
                <button type="button" className="spect-secondary slots-action" disabled={busy} onClick={()=>play({kind:'respin',hold:held})}><RotateCcw size={15} aria-hidden="true"/> Докрутить {3-held.length}</button></>)}
            {!owner&&<span className="slots-viewer-status">Режим зрителя</span>}
          </div>
        </div>
      </section>
    <section className="slots-journal" aria-label="История Slots">
      <header><h2>Журнал автомата</h2><div><span>Счёт: <b>{score}</b></span></div></header>
      {history.length?<ol tabIndex={0} data-caze-scroll="" aria-label="Последние вращения">{history.slice(0,6).map(row=>{
        const parts=row.result.split(' · ')
        return <li key={row.round}><span>#{row.round}</span><b>{parts.slice(0,3).join('  ')}</b><small>{parts[3]==='respun'?'Докрутка':'Без докрутки'}</small><strong data-win={(row.points??0)>0}>+{row.points} очк.</strong></li>
      })}</ol>:<p>Итоги появятся после того, как хозяин заберёт результат или докрутит барабаны.</p>}
    </section>
      </div>
      <div className="slots-rail">
      <ul className="slots-roster" aria-label="Участники Slots" data-caze-scroll="" tabIndex={0}>{participants.map(p=>{
          const avatar=playableCharacters.find(c=>c.id===p.character)?.portrait
          return <li key={p.id} data-player={p.player}>
            <span className="slots-roster-avatar">{avatar?<img src={avatar} alt=""/>:<UserRound size={17} aria-hidden="true"/>}</span>
            <span><b title={p.name}>{p.name}</b><small>{p.player?'Хозяин · играет':'Зритель'}</small>
              {p.player&&line&&<small className="slots-roster-line" title={line.text}>{line.text}</small>}</span>
          </li>
      })}</ul>
      <div className="slots-corner-art" aria-hidden="true"/>
      {voice&&<div className="slots-room-voice roulette-voice">{voice}</div>}
      </div>
    </div>
  </div>
}
