import {BookOpen,Layers,Coins} from 'lucide-react'
import type {HoldemHand} from './holdem'
import {recentPokerEvents} from './pokerJournalEvents'
import './poker-journal.css'

const reveal=['','Открыт флоп','Открыт тёрн','Открыт ривер']
const labels={check:'Чек',fold:'Сброс карт',call:'Колл',bet:'Ставка',raise:'Рейз до'}

export function PokerJournal({hand,round,players}:{hand:HoldemHand;round:number;players:{name:string;portrait:string}[]}) {
  return <PokerJournalEntries events={recentPokerEvents(hand)} round={round} players={players} seat={0}/>
}

export function PokerJournalEntries({events,round,players,seat}:{events:ReturnType<typeof recentPokerEvents>;round:number;players:{name:string;portrait:string}[];seat:number}) {
  return <section className="poker-journal" aria-labelledby="poker-journal-title">
    <h2 id="poker-journal-title"><BookOpen size={15} aria-hidden="true"/> Журнал стола <small>Раздача {round}</small></h2>
    <ol aria-label="Последние события раздачи">
      {events.map(entry=><li key={entry.id} data-kind={entry.kind}>
        {entry.kind==='blinds' ? <>
          <span className="poker-journal-icon"><Coins size={13} aria-hidden="true"/></span>
          <strong>Выставлены блайнды</strong><small>{entry.small} / {entry.big} ф.</small>
        </> : entry.kind==='street' ? <>
          <span className="poker-journal-icon"><Layers size={13} aria-hidden="true"/></span>
          <strong>{reveal[entry.street]}</strong>
        </> : <>
          <img src={players[entry.seat].portrait} alt=""/>
          <div className="poker-journal-move"><strong>{entry.seat===seat?'Ты':players[entry.seat].name}</strong><span>{labels[entry.kind]}{entry.allIn?' · олл-ин':''}</span></div>
          {entry.amount!==undefined && <small>{entry.amount} ф.</small>}
        </>}
      </li>)}
    </ol>
  </section>
}
