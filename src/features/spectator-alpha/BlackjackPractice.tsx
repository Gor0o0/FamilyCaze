import {ArrowRight,BookOpen,Club,LogOut,Plus,ShieldCheck,Spade,UserRound} from 'lucide-react'
import {cardTotal,emptyBlackjackScore,isNatural,type BlackjackHand,type BlackjackRoundSummary,type BlackjackScore,type Card} from './blackjack'
import './blackjack-practice.css'

const outcomeText={player:'Ты выиграл',dealer:'Дилер выиграл',draw:'Ничья'}
function reasonText(hand:Pick<BlackjackHand,'reason'|'outcome'>) {
  if(hand.reason==='naturals') return hand.outcome==='draw'?'Блэкджек у обоих':hand.outcome==='player'?'Блэкджек у тебя':'Блэкджек у дилера'
  if(hand.reason==='player-bust') return 'У тебя перебор'
  if(hand.reason==='dealer-bust') return 'У дилера перебор'
  return hand.outcome==='draw'?'Одинаковое число очков':'Выигрывает рука ближе к 21'
}

function Hand({name,cards=[],hidden=false,portrait,role,active=false}:{name:string;cards?:Card[];hidden?:boolean;portrait:string;role:'dealer'|'player';active?:boolean}) {
  const visible=hidden?cards.slice(0,1):cards
  const total=cardTotal(visible)
  return <section className={`bj-hand bj-main-seat bj-${role}`} aria-label={name} data-many={visible.length>7} data-active={active}>
    <h3><img src={portrait} alt=""/><span><b>{name}</b><small>{role==='dealer'?'Автодилер':active?'Твой ход':'Твоё место'}</small></span>
      {visible.length>0 && <em>{!hidden && isNatural(visible)?'Блэкджек':total>21?`${total} · перебор`:`${total}${hidden?' + ?':''}`}</em>}
    </h3>
    <div className="bj-cards">
      {visible.map(card=><span key={card} data-red={/[♥♦]/.test(card)}><b>{card.slice(0,-1)}</b>{card.slice(-1)}</span>)}
      {hidden && <span className="bj-card-back" role="img" aria-label="Закрытая карта">◆</span>}
      {!visible.length && <><i/><i/></>}
    </div>
  </section>
}

type Seat={name:string;avatar:string;cards:Card[]}
const seatingExample:Seat[]=[
  {name:'VelvetRose',avatar:'velvetrose',cards:['9♥','7♣']},
  {name:'LotusFox',avatar:'lotusfox',cards:['K♦','3♠']},
  {name:'BearDude',avatar:'beardude',cards:['J♣','6♥']},
  {name:'CherryFox',avatar:'cherryfox',cards:['Q♣','5♠']},
]

function GuestSeat({slot,seat}:{slot:number;seat?:Seat}) {
  return <section className={`bj-guest bj-guest-${slot}`} data-seated={Boolean(seat)} aria-label={seat?.name??`Место ${slot+1} свободно`}>
    <div className="bj-guest-label">
      {seat?<img src={`/assets/desktop-art/${seat.avatar}.jpg`} alt=""/>:<UserRound aria-hidden="true" size={18}/>}
      <span><b>{seat?.name??`Место ${slot+1}`}</b><small>{seat?'Макет':'Свободно'}</small></span>
    </div>
    <div className="bj-cards">{seat?seat.cards.map(card=><span key={card} data-red={/[♥♦]/.test(card)}><b>{card.slice(0,-1)}</b>{card.slice(-1)}</span>):<><i/><i/></>}</div>
  </section>
}

export function BlackjackFelt({hand,portrait,name,preview=false}:{hand?:BlackjackHand;portrait:string;name:string;preview?:boolean}) {
  return <div className="bj-felt bj-seat-plan" data-preview={preview}>
    <Hand role="dealer" name="Rubi Bluff" cards={hand?.dealer} hidden={!!hand && !hand.outcome} portrait="/assets/game-hosts/blackjack.webp"/>
    <div className="bj-felt-mark" aria-hidden="true"><Club size={17}/> BLACKJACK <Spade size={17}/></div>
    <Hand role="player" active={!!hand && !hand.outcome} name={`Ты · ${name}`} cards={hand?.player} portrait={portrait}/>
    {[1,2,3,4].map(slot=><GuestSeat key={slot} slot={slot} seat={preview?seatingExample[slot-1]:undefined}/>)}
  </div>
}

export function BlackjackPanel({hand,score=emptyBlackjackScore,history=[],onDeal,onAction,onClose}:{hand?:BlackjackHand;score?:BlackjackScore;history?:readonly BlackjackRoundSummary[];onDeal:()=>void;onAction:(action:'hit'|'stand')=>void;onClose:()=>void}) {
  return <>
    <section className="bj-controls" aria-labelledby="bj-control-title">
      <h2 id="bj-control-title"><Spade size={15}/> {hand?.outcome?'Итог раздачи':hand?'Твой ход':'Тренировочный стол'}</h2>
      <div className="bj-control-body">
        {hand?.outcome ? <div className="bj-outcome" role="status" data-outcome={hand.outcome}><strong>{outcomeText[hand.outcome]}</strong><small>{reasonText(hand)}</small></div> :
          hand ? <p>У тебя <b>{cardTotal(hand.player)}</b>. Возьми карту или оставь руку как есть.</p> :
          <p>Классический блэкджек против дилера. Без ставок.</p>}
        {hand && !hand.outcome ? <div className="bj-actions">
          <button type="button" className="spect-primary" onClick={()=>onAction('hit')}><Plus size={14}/> Взять карту</button>
          <button type="button" className="spect-secondary" onClick={()=>onAction('stand')}><ShieldCheck size={14}/> Остановиться</button>
        </div> : <div className="bj-actions">
          <button type="button" className="spect-primary" onClick={onDeal}><ArrowRight size={14}/> {hand?'Следующая раздача':'Раздать карты'}</button>
          <button type="button" className="spect-secondary" onClick={onClose}><LogOut size={14}/> Закрыть стол</button>
        </div>}
      </div>
    </section>
    <section className="spect-panel bj-score bj-journal" aria-labelledby="bj-journal-title">
      <h2 id="bj-journal-title"><BookOpen size={15} aria-hidden="true"/> Журнал стола</h2>
      <dl aria-label="Счёт стола">
        <div><dt>Победы</dt><dd>{score.player}</dd></div>
        <div><dt>Ничьи</dt><dd>{score.draw}</dd></div>
        <div><dt>Поражения</dt><dd>{score.dealer}</dd></div>
      </dl>
      <div className="bj-journal-body">
        <h3>Последние раздачи</h3>
        {history.length ? <ol aria-label="Последние раздачи">{history.map(entry=><li key={entry.round} data-outcome={entry.outcome}>
          <div><small>Раздача {entry.round}</small><strong>{outcomeText[entry.outcome]}</strong></div>
          <div><small>Ты / дилер</small><b className="bj-journal-points">{entry.player} / {entry.dealer}</b></div>
          <small className="bj-journal-reason">{entry.reason==='points'?(entry.outcome==='draw'?'Одинаковые очки':'По очкам'):reasonText(entry)}</small>
        </li>)}</ol> : <p className="bj-journal-empty">Здесь появятся итоги сыгранных раздач.</p>}
      </div>
      <p className="bj-journal-foot">Дилер берёт до 17 и останавливается на любой 17.</p>
    </section>
  </>
}
