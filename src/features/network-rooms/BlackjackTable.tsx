import {useEffect,useState} from 'react'
import {Club, Coins, Hand, Plus, Spade, UserRound} from 'lucide-react'
import type {CSSProperties,ReactNode} from 'react'
import {playableCharacters} from '../characters/EquippedCharacter'
import {cardTotal,isNatural,type BlackjackOutcome,type Card} from '../spectator-alpha/blackjack'
import {pokerBotCharacters} from '../spectator-alpha/pokerRoom'
import type {RoomView} from './client'
import {BlackjackLiveCards} from './BlackjackLiveCards'
import './blackjack-table.css'

const outcomeLabel:Record<BlackjackOutcome,string>={player:'Выиграл раздачу',dealer:'Проиграл раздачу',draw:'Ничья'}
const portrait=(id?:string)=>(playableCharacters.find(c=>c.id===id)??pokerBotCharacters.find(c=>c.id===id))?.portrait
function Total({cards,hidden=false,label,compact=false}:{cards:Card[];hidden?:boolean;label:string;compact?:boolean}){
  if(!cards.length)return null
  const total=cardTotal(cards)
  return <strong className="bj-live-total" data-bust={total>21} aria-label={label}>{total}{compact?'':hidden?' + ?':total>21?' · перебор':isNatural(cards)?' · блэкджек':''}</strong>
}

export function BlackjackTable({room,busy,play,controls,voice,clock,controlError}:{room:RoomView;busy:boolean;play:(body:object)=>void;controls?:ReactNode;voice?:ReactNode;clock?:ReactNode;controlError?:string|null}){
  const round=room.state?.kind==='blackjack'?room.state:null
  const mine=room.seats[room.seat]
  const yourTurn=!!round && !round.done && round.turn===room.seat && round.ownCards.length>0
  const dealerHidden=round?.dealerHidden??(!!round&&!round.done&&round.dealer.length===1)
  const hand=round?.round??0
  const latestLine=room.messages.at(-1)
  const [speech,setSpeech]=useState<RoomView['messages'][number]|null>(null)
  useEffect(()=>{
    if(!latestLine?.line){setSpeech(null);return}
    const left=3200-(Date.now()-latestLine.at)
    if(left<=0){setSpeech(null);return}
    setSpeech(latestLine)
    const timeout=window.setTimeout(()=>setSpeech(null),Math.min(3200,left))
    return ()=>window.clearTimeout(timeout)
  },[latestLine?.id])

  const seats=room.seats.flatMap((seat,i)=>{
    const dealt=round?.players?.[i]
    if(dealt?.id)return [{...dealt,active:round?.turn===i,ready:false}]
    if(seat)return [{...seat,bot:!!seat.botLevel,cards:[] as Card[],pending:false,active:false,outcome:undefined}]
    return []
  })
  const myIndex=seats.findIndex(seat=>seat.id===mine?.id)
  const offset=myIndex<0?0:(myIndex-Math.floor((seats.length-1)/2)+seats.length)%seats.length
  const arc=[...seats.slice(offset),...seats.slice(0,offset)]
  const guestName=seats.find(p=>p.active)?.name
  const status=yourTurn?'Твой ход':round?.done?'Итоги раздачи':round?.stage==='dealing'?'Раздаём карты':round?.stage==='dealer'?'Ход дилера':guestName?(round?.botThinking?'Думает: ':'Ходит: ')+guestName:round?'Раздача идёт':'Ожидание раздачи'
  return <div className="bj-live-felt">
    <div className="bj-live-playing">
      <section className="bj-live-hand bj-live-dealer" aria-label="Дилер">
        <header><img src="/assets/game-hosts/blackjack.webp" alt=""/><div><b>Дилер</b><small>Rubi Bluff</small></div><Total cards={round?.dealer??[]} hidden={dealerHidden} label="Очки дилера"/></header>
        <BlackjackLiveCards cards={round?.dealer??[]} hand={hand} dealer hidden={dealerHidden} label={dealerHidden?'Dealer cards: one hidden':'Dealer cards'}/>
      </section>
      <div className="bj-live-brand" aria-hidden="true"><Club size={14}/> CAZE BLACKJACK <Spade size={14}/></div>
      {arc.length>0 && <div className="bj-seat-arc" data-seats={arc.length} aria-label="Игроки за столом" style={{'--bj-seats':arc.length} as CSSProperties}>
        {arc.length>1&&<svg className="bj-seat-arc-line" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path d="M 0 0 Q 500 165 1000 0" fill="none" vectorEffect="non-scaling-stroke"/></svg>}
        {arc.map((p,index)=>{
          const avatar=portrait(p.character)
          const own=p.id===mine?.id
          const botNumber=p.bot?p.name.match(/ · Bot (\d+)$/)?.[1]:undefined
          const shortName=botNumber?p.name.replace(/ · Bot \d+$/,''):p.name
          const edge=arc.length===1?0:Math.abs(2*index/(arc.length-1)-1)
          const depth=arc.length===2?0:1-edge*edge
          const cards=own?(round?.ownCards??[]):p.cards
          const bust=cardTotal(cards)>21
          return <section key={p.id} className="bj-arc-seat" data-turn={p.active} data-own={own} aria-label={own?'Твоя рука':p.name} style={{'--bj-depth':depth} as CSSProperties}>
            {speech?.sender===p.id&&<div className="bj-seat-line" aria-hidden="true">{speech.text}</div>}
            <BlackjackLiveCards cards={cards} hand={hand} label={own?'Your blackjack hand':'Карты: '+p.name}/>
            <div className="bj-arc-identity">
              <span className="bj-arc-avatar">{avatar?<img src={avatar} alt=""/>:<UserRound size={15}/>}</span>
              <Total cards={cards} compact label={own?'Твои очки':'Очки: '+p.name}/>
            </div>
            <b className="bj-arc-name" title={p.name}>{own?'Твоя рука':shortName}</b>
            <small className="bj-arc-status"><span>{p.active?(own?'Твой ход':round?.botThinking?'Думает…':'Ходит'):bust?'Перебор':p.outcome?outcomeLabel[p.outcome]:cards.length?(p.pending?'Ждёт хода':'Ход завершён'):p.ready?'Готов':'За столом'}</span>{botNumber&&<span>Бот {botNumber}</span>}</small>
          </section>
        })}
      </div>}
    </div>
    <div className="bj-live-dock" aria-label="Управление блэкджеком" data-turn={yourTurn}>
      <div className="bj-live-status" role={controlError?'alert':'status'} title={controlError||status}>{controlError||status}</div>
      <div className="bj-live-command">
        {yourTurn ? <div className="bj-live-moves">
          <button type="button" className="spect-primary" disabled={busy} onClick={()=>play({kind:'hit'})}><Plus size={14}/>Hit</button>
          <button type="button" className="spect-secondary" disabled={busy} onClick={()=>play({kind:'stand'})}><Hand size={14}/>Stand</button>
          {round.canDouble&&<button type="button" className="spect-secondary" disabled={busy} onClick={()=>play({kind:'double'})}><Coins size={14}/>Double</button>}
        </div> : controls}
      </div>
      <div className="bj-live-clock">{clock}</div>
      {voice&&<div className="bj-live-voice">{voice}</div>}
    </div>
  </div>
}
