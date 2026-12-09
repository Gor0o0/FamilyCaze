import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Check, Coins, Gem, LogOut, Play, Plus, Settings, Spade, Star, Users } from 'lucide-react'
import { useEquippedCharacter } from '../characters/EquippedCharacter'
import { RoomNav } from './RoomNav'
import { PokerLines, pokerSpecialArt, riverCue, usePokerExpressions } from './PokerExpressions'
import { GameSpecial, gameSpecialArt, useGameSpecial } from './GameSpecial'
import { blackjackSpecial, mahjongSpecial } from './gameSpecialEvents'
import { communityCount, displayPokerCard, pokerStreets, shufflePokerDeck } from './pokerDemo'
import { blindsFor, livePot, nextDealer, playHoldem, startHoldem, startingChips, type HoldemAction, type HoldemHand } from './holdem'
import './holdem.css'
import { PokerControls } from './PokerControls'
import { PokerJournal } from './PokerJournal'
import { normalizePokerSetup, pokerBotCharacters, pokerBotLevels, pokerRules, type PokerBot, type PokerRoomSetup } from './pokerRoom'
import { PokerRoomSettings } from './PokerRoomSettings'
import { PokerResult } from './PokerResult'
import { MahjongFelt, MahjongPanel } from './MahjongPractice'
import {mahjongDiscard,mahjongPass,mahjongWall,mahjongWin,startMahjong,type MahjongHand} from './mahjongRules'
import { emptyBlackjackScore, playBlackjack, shuffleBlackjack, startBlackjack, summarizeBlackjack, type BlackjackHand, type BlackjackRoundSummary, type BlackjackScore } from './blackjack'
import { BlackjackFelt, BlackjackPanel } from './BlackjackPractice'
import './poker-symmetric.css'

const guests = [
  {name:'VelvetRose', avatar:'velvetrose'}, {name:'BearDude', avatar:'beardude'},
  {name:'LotusFox', avatar:'lotusfox'}, {name:'CherryFox', avatar:'cherryfox'},
  {name:'VexRogue', avatar:'vexrogue'},
]
const roster = [{name:'Ты',avatar:'profileAvatar'},...guests]

// Keep the approved temporary Goro art until the dedicated final-banner task.
const victoryBanner = (characterId:string) =>
  `/assets/poker-victory/${characterId==='goro-rey' ? 'velvetrose' : characterId}.webp`


export const hostedTableConfig = {
  poker: {label:'Poker', capacity:roster.length, minGuests:1, Icon:Spade, boardLabel:'ОБЩИЕ КАРТЫ'},
  blackjack: {label:'Blackjack', capacity:1, minGuests:0, Icon:Spade, boardLabel:'КАРТЫ BLACKJACK'},
  mahjong: {label:'Mahjong', capacity:4, minGuests:3, Icon:Gem, boardLabel:'СБРОШЕННЫЕ КОСТИ'},
}
export type TableHost = { id:keyof typeof hostedTableConfig; instance:number; name:string; live:boolean; phase:'waiting'|'round'|'result'; hand:number; guests:number; ready:number; leaving:boolean; blackjack?: BlackjackHand; blackjackScore?:BlackjackScore; blackjackHistory?:BlackjackRoundSummary[]; mahjong?:MahjongHand; poker?: HoldemHand; pokerSetup?:PokerRoomSetup; pokerLedger?:{stacks:number[];button:number} }

export const tableCapacity = (r:TableHost) => r.pokerSetup?.seats ?? hostedTableConfig[r.id].capacity
const botCount = (r:TableHost) => r.pokerSetup?.bots.length ?? 0
const matchOver = (r:TableHost) => !!r.pokerLedger && (r.pokerLedger.stacks[0]===0 || r.pokerLedger.stacks.filter(chips=>chips>0).length<2)
const canStart = (r: TableHost) => r.live && r.phase==='waiting' && (r.pokerLedger ? !matchOver(r) : r.guests+botCount(r)>=hostedTableConfig[r.id].minGuests && r.ready===r.guests)
export const finishHoldem = (r:TableHost,poker:HoldemHand):TableHost => poker.result
  ? {...r,poker,phase:'result',pokerLedger:{stacks:poker.stacks,button:poker.button}}
  : {...r,poker}

