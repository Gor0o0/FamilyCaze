import {Bomb,Check,Gem,RotateCcw,ShieldCheck,UserRound,Users} from 'lucide-react'
import type {ReactNode} from 'react'
import {playableCharacters} from '../characters/roster'
import type {RoomView} from './client'
import './mines-table.css'

type State=Extract<NonNullable<RoomView['state']>,{score:number}>
const tiles=Array.from({length:25},(_,i)=>i)
const labels='ABCDE'
const safeCount=22
const crewLabel={ready:'Готов к новому полю',playing:'Открывает своё поле',lost:'Подрыв · 0 очк.',banked:'Очки сохранены',cleared:'Поле очищено'}


export function MinesTable({room,state,busy,play,voice}:{room:RoomView;state:State;busy:boolean;play:(body:object)=>void;voice?:ReactNode}){
  const {opened,hit,finished,banked,history,round,score,visibleMines,minesLobby}=state
  const owner=minesLobby?minesLobby.personal:room.role==='owner'
  const ownPlayer=minesLobby?.players.find(p=>p.mine)
  const host=ownPlayer??room.seats.find(p=>p?.id===room.owner)
  const waiting=!!minesLobby&&!minesLobby.personal
  const send=(body:object)=>play({...body,...(minesLobby?{fieldRevision:minesLobby.fieldRevision}:{})})
  const portrait=playableCharacters.find(c=>c.id===host?.character)?.portrait
  const line=room.messages.filter(m=>m.line&&m.sender===(ownPlayer?.id??room.owner)&&room.serverNow-m.at<4000).at(-1)
  const count=opened.length
  const field=finished?round:round+1
  const status=hit!==null?'Мина. Очки поля потеряны.':banked?'Очки сохранены.':finished?'Поле очищено!':count?'Выбери следующую клетку':'Первая клетка безопасна'
  const details=finished?(minesLobby?'Можно начать новое поле.':'Итог записан в журнал.'):!owner?'Открытые клетки и результат видны всем.':count?'Можно забрать очки или открыть ещё клетку.':'Нажми на любую клетку, чтобы начать.'
  return <div className="mines-room-table" data-shared={!!minesLobby} data-waiting={waiting}>
    <div className="mines-room-body">
      {waiting?<section className="mines-waiting" aria-label="Режим зрителя Mines"><Gem size={42} aria-hidden="true"/><h2>Поля игроков скрыты</h2><p>Здесь видны только их статусы и итоги. Чтобы открыть своё поле, займи свободное место.</p></section>:<section className="mines-playfield" aria-label="Поле Mines">
        <header><span>{minesLobby?'ЛИЧНОЕ ПОЛЕ ':'ПОЛЕ '}{field}</span><b><Gem size={13} aria-hidden="true"/> 5 × 5</b><span>3 МИНЫ</span></header>
        <div className="mines-live-grid" role="group" aria-label="Клетки поля">
          {tiles.map(i=>{
            const safe=opened.includes(i), struck=hit===i, mine=visibleMines?.includes(i)??false
            const cell=labels[Math.floor(i/5)]+(i%5+1)
            const label=safe?'открыта, безопасно':struck?'подрыв':mine?'мина':finished?'не открыта':'закрыта'
            return <button key={i} type="button" className="mines-live-tile" disabled={!owner||busy||safe||finished}
              data-state={safe?'safe':struck?'hit':mine?'mine':'closed'} data-fresh={safe&&opened.at(-1)===i&&!finished}
              aria-label={'Клетка '+cell+' · '+label} onClick={()=>send({tile:i})}>
              {safe?<Gem aria-hidden="true"/>:struck||mine?<Bomb aria-hidden="true"/>:<span aria-hidden="true">{cell}</span>}
            </button>
          })}
        </div>
        {minesLobby&&<div className="mines-local-summary" data-status={hit!==null?'hit':finished?'saved':'open'}>
          <p role="status">{status}</p>
          <div><span>Безопасные <b>{count}/{safeCount}</b></span><span>Мой счёт <b>{score}</b></span></div>
        </div>}
        <div className="mines-field-actions">
          {owner?(finished?<button type="button" className="spect-primary" disabled={busy} onClick={()=>send({reset:true})}><RotateCcw size={15} aria-hidden="true"/> Новое поле</button>
            :<button type="button" className="spect-primary" disabled={busy||count===0} onClick={()=>send({kind:'bank'})}><ShieldCheck size={16} aria-hidden="true"/> Сохранить очки <b>+{count}</b></button>):<small>Вы наблюдаете за игрой</small>}
        </div>
      </section>}
      {minesLobby?<section className="mines-crew" aria-label="Игроки Mines">
          <header><span className="mines-crew-icon"><Users size={17} aria-hidden="true"/></span>
            <div><h2>Участники</h2><p>Каждый играет на своём поле</p></div><b>{minesLobby.players.length}/{room.capacity}</b>
          </header>
          <ul data-caze-scroll="" tabIndex={0} aria-label="Статусы игроков">{minesLobby.players.map(player=>{
            const avatar=playableCharacters.find(c=>c.id===player.character)?.portrait
            const message=room.messages.filter(m=>m.line&&m.sender===player.id&&room.serverNow-m.at<4000).at(-1)?.text
            return <li key={player.id} data-status={player.status} data-mine={player.mine}>
              <span className="mines-crew-avatar">{avatar?<img alt="" src={avatar}/>:<UserRound size={15} aria-hidden="true"/>}</span>
              <span className="mines-crew-player">
                <b title={player.name}>{player.name}{player.mine?' · Ты':''}</b>
                {message&&<small className="mines-crew-line" title={message}>{message}</small>}
              </span>
              <small className="mines-crew-status"><i aria-hidden="true"/>{crewLabel[player.status]}{player.points? ' · +'+player.points+' очк.':''}</small>
            </li>
          })}</ul>
          {voice&&<div className="mines-crew-voice roulette-voice">{voice}</div>}
        </section>:<section className="mines-field-info" aria-label="Состояние поля">
        <div className="mines-host">{portrait?<img alt="" src={portrait}/>:<UserRound size={20} aria-hidden="true"/>}
          <div><b title={host?.name??room.host}>{host?.name??room.host}</b><small title={line?.text}>{line?.text??'Открывает клетки'}</small></div>
        </div>
        <div className="mines-field-status" data-status={hit!==null?'hit':finished?'saved':'open'}>
          <span>{finished?'ИТОГ ПОЛЯ':'ХОД ИГРОКА'}</span><h2 role="status">{status}</h2><p>{details}</p>
        </div>
        <div className="mines-field-count">
          <div><span>Безопасные клетки</span><b>{count} / {safeCount}</b></div>
          <meter min={0} max={safeCount} value={count} aria-label="Безопасные клетки"/>
          <div><span>{finished?'Очки за поле':'Очки, которые можно забрать'}</span><b>+{finished?history[0]?.points??0:count}</b></div>
        </div>
      </section>}
    </div>
    {!minesLobby&&<section className="mines-journal" aria-label="Журнал Mines">
      <header><h2>Журнал полей</h2><div><span>Счёт: <b>{score}</b></span>{voice&&<div className="roulette-voice">{voice}</div>}</div></header>
      {history.length?<ol tabIndex={0} data-caze-scroll="" aria-label="Недавние поля">{history.slice(0,6).map(row=>{
        const lost=row.result.startsWith('Mine hit')
        return <li key={row.round}><span>#{row.round}</span><b>{lost?<Bomb size={13} aria-hidden="true"/>:<Check size={13} aria-hidden="true"/>}{lost?'Подрыв':row.result.startsWith('Cleared')?'Поле очищено':'Очки сохранены'}</b><strong data-win={!lost}>+{row.points} очк.</strong></li>
      })}</ol>:<p>Здесь появятся итоги завершённых полей.</p>}
    </section>}
  </div>
}
