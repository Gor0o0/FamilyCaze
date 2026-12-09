import { useEffect, useState, type ReactNode } from 'react'
import { Club, Flag, Spade, Trophy } from 'lucide-react'
import { comparePokerScores, displayPokerCard, handNames } from './pokerDemo'
import type { HoldemHand } from './holdem'
import './poker-results.css'

type Player = {name:string; portrait:string; banner:string}
type FinishedPoker = Pick<HoldemHand,'cards'> & {result:NonNullable<HoldemHand['result']>}

const face = (n:number) => ({11:'J',12:'Q',13:'K',14:'A'}[n] ?? String(n))
function handDetail([category,a,b,c,d,e]:number[], includeKickers=false) {
  switch (category) {
    case 8: case 4: return `до ${face(a)}`
    case 7: case 3: return `${face(a)}${includeKickers ? ` · кикер ${face(b)}` : ''}`
    case 6: return `${face(a)} и ${face(b)}`
    case 5: return [a,b,c,d,e].map(face).join(' ')
    case 2: return `${face(a)} и ${face(b)}${includeKickers ? ` · кикер ${face(c)}` : ''}`
    case 1: return `${face(a)}${includeKickers ? ` · кикеры ${[b,c,d].map(face).join(' ')}` : ''}`
    default: return includeKickers ? [a,b,c,d,e].map(face).join(' ') : face(a)
  }
}

function ResultCards({cards,label}:{cards:string[];label:string}) {
  return <div className="poker-result-cards" aria-label={label}>{cards.map(card=>{
    const value = displayPokerCard(card)
    return <span key={card} className="poker-result-card" data-red={/[♥♦]/.test(value)}>
      <b>{value.slice(0,-1)}</b><i>{value.slice(-1)}</i>
    </span>
  })}</div>
}

export function PokerHandSummary({result,players,cards}:{result:NonNullable<HoldemHand['result']>;players:Player[];cards:string[][]}) {
  const paid=result.won.flatMap((amount,i)=>amount>0?[`${players[i]?.name??'Игрок'} +${amount} ф.`]:[])
  const returned=result.returned.flatMap((amount,i)=>amount>0?[`${players[i]?.name??'Игрок'} ${amount} ф.`]:[])
  const seats=Object.keys(result.scores).map(Number)
  return <section className="poker-hand-inline" aria-label="Итог раздачи">
    <p><b>Банк:</b> {paid.join(' · ')}{result.reason==='last-player'?' · без вскрытия':''}</p>
    {!!returned.length&&<p>Возврат: {returned.join(' · ')}</p>}
    {!!seats.length&&<details><summary>Вскрытие и банки</summary><ul aria-label="Вскрытые руки">
      {seats.map(i=><li key={i}><b>{players[i]?.name??'Игрок'}</b> · {handNames[result.scores[i][0]]} · {cards[i]?.map(displayPokerCard).join(' ')}</li>)}
    </ul>{result.pots.length>1&&<ul aria-label="Распределение основного и боковых банков">{result.pots.map((pot,i)=>
      <li key={i}>{i===0?'Основной банк':'Боковой банк '+i}: {pot.amount} ф. · {pot.winners.map(seat=>players[seat]?.name??'Игрок').join(', ')}</li>)}</ul>}</details>}
  </section>
}