function tablePlayers(room:TableHost, guestSeats:number){
  const guestRoster = (room.id==='poker' ? guests.slice(0,guestSeats) : guests)
    .map(guest=>({...guest, portrait:'/assets/desktop-art/'+guest.avatar+'.jpg',bot:null as PokerBot|null}))
  const bots = (room.pokerSetup?.bots ?? []).map((bot,index)=>{
    const character = pokerBotCharacters.find(item=>item.id===bot.character) ?? pokerBotCharacters[0]
    return {name:`${character.name} · Бот ${index+1}`,avatar:character.id,portrait:character.portrait,bot}
  })
  return [{...roster[0],portrait:'/assets/desktop-art/profileAvatar.jpg',bot:null},...bots,...guestRoster]
}

const pokerSeatPositions:Record<number,number[]> = {2:[0,1],3:[0,1,4],4:[0,1,2,5],5:[0,1,4,2,5],6:[0,1,2,3,4,5]}

const symmetricSeats:Record<number,number[]>={2:[0,3],3:[0,2,4],4:[0,2,3,4],5:[0,1,2,4,5],6:[0,1,2,3,4,5]}

export function isHostedTable(id:string): id is TableHost['id'] {
  return Object.prototype.hasOwnProperty.call(hostedTableConfig,id)
}

function CommunityCards({cards,showSlots=false}: {cards:string[];showSlots?:boolean}) {
  return <div className="spect-cards" aria-label="Общие карты">
    {cards.map(card=><span key={card} data-red={/[♥♦]/.test(card)}>{displayPokerCard(card)}</span>)}
    {showSlots && Array.from({length:5-cards.length},(_,i)=><i key={i} className="poker-card-slot" aria-hidden="true"/>)}
  </div>
}

function CommunityCardsForHand({cards}: {cards:string[]}) {
  return <div className="spect-cards">{cards.map(card=><span key={card} data-red={/[♥♦]/.test(card)}>{card}</span>)}</div>
}

function saveBlackjack(room:TableHost,hand:BlackjackHand):TableHost {
  const summary=summarizeBlackjack(room.hand,hand)
  if(!summary) return {...room,blackjack:hand}
  const score=room.blackjackScore ?? emptyBlackjackScore
  return {...room,blackjack:hand,phase:'result',
    blackjackScore:{...score,[summary.outcome]:score[summary.outcome]+1},
    blackjackHistory:[summary,...(room.blackjackHistory??[])].slice(0,5)}
}

