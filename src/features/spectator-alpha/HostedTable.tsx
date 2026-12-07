import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Check, Gem, LogOut, Play, Plus, Spade, Star, Users } from 'lucide-react'
import { RoomNav } from './RoomNav'
import { MahjongDiscards } from './MahjongDiscards'
import { cardTotal, playBlackjack, startBlackjack, type BlackjackDemo } from './blackjackDemo'

const guests = [
  {name:'VelvetRose', avatar:'velvetrose'}, {name:'BearDude', avatar:'beardude'},
  {name:'LotusFox', avatar:'lotusfox'}, {name:'CherryFox', avatar:'cherryfox'},
  {name:'VexRogue', avatar:'vexrogue'},
]
const roster = [{name:'Ты',avatar:'profileAvatar'},...guests]
const publicCards = ['A♠','7♥','K♣','2♦','9♠']
export const hostedTableConfig = {
  poker: {label:'Poker', capacity:roster.length, minGuests:1, Icon:Spade, boardLabel:'ОБЩИЕ КАРТЫ'},
  blackjack: {label:'Blackjack', capacity:6, minGuests:0, Icon:Spade, boardLabel:'КАРТЫ BLACKJACK'},
  mahjong: {label:'Mahjong', capacity:4, minGuests:3, Icon:Gem, boardLabel:'СБРОШЕННЫЕ КОСТИ'},
}
export type TableHost = { id:keyof typeof hostedTableConfig; instance:number; name:string; live:boolean; phase:'waiting'|'round'|'result'; hand:number; guests:number; ready:number; leaving:boolean; blackjack?: BlackjackDemo }

const canStart = (r: TableHost) => r.live && r.phase==='waiting' && r.guests>=hostedTableConfig[r.id].minGuests && r.ready===r.guests

export function isHostedTable(id:string): id is TableHost['id'] {
  return Object.prototype.hasOwnProperty.call(hostedTableConfig,id)
}

function CommunityCards({count}: {count:number}) {
  return <div className="spect-cards" aria-label="Общие карты">{publicCards.slice(0,count).map(card=><span key={card} data-red={/[♥♦]/.test(card)}>{card}</span>)}</div>
}

const blackjackResult = {player:'Ты выиграл демораздачу', dealer:'Дилер выиграл демораздачу', draw:'Ничья'}

function BlackjackBoard({game}: {game:BlackjackDemo}) {
  return <div className="spect-bj-board">
    <div><span className="spect-stage-label">Дилер{game.outcome ? ' · '+cardTotal(game.dealer) : ''}</span>
      <div className="spect-cards">{(game.outcome ? game.dealer : game.dealer.slice(0,1)).map(card=><span key={card} data-red={/[♥♦]/.test(card)}>{card}</span>)}
        {!game.outcome && <span className="spect-bj-cover" role="img" aria-label="Закрытая карта">◆</span>}
      </div>
    </div>
    <div><span className="spect-stage-label">Ты · {cardTotal(game.player)}</span>
      <CommunityCardsForHand cards={game.player}/>
    </div>
  </div>
}

function CommunityCardsForHand({cards}: {cards:string[]}) {
  return <div className="spect-cards">{cards.map(card=><span key={card} data-red={/[♥♦]/.test(card)}>{card}</span>)}</div>
}

const finishTable = (r:TableHost): TableHost =>
  ({...r,phase:'result',guests:r.guests-Number(r.leaving),ready:0,leaving:false})