export function PokerResult({poker,cards,players,animate,underlay,champion,privateHands=false}:{
  poker:FinishedPoker;cards:string[];players:Player[];animate:boolean;underlay:ReactNode;champion:{seat:number;hands:number;chips:number};privateHands?:boolean
}) {
  const [beat,setBeat] = useState<'prelude'|'reveal'|'settled'>(()=>
    animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'prelude' : 'settled')
  const prelude = beat==='prelude'
  const intro = beat==='reveal'
  useEffect(()=>{
    if (beat==='settled') return
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    function applyPreference(){if (media.matches) setBeat('settled')}
    applyPreference()
    media.addEventListener('change',applyPreference)
    // Keep the result reachable if the browser cancels animation events.
    const fallback = window.setTimeout(
      ()=>setBeat(current=>current===beat ? (prelude ? 'reveal' : 'settled') : current),
      prelude ? 1460 : 1150,
    )
    return ()=>{media.removeEventListener('change',applyPreference);window.clearTimeout(fallback)}
  },[beat,prelude])
  const {result} = poker
  const winnerIds = result.winners
  const tied = winnerIds.length>1
  const sidePots=result.pots.length>1
  const showdown = result.reason==='showdown'
  const first = winnerIds[0]
  const openSeats = Object.keys(result.scores).map(Number)
    .sort((a,b)=>comparePokerScores(result.scores[b],result.scores[a])||a-b)
  return <>
    {beat!=='settled' && <div className="poker-victory-underlay poker-classic" data-prelude={prelude} aria-hidden="true">{underlay}</div>}
    {prelude && <div className="poker-victory-prelude" aria-hidden="true"
      onAnimationEnd={event=>{if(event.target===event.currentTarget && event.animationName==='poker-prelude-clock') setBeat('reveal')}}>
      <span className="poker-prelude-ring"/>
      <span className="poker-prelude-focus"/>
      <span className="poker-prelude-wave"/>
      <Spade className="poker-prelude-suit" strokeWidth={1.4}/>
    </div>}
    <div className="poker-victory-scene" data-intro={intro} hidden={prelude}
      onAnimationEnd={event=>{if(event.target===event.currentTarget && event.animationName==='poker-result-open') setBeat('settled')}}>
    <div className="poker-victory-art" aria-hidden="true">
      <img src={players[champion.seat]?.banner} alt=""/>
    </div>
    <div className="poker-victory-rail poker-victory-rail-top" aria-hidden="true"/>
    <div className="poker-victory-rail poker-victory-rail-bottom" aria-hidden="true"/>
    <section className="poker-hand-result" tabIndex={0} aria-labelledby="poker-result-title">
      <header className="poker-result-verdict">
        <h3 id="poker-result-title"><Trophy/> Победа в партии!</h3>
        <p className="poker-result-names">{players[champion.seat]?.name} · {champion.chips} ф. · раздач: {champion.hands}</p>
      </header>
      <div className="poker-result-statistics">
        <div className="poker-result-top">
          <div className="poker-result-combination">
            <small>{sidePots ? 'Основной банк' : tied ? 'Равные комбинации' : 'Победная комбинация'}</small>
            <strong>{showdown && privateHands ? 'Вскрытие' : showdown ? handNames[result.scores[first][0]] : 'Без вскрытия'}</strong>
            <span>{showdown && privateHands ? result.total+' ф.' : showdown ? handDetail(result.scores[first],true) : 'Остался один игрок'}</span>
          </div>
      <section className="poker-result-board" aria-labelledby="poker-result-board-title">
        <h4 id="poker-result-board-title"><Spade size={15}/> Общие карты</h4>
        {cards.length>0 ? <ResultCards cards={cards} label="Общие карты"/> : <small>Не успели открыться</small>}
      </section>
    </div>
    {privateHands && showdown ? <section className="poker-result-showdown"><h4>Распределение банка</h4>{result.won.map((amount,i)=>amount>0 && <p key={i}>{players[i].name} +{amount}</p>)}</section> : showdown ? <section className="poker-result-showdown" aria-labelledby="poker-result-showdown-title">
      <h4 id="poker-result-showdown-title"><Club size={15}/> Вскрытие</h4>
      <ul aria-label="Вскрытые руки">
        {openSeats.map(i=>{
          const p=players[i]
          const won=result.won[i]>0
          return <li key={i} data-winner={won}>
            <img src={p.portrait} alt=""/>
            <div><b>{p.name}{result.won[i]>0?' · +'+result.won[i]+' ф.':''}</b><small>{handNames[result.scores[i][0]]} · {handDetail(result.scores[i])}{won && <Trophy size={11} aria-label="Победитель"/>}</small></div>
            <ResultCards cards={poker.cards[i]} label={`Карты: ${p.name}`}/>
          </li>
        })}
      </ul>
      {sidePots && <ul className="poker-result-pot-list" aria-label="Распределение основного и боковых банков">{result.pots.map((pot,i)=>
        <li key={i}><b>{i===0?'Основной банк':'Боковой банк '+i}</b><span>{pot.amount} ф. · {pot.winners.map(seat=>players[seat].name).join(', ')}</span></li>)}</ul>}
    </section> : <p className="poker-result-early"><Flag size={14}/> Остальные сбросили карты. Закрытые карты не вскрываются.</p>}
        {result.returned.some(Boolean)&&<p className="poker-result-early">Неуравненная ставка возвращена: {result.returned.flatMap((chips,i)=>chips?[players[i].name+' · '+chips+' ф.']:[]).join(', ')}.</p>}
      </div>
    </section>
    </div>
  </>
}
