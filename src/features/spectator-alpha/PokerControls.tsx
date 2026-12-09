import {useEffect,useState} from 'react'
import {Check,Coins,Spade,Wallet,X} from 'lucide-react'
import {legalHoldem,livePot,type HoldemAction,type HoldemHand} from './holdem'
import {pokerStreets} from './pokerDemo'
import './poker-controls.css'

type Seat={name:string;portrait:string}

export function PokerControls({hand,players,onAction,compact=false}:{hand:HoldemHand;players:Seat[];onAction:(action:HoldemAction)=>void;compact?:boolean}) {
  const legal=legalHoldem(hand,0)
  const [to,setTo]=useState('')
  const min=legal?.raise?.min
  const max=legal?.raise?.max
  useEffect(()=>setTo(min===undefined?'':String(min)),[hand.street,hand.moves.length,min])
  const parsed=Number(to)
  const current=hand.turn===null ? null : players[hand.turn]
  const title=legal ? 'Твой ход' : hand.folded.includes(0) ? 'Карты сброшены' : current ? 'Ход соперника' : 'Вскрытие'
  const subtitle=legal ? (legal.check ? 'Можно сыграть чек' : `До колла ${legal.call} ф.`) : hand.folded.includes(0)
    ? 'Остальные доигрывают' : current?.name
  const hint=legal ? (legal.check?'Можно сыграть чек':legal.call===hand.stacks[0]?`Колл олл-ин · ${legal.call} ф.`:`До колла ${legal.call} ф.`) :
    hand.folded.includes(0)?'Карты сброшены':current?'Ожидание хода':'Вскрытие'
  const maxIsAllIn=max===hand.bets[0]+hand.stacks[0]
  return <section className="poker-control-panel" data-your-turn={!!legal} data-compact={compact} aria-labelledby="poker-control-title">
    <h2 id="poker-control-title"><Spade size={15}/> {compact?'Действия':'Ход раздачи'} <small>Блайнды {hand.bigBlind/2}/{hand.bigBlind}</small></h2>
    <div className="poker-control-body">
      <ol className="poker-street-track" aria-label="Этапы раздачи">
        {pokerStreets.map((street,index)=><li key={street} aria-current={index===hand.street ? 'step' : undefined}
          data-passed={index<hand.street}><span aria-hidden="true"/>{street}</li>)}
      </ol>
      {compact ? <p className="poker-action-hint" role="status"><span aria-hidden="true"/>{hint}</p> : <>
      <div className="poker-turn-ticket" role="status">
        {current && !hand.folded.includes(0) ? <img src={current.portrait} alt=""/> : <Spade size={20} aria-hidden="true"/>}
        <div><strong>{title}</strong>{subtitle && <small>{subtitle}</small>}</div>
      </div>

      <dl className="holdem-funds poker-counters" aria-label="Фишки за столом">
        <div><Coins size={16} aria-hidden="true"/><dt>Банк</dt><dd>{livePot(hand)}</dd></div>
        <div><Wallet size={16} aria-hidden="true"/><dt>Твои фишки</dt><dd>{hand.stacks[0]}</dd></div>
      </dl></>}
    <div className="spect-bj-actions poker-actions">
      <button type="button" className="spect-primary poker-call" disabled={!legal} onClick={()=>onAction({kind:legal?.check?'check':'call'})}>
        <Check size={14} aria-hidden="true"/>{legal?.check || !legal ? 'Чек' : legal.call===hand.stacks[0] ? `Олл-ин · ${legal.call}` : `Колл · ${legal.call}`}
      </button>
      <button type="button" className="spect-secondary" disabled={!legal} onClick={()=>onAction({kind:'fold'})}><X size={14} aria-hidden="true"/>Сбросить карты</button>
    </div>
    {min!==undefined && max!==undefined && <form className="holdem-wager poker-wager-tray" onSubmit={event=>{
      event.preventDefault()
      if(Number.isInteger(parsed) && parsed>=min && parsed<=max) onAction({kind:'raise',to:parsed})
    }}>
      <label>{hand.currentBet===0?'Ставка':'Рейз до'}<input type="number" aria-label="Сумма ставки или рейза" min={min} max={max} step={1} value={to} onChange={event=>setTo(event.target.value)} required/></label>
      <div>
        <button type="submit" className="spect-primary" disabled={!Number.isInteger(parsed)||parsed<min||parsed>max}>
          {hand.currentBet===0?'Поставить':'Повысить'}
        </button>
        <button type="button" className="spect-secondary" onClick={()=>onAction({kind:'raise',to:max})}>{maxIsAllIn ? 'Олл-ин' : 'Размер банка'}</button>
      </div>
      <small>Мин. {min} <span>Макс. {max}</span></small>
    </form>}
    </div>
  </section>
}