export function HostedTable({room, update}: {
  room: TableHost
  update: (next: (room:TableHost)=>TableHost)=>void
}) {
  const {character} = useEquippedCharacter()
  const [query]=useSearchParams()
  const seatingPreview=room.id==='blackjack' && query.get('layout')==='seats'
  const [editing,setEditing] = useState(false)
  const [resetPrompt,setResetPrompt] = useState(false)
  const phase = room.live ? room.phase : 'closed'
  const hostCharacterId = character.id
  useEffect(()=>{
    if (room.id!=='poker' || !room.live || room.phase==='result') return
    const keys = [hostCharacterId,...tablePlayers(room,room.guests).slice(1).map(guest=>guest.avatar)]
    for (const banner of new Set(keys.map(victoryBanner))) {
      const preload = new Image()
      preload.src = banner
    }
  },[hostCharacterId,room.guests,room.id,room.live,room.phase,room.pokerSetup])
  const stageHeading = useRef<HTMLHeadingElement>(null)
  const priorPhase = useRef(phase)
  useEffect(() => {
    if (priorPhase.current!==phase) stageHeading.current?.focus({preventScroll:true})
    priorPhase.current = phase
  }, [phase])

  const inRound = phase==='round'
  const isBlackjack=room.id==='blackjack'
  const isMahjong=room.id==='mahjong'
  const game = hostedTableConfig[room.id]
  const rules = room.id==='poker' ? pokerRules[room.pokerSetup?.rule ?? 'holdem'] : undefined
  const poker = room.poker
  const classicPoker = !!poker && inRound
  const symmetricTable=classicPoker && (query.get('table')===null || query.get('table')==='symmetric')
  const focusTable=classicPoker && (query.get('table')==='focus' || symmetricTable)
  const street = poker?.street ?? 0
  const visibleCards = poker?.board.slice(0,communityCount[street]) ?? []
  const {say,speech,lines,reset} = usePokerExpressions(character)
  const cue=room.id==='poker'
    ? classicPoker && street===3 && !poker.folded.includes(0) ? riverCue(character) : null
    : room.id==='blackjack' ? blackjackSpecial(room.hand,room.blackjack)
    : mahjongSpecial(room.hand,room.mahjong?.phase!=='done' && !!room.mahjong?.readyOnDiscard)
  const special=useGameSpecial(`${room.id}:${room.instance}:${room.hand}`,cue,
    room.id==='poker'?pokerSpecialArt(character):gameSpecialArt(room.id),room.live && (room.id==='poker'?classicPoker:room.id!=='mahjong' || inRound))
  function playerAction(action:HoldemAction){
    update(r=>{
      if (!r.live || r.phase!=='round' || !poker || r.poker!==poker || poker.turn!==0) return r
      return finishHoldem(r,playHoldem(poker,0,action))
    })
  }
  const bots = botCount(room)
  const occupied = room.guests+bots+1
  const capacity = tableCapacity(room)
  const showingPokerHand = room.id==='poker' && (inRound || phase==='result') && !!poker
  const displaySeats = showingPokerHand ? poker.cards.length : occupied
  const players = tablePlayers(room,displaySeats-1-bots)
  const positions = (symmetricTable?symmetricSeats:pokerSeatPositions)[capacity]
  const title = phase==='closed' ? 'Стол закрыт' : phase==='result' ? `Итог раздачи ${room.hand}` : inRound ? `Раздача ${room.hand}` : `Лобби ${game.label}`
  const ended = matchOver(room)
  const lobbyStatus = ended ? 'Партия завершена.' : room.pokerLedger ? 'Состав стола сохраняется до конца партии.' : room.guests+bots<game.minGuests
    ? 'Ждём хотя бы одного игрока.'
    : canStart(room) ? 'Все за столом готовы. Можно начинать.' : 'Гости за столом. Дождись их готовности.'

  function addGuest(){update(r => r.live && r.phase==='waiting' && !r.pokerLedger && r.guests+botCount(r)+1<tableCapacity(r) ? {...r,guests:r.guests+1} : r)}
  function ready(){update(r => r.live && r.phase==='waiting' ? {...r,ready:r.guests} : r)}
  function start(){
    reset()
    setResetPrompt(false)
    const deck = room.id==='poker' ? shufflePokerDeck() : null
    update(r=>{
      if(!canStart(r)) return r
      const next:TableHost={...r,phase:'round',hand:r.hand+1}
      if(!deck) return next
      const stacks=r.pokerLedger?.stacks ?? Array.from({length:1+botCount(r)+r.guests},()=>startingChips)
      const dealer=nextDealer(stacks,r.pokerLedger?.button ?? -1)
      return finishHoldem(next,startHoldem(stacks,dealer,deck,blindsFor(next.hand),r.pokerSetup?.rule))
    })
  }
  function dealMahjong(){
    const wall=mahjongWall()
    update(r=>r.id==='mahjong' && r.live && r.phase!=='round'
      ? {...r,phase:'round',hand:r.hand+1,mahjong:startMahjong(wall)} : r)
  }
  function mahjongAction(action:(hand:MahjongHand)=>MahjongHand){
    update(r=>{
      if(r.id!=='mahjong' || !r.live || r.phase!=='round' || !r.mahjong) return r
      const mahjong=action(r.mahjong)
      return {...r,mahjong,phase:mahjong.phase==='done'?'result':'round'}
    })
  }
  function closeMahjong(){
    update(r=>r.id==='mahjong' && r.live && r.phase!=='round'?{...r,live:false}:r)
  }
  function dealBlackjack(){
    const deck=shuffleBlackjack()
    update(r=>r.id==='blackjack' && r.live && r.phase!=='round'
      ? saveBlackjack({...r,phase:'round',hand:r.hand+1},startBlackjack(deck))
      : r)
  }
  function blackjackAction(action:'hit'|'stand'){
    update(r=>r.id==='blackjack' && r.live && r.phase==='round' && r.blackjack
      ? saveBlackjack(r,playBlackjack(r.blackjack,action))
      : r)
  }
  function closeBlackjack(){
    update(r=>r.id==='blackjack' && r.live && r.phase!=='round'?{...r,live:false}:r)
  }
  function returnToLobby(){update(r => r.live && r.phase==='result' ? {...r,phase:'waiting',poker:undefined} : r)}
  function saveSettings(setup:PokerRoomSetup) {
    update(r=>r.id==='poker' && r.live && r.phase==='waiting' && !r.pokerLedger
      ? {...r,pokerSetup:normalizePokerSetup(setup,r.guests)}
      : r)
    setEditing(false)
  }
  function leave(){update(r => {
    if (!r.live || !r.guests || r.leaving || (r.id==='poker' && (r.phase!=='waiting' || r.pokerLedger))) return r
    if (r.phase==='round') return {...r,leaving:true}
    return r.phase==='waiting' ? {...r,guests:r.guests-1,ready:Math.min(r.ready,r.guests-1)} : r
  })}
  function restartMatch(){
    setResetPrompt(false)
    update(r=>r.id==='poker' && r.live && (matchOver(r) || (r.phase==='waiting' && !!r.pokerLedger)) ? {...r,phase:'waiting',poker:undefined,pokerLedger:undefined,ready:0,hand:0} : r)
  }
  function close(){update(r => r.live && r.phase==='waiting' ? {...r,live:false,leaving:false} : r)}

  const ownCards=classicPoker ? <div className="poker-private" data-rule={poker.rule}>
    <span className="spect-stage-label">ТВОИ КАРТЫ</span><CommunityCardsForHand cards={poker.cards[0].map(displayPokerCard)}/>
  </div> : null
  const tabletop = (
    <div className="spect-table">
            {symmetricTable && <span className="poker-felt-brand" aria-hidden="true"><Spade size={15}/> CAZE POKER CLUB</span>}
            <div className="spect-community">
                <span className="spect-stage-label">{(classicPoker || poker?.result) ? pokerStreets[street].toUpperCase() : inRound ? game.boardLabel : 'ПОДГОТОВКА К РАУНДУ'}</span>
                {(inRound || poker?.result) && <CommunityCards cards={visibleCards} showSlots/>}
                {focusTable && <span className="poker-felt-pot"><Coins size={14} aria-hidden="true"/> Банк <b>{livePot(poker)} ф.</b></span>}
            </div>
            {Array.from({length:capacity},(_,i)=>{
              const p = players[i]
              const seated = i<displaySeats && !!p
              const isBot = seated && !!p.bot
              const chips = room.id==='poker' && seated ? (showingPokerHand ? poker.stacks[i] : room.pokerLedger?.stacks[i] ?? startingChips) : undefined
              const isOut = classicPoker && poker.opening[i]===0 || !showingPokerHand && chips===0
              const label = isOut ? 'Выбыл' : classicPoker && poker.folded.includes(i) ? 'Сбросил карты' : classicPoker && poker.turn===i ? 'Сейчас ходит' : i===0 ? 'Хозяин' : !seated ? 'Свободно' : isBot ? pokerBotLevels.find(level=>level.id===p.bot?.level)?.label ?? 'Бот' : room.leaving && i===occupied-1 ? 'Уйдёт после раунда' : i-bots<=room.ready ? 'Готов' : 'Ожидает'
              const ownCharacter = room.id === 'poker' && i === 0
              const position = room.id==='poker' ? positions[i] : i
              const current=classicPoker ? poker.turn===i : inRound&&i===0
              const portrait=<span className="poker-seat-portrait">{seated ? <img className="spect-avatar" alt={ownCharacter ? character.name + ' at your seat' : ''} src={ownCharacter ? character.portrait : p.portrait}/> : <Star size={15}/>}</span>
              const name=ownCharacter ? (symmetricTable?character.name:`Ты · ${character.name}`) : seated ? (symmetricTable?p.name.split(' · ')[0]:p.name) : 'Свободно'
              const stack=chips!==undefined && <small className="holdem-seat-chips">{isOut?'Выбыл':chips===0 && classicPoker?'Олл-ин':`${chips} ф.`}
                  {classicPoker && poker.button===i && <em title="Дилер">D</em>}
                  {classicPoker && poker.bets[i]>0 && <em title="В банке на этой улице">{poker.bets[i]}</em>}
                </small>
              return <div key={i} className={`spect-seat spect-seat-${position}${ownCharacter ? ' spect-own-character' : ''}`} data-turn={current} data-folded={classicPoker && poker.folded.includes(i)} data-vacant={!seated} title={isBot ? `${p.name}: ${label}` : label}>
                {portrait}
                {symmetricTable ? <div className="poker-seat-meta">
                  {ownCharacter && <small className="poker-dock-kicker">Твоё место</small>}
                  <b>{name}</b>{stack}
                </div> : <><b>{name}</b>{stack}</>}
                {symmetricTable && current && <small className="poker-seat-turn">{ownCharacter?'Твой ход':'Ходит'}</small>}
                {isBot && phase==='waiting' && !room.pokerLedger && <small>{label}</small>}
                {focusTable && ownCharacter && ownCards}
                {classicPoker && speech?.seat===i && seated && <div key={speech.id} className="poker-bubble">{speech.text}</div>}
              </div>
            })}
          </div>
  )

  return <section className="spect-page" data-hosted-poker={room.id==='poker' ? room.instance : undefined} data-playable-room={room.live && room.id!=='poker' ? room.id:undefined} aria-labelledby="spect-title">
    <header className="spect-titlebar"><div><game.Icon size={22}/><div><h1 id="spect-title">{room.name}</h1><p>{game.label}{rules && ' · '+rules.short} · Твоя локальная комната</p></div></div><b>ХОЗЯИН</b></header>
    <RoomNav game={game.label} role="Хозяин" rule={rules}/>
    <div className="spect-grid"><div className="spect-room-view">
      <section className={`spect-stage spect-poker spect-table-${room.id}${classicPoker ? ' poker-classic'+(focusTable?' poker-focus-table':'')+(symmetricTable?' poker-symmetric-table':'') : isBlackjack ? ' bj-practice' : ''}`} aria-labelledby="host-table-stage" data-poker-seats={room.id==='poker' ? capacity : undefined}>
        <div className="spect-stage-top">
          <h2 id="host-table-stage" className="spect-tag spect-poker-phase" ref={stageHeading} tabIndex={-1}><game.Icon size={14}/>{title}</h2>
          <span className="spect-tag">{isBlackjack || isMahjong ? <><game.Icon size={14}/> {seatingPreview?'Макет · 5 мест':'Тренировка'}</> : <><Users size={14}/>{room.live ? occupied : 0} / {capacity} мест</>}</span>
        </div>
        {phase==='closed' ? <div className="spect-finish"><game.Icon size={30}/><small>Демокомната больше не активна.</small><Link className="spect-secondary" to="/rooms">Вернуться к комнатам</Link></div> :
          isMahjong ? <MahjongFelt hand={room.mahjong} onDiscard={index=>mahjongAction(hand=>mahjongDiscard(hand,index))}/> :
          isBlackjack ? <BlackjackFelt preview={seatingPreview} hand={room.blackjack} portrait={character.portrait} name={character.name}/> :
          phase==='result' && poker?.result ? <PokerResult animate={priorPhase.current==='round'} underlay={tabletop} poker={{...poker,result:poker.result}} cards={visibleCards} players={players.map((p,i)=>({name:i===0 ? character.name : p.name,portrait:i===0 ? character.portrait : p.portrait,banner:victoryBanner(i===0 ? character.id : p.avatar)}))}/> :
          tabletop}
        {special && <GameSpecial event={special}/>}
        {!focusTable && ownCards}
        {classicPoker && <PokerLines key={room.instance} character={character} lines={lines} onSay={say}/>}
        {classicPoker && <div className="poker-sr" role="status">{speech ? `${speech.seat===0 ? character.name : players[speech.seat]?.name}: ${speech.text}` : ''}</div>}
      </section>
      {phase!=='closed' && <div className="spect-side">
        {isMahjong ? <MahjongPanel hand={room.mahjong} onDeal={dealMahjong} onWin={()=>mahjongAction(mahjongWin)} onPass={()=>mahjongAction(mahjongPass)} onClose={closeMahjong}/> :
          isBlackjack ? <BlackjackPanel hand={room.blackjack} score={room.blackjackScore} history={room.blackjackHistory} onDeal={dealBlackjack} onAction={blackjackAction} onClose={closeBlackjack}/> : phase==='waiting' ? <>
          <section className="spect-panel"><h2><Users size={15}/> Места за столом</h2><div className="spect-panel-body">
            <div className="spect-queue-state" role="status">{lobbyStatus}</div>
             {!room.pokerLedger && <small>Готовы: {room.ready} из {room.guests} гостей</small>}
            {room.id==='poker' && <>
              <small className="spect-poker-config">Ботов за столом: {bots} · Свободно: {capacity-occupied}</small>
              {!room.pokerLedger && <>
                <small>Старт: {startingChips} фишек каждому · блайнды растут каждые 5 раздач</small>
                <button type="button" className="spect-secondary" onClick={()=>setEditing(true)}><Settings size={14}/> Настройки стола</button>
              </>}
            </>}
            <button className="spect-primary" type="button" disabled={!canStart(room)} onClick={start}><Play size={15}/> {room.hand ? 'Следующий раунд' : room.id==='poker' ? 'Начать партию' : 'Начать раунд'}</button>
          </div></section>
          <section className="spect-panel"><h2>Пульт демо</h2><div className="spect-panel-body spect-tools">
            <button type="button" className="spect-secondary" disabled={occupied>=capacity || !!room.pokerLedger} onClick={addGuest}><Plus size={14}/> Добавить демоигрока</button>
            <button type="button" className="spect-secondary" disabled={room.ready>=room.guests || !!room.pokerLedger} onClick={ready}><Check size={14}/> Отметить гостей готовыми</button>
            <button type="button" className="spect-secondary" disabled={!room.guests || !!room.pokerLedger} onClick={leave}>Демоигрок выходит</button>
            {room.pokerLedger && <button type="button" className="spect-secondary" onClick={()=>setResetPrompt(true)}>Начать новую партию…</button>}
            <button type="button" className="spect-reset" onClick={close}><LogOut size={14}/> Закрыть стол</button>
          </div></section>
          {resetPrompt && room.pokerLedger && <section className="spect-panel"><h2>Начать заново?</h2><div className="spect-panel-body">
            <p>Текущая партия и фишки сбросятся. Комната останется открытой, и можно будет изменить её состав.</p>
            <button type="button" className="spect-primary" onClick={restartMatch}>Сбросить партию</button>
            <button type="button" className="spect-secondary" onClick={()=>setResetPrompt(false)}>Отмена</button>
          </div></section>}
        </> : classicPoker ?
          <PokerControls compact={symmetricTable && query.get('rail')!=='full'} hand={poker} players={players.map((p,i)=>i===0?character:p)} onAction={playerAction}/>
        : <><section className="spect-panel"><h2><Check size={15}/> Что дальше</h2><div className="spect-panel-body">
          <p>{ended ? room.pokerLedger?.stacks[0]===0 ? 'У тебя закончились фишки. Можно сыграть новую партию.' : 'Ты собрал все фишки и выиграл партию!' :
            room.id==='poker' ? 'Фишки переходят в следующую раздачу. Дилер меняется по кругу.' :
            'Перед следующим раундом гости снова отмечают готовность.'}</p>
          <button type="button" className="spect-primary" onClick={ended?restartMatch:returnToLobby}><ArrowLeft size={15}/> {ended?'Новая партия':'Вернуться в лобби'}</button>
        </div></section>
        {poker?.result && <section className="spect-panel"><h2>Распределение банка</h2><div className="spect-panel-body">
          <div className="holdem-payouts" aria-label="Распределение банка">
            <span>Банк: <b>{poker.result.total}</b> ф.</span>
            {poker.result.won.map((amount,i)=>amount>0 && <span key={i}>{i===0?character.name:players[i].name} +{amount}</span>)}
            {poker.result.pots.length>1 && <span>Боковых банков: {poker.result.pots.length-1}</span>}
          </div>
        </div></section>}</>}
        {showingPokerHand && <PokerJournal hand={poker} round={room.hand} players={players.map((p,i)=>i===0?character:p)}/>}
      </div>}
    </div></div>
    {editing && room.id==='poker' && phase==='waiting' && <PokerRoomSettings open editing name={room.name} initialSetup={room.pokerSetup} guests={room.guests}
      onClose={()=>setEditing(false)} onSave={saveSettings}/>}
    <footer className="spect-foot"><span>Локальное демо · игроки и раунды симулируются</span><span>✦ Caze.exe Labs</span></footer>
  </section>
}