export function HostedTable({room, update}: {
  room: TableHost
  update: (next: (room:TableHost)=>TableHost)=>void
}) {
  const phase = room.live ? room.phase : 'closed'
  const stageHeading = useRef<HTMLHeadingElement>(null)
  const priorPhase = useRef(phase)
  useEffect(() => {
    if (priorPhase.current!==phase) stageHeading.current?.focus({preventScroll:true})
    priorPhase.current = phase
  }, [phase])

  const inRound = phase==='round'
  const game = hostedTableConfig[room.id]
  const occupied = room.guests+1
  const last = guests[room.guests-1]?.name
  const title = phase==='closed' ? 'Стол закрыт' : phase==='result' ? `Итог раунда ${room.hand}` : inRound ? `Раунд ${room.hand}` : `Лобби ${game.label}`
  const lobbyStatus = room.guests<game.minGuests
    ? room.id==='mahjong' ? 'Для демораунда нужно заполнить все четыре места.' : 'Ждём хотя бы одного игрока.'
    : canStart(room) ? 'Все за столом готовы. Можно начинать.' : 'Гости за столом. Дождись их готовности.'

  function addGuest(){update(r => r.live && r.phase==='waiting' && r.guests+1<hostedTableConfig[r.id].capacity ? {...r,guests:r.guests+1} : r)}
  function ready(){update(r => r.live && r.phase==='waiting' ? {...r,ready:r.guests} : r)}
  function start(){update(r => canStart(r) ? {...r,phase:'round',hand:r.hand+1,
    blackjack:r.id==='blackjack' ? startBlackjack(r.hand+1) : undefined} : r)}
  function finish(){update(r => r.live && r.phase==='round' && r.id!=='blackjack' ? finishTable(r) : r)}
  function blackjackAction(action:'hit'|'stand'){update(r => {
    if (!r.live || r.phase!=='round' || r.id!=='blackjack' || !r.blackjack) return r
    const blackjack = playBlackjack(r.blackjack,action)
    const next = {...r,blackjack}
    return blackjack.outcome ? finishTable(next) : next
  })}
  function returnToLobby(){update(r => r.live && r.phase==='result' ? {...r,phase:'waiting'} : r)}
  function leave(){update(r => {
    if (!r.live || !r.guests || r.leaving) return r
    if (r.phase==='round') return {...r,leaving:true}
    return r.phase==='waiting' ? {...r,guests:r.guests-1,ready:Math.min(r.ready,r.guests-1)} : r
  })}
  function close(){update(r => r.live && r.phase==='waiting' ? {...r,live:false,leaving:false} : r)}

  return <section className="spect-page" aria-labelledby="spect-title">
    <header className="spect-titlebar"><div><game.Icon size={22}/><div><h1 id="spect-title">{room.name}</h1><p>{game.label} · Твоя локальная комната</p></div></div><b>ХОЗЯИН</b></header>
    <RoomNav game={game.label} role="Хозяин"/>
    <div className="spect-grid"><div className="spect-room-view">
      <section className={`spect-stage spect-poker spect-table-${room.id}`} aria-labelledby="host-table-stage">
        <div className="spect-stage-top">
          <h2 id="host-table-stage" className="spect-tag spect-poker-phase" ref={stageHeading} tabIndex={-1}><game.Icon size={14}/>{title}</h2>
          <span className="spect-tag"><Users size={14}/>{room.live ? occupied : 0} / {game.capacity} мест</span>
        </div>
        {phase==='closed' ? <div className="spect-finish"><game.Icon size={30}/><small>Демокомната больше не активна.</small><Link className="spect-secondary" to="/rooms">Вернуться к комнатам</Link></div> :
          phase==='result' ? <div className="spect-finish spect-poker-summary">
            <strong>{room.blackjack?.outcome ? blackjackResult[room.blackjack.outcome] : 'Раунд завершён'}</strong>
            {room.blackjack ? <BlackjackBoard game={room.blackjack}/> : room.id==='poker' ? <CommunityCards count={5}/> : <MahjongDiscards count={6}/>}
          </div> :
          <div className="spect-table">
            <div className="spect-community">
              {inRound && room.blackjack ? <BlackjackBoard game={room.blackjack}/> : <>
                <span className="spect-stage-label">{inRound ? game.boardLabel : 'ПОДГОТОВКА К РАУНДУ'}</span>
                {inRound && (room.id==='poker' ? <CommunityCards count={3}/> : <MahjongDiscards count={3}/>)}
              </>}
            </div>
            {roster.slice(0,game.capacity).map((p,i)=>{
              const seated = i<occupied
              const label = i===0 ? 'Хозяин' : !seated ? 'Свободно' : room.leaving && i===occupied-1 ? 'Уйдёт после раунда' : i<=room.ready ? 'Готов' : 'Ожидает'
              return <div key={p.name} className={`spect-seat spect-seat-${i}`} data-turn={inRound&&i===0} data-vacant={!seated} title={label}>
                <span>{seated ? <img className="spect-avatar" alt="" src={'/assets/desktop-art/'+p.avatar+'.jpg'}/> : <Star size={15}/>}</span>
                <b>{seated ? p.name : 'Свободно'}</b>
              </div>
            })}
          </div>}
      </section>
      {phase!=='closed' && <div className="spect-side">
        {phase==='waiting' ? <>
          <section className="spect-panel"><h2><Users size={15}/> Места за столом</h2><div className="spect-panel-body">
            <div className="spect-queue-state" role="status">{lobbyStatus}</div>
            <small>Готовы: {room.ready} из {room.guests} гостей</small>
            <button className="spect-primary" type="button" disabled={!canStart(room)} onClick={start}><Play size={15}/> {room.hand ? 'Следующий раунд' : 'Начать раунд'}</button>
          </div></section>
          <section className="spect-panel"><h2>Пульт демо</h2><div className="spect-panel-body spect-tools">
            <button type="button" className="spect-secondary" disabled={occupied>=game.capacity} onClick={addGuest}><Plus size={14}/> Добавить демоигрока</button>
            <button type="button" className="spect-secondary" disabled={room.ready>=room.guests} onClick={ready}><Check size={14}/> Отметить гостей готовыми</button>
            <button type="button" className="spect-secondary" disabled={!room.guests} onClick={leave}>Демоигрок выходит</button>
            <button type="button" className="spect-reset" onClick={close}><LogOut size={14}/> Закрыть стол</button>
          </div></section>
        </> : inRound ? <section className="spect-panel"><h2><game.Icon size={15}/> Ход раунда</h2><div className="spect-panel-body">
          <div className="spect-queue-state" role="status">{room.leaving ? `${last} освободит место после раунда.` : 'Раунд идёт. Новые игроки пока не садятся за стол.'}</div>
          {room.blackjack ? <div className="spect-bj-actions">
            <button type="button" className="spect-primary" onClick={()=>blackjackAction('hit')}>Взять карту</button>
            <button type="button" className="spect-secondary" onClick={()=>blackjackAction('stand')}>Остановиться</button>
          </div> : <button type="button" className="spect-primary" onClick={finish}>Завершить раунд</button>}
          <button type="button" className="spect-secondary" disabled={!room.guests || room.leaving} onClick={leave}>Демоигрок выходит</button>
        </div></section> : <section className="spect-panel"><h2><Check size={15}/> Что дальше</h2><div className="spect-panel-body">
          <p>{room.id==='blackjack' && !room.guests ? 'Можно вернуться в лобби и начать новую демораздачу.' : 'Перед следующим раундом гости снова отмечают готовность.'}</p>
          <button type="button" className="spect-primary" onClick={returnToLobby}><ArrowLeft size={15}/> Вернуться в лобби</button>
        </div></section>}
      </div>}
    </div></div>
    <footer className="spect-foot"><span>Локальное демо · игроки и раунды симулируются</span><span>✦ Caze.exe Labs</span></footer>
  </section>
}
