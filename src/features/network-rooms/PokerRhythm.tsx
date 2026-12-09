import {Coins} from 'lucide-react'
import {useId,type CSSProperties,type FormEvent} from 'react'
import {displayPokerCard} from '../spectator-alpha/pokerDemo'
import type {RoomView} from './client'
import './poker-rhythm.css'

type Hand=NonNullable<RoomView['hand']>
const streets=['Префлоп','Флоп','Тёрн','Ривер']
const labels={check:'Чек',fold:'Пас',call:'Колл',bet:'Ставка',raise:'Рейз'} as const

export function PokerRhythm({hand,seats,serial}:{hand:Hand;seats:RoomView['seats'];serial:number}){
  const latest=hand.journal.at(-1)
  const pot=hand.result?.total??hand.pot
  const line=!latest?'':latest.kind==='blinds'?('Блайнды '+latest.small+' / '+latest.big):
    latest.kind==='street'?(['','Открыты три общие карты','Открыта четвёртая общая карта','Открыта последняя общая карта'][latest.street]):
      (seats[latest.seat]?.name??'Игрок')+' · '+labels[latest.kind]+(latest.amount?' '+latest.amount+' ф.':'')+(latest.allIn?' · олл-ин':'')
  return <>
    <ol className="poker-rhythm-track" aria-label="Этапы раздачи">
      {streets.map((label,i)=><li key={label} aria-current={hand.street===i?'step':undefined} data-past={hand.street>i}>{label}</li>)}
    </ol>
    <div className="spect-cards poker-rhythm-cards" aria-label="Общие карты">
      {Array.from({length:5},(_,i)=>hand.board[i]
        ?<span key={serial+':'+hand.board[i]} data-red={/[♥♦]/.test(hand.board[i])} style={{'--deal-delay':(i<3?i*80:0)+'ms'} as CSSProperties}>{displayPokerCard(hand.board[i])}</span>
        :<i key={'slot-'+i} className="poker-card-slot" aria-hidden="true"/>)}
    </div>
    <span className="poker-felt-pot"><Coins size={14}/> Банк <b className="poker-pot-signal" key={serial+':'+pot}>{pot}</b></span>
    <span className="poker-recent-action" key={serial+':'+(latest?.id??'')} aria-live="polite">{line}</span>
  </>
}

export function PokerDecision({hand,seat,stack,potLimit,amount,setAmount,move}:{hand:Hand;seat:number;stack:number;potLimit:boolean;amount:string;setAmount:(value:string)=>void;move:(kind:'check'|'call'|'fold'|'raise',to?:number)=>void}){
  const foldHelp=useId()
  const legal=hand.legal
  if(!legal)return null
  const raised=Number(amount)
  const limits=legal.raise
  const valid=!!limits&&Number.isSafeInteger(raised)&&raised>=limits.min&&raised<=limits.max
  const paid=hand.bets[seat]??0
  const opening=hand.bets.every(value=>value===0)
  function submit(e:FormEvent){
    e.preventDefault()
    if(valid)move('raise',raised)
  }
  return <div className="poker-decision" data-raises={!!limits}>
    <p className="poker-decision-hint" data-owed={legal.owed}>
      {legal.check?'Никто не требует доплаты. Чек передаст ход бесплатно.':legal.call<legal.owed?'Для колла нужен остаток твоих фишек: '+legal.call+'.':'Доплати '+legal.call+' ф., чтобы остаться в раздаче, или сбрось карты.'}
    </p>
    <div className="poker-decision-buttons">
      <button className="spect-primary" onClick={()=>move(legal.check?'check':'call')}>{legal.check?'Check':'Call '+legal.call}</button>
      <button className="spect-secondary" aria-describedby={foldHelp} onClick={()=>move('fold')}>Fold</button>
    </div>
    <p id={foldHelp} className="poker-decision-hint poker-fold-note">Fold: ты выходишь из этой раздачи. Если в раздаче вас двое, соперник сразу заберёт банк.</p>
    {limits && <form className="poker-size-panel" onSubmit={submit}>
      <div className="poker-size-entry">
        <label>{opening?'Размер ставки':'Повысить до'}<input type="number" value={amount} min={limits.min} max={limits.max} step={1} required onChange={e=>setAmount(e.target.value)}/></label>
        <span>{valid?'Добавишь '+(raised-paid)+' ф.':'Допустимо '+limits.min+'–'+limits.max+' ф.'}</span>
      </div>
      {valid&&raised-paid===stack ? <small>Олл-ин: в раздачу уйдут все твои фишки.</small> : potLimit&&<small>Pot Limit: на этом ходу максимум {limits.max} ф.</small>}
      {limits.min!==limits.max&&<input type="range" aria-label="Размер ставки в фишках" min={limits.min} max={limits.max} step={1} value={valid?raised:limits.min} onChange={e=>setAmount(e.target.value)}/>}
      <button className="spect-primary" disabled={!valid}>{opening?'Bet':'Raise'}{valid?' '+raised:''}</button>
    </form>}
  </div>
}
