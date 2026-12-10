import {useCallback,useEffect,useId,useRef,useState,type ReactNode} from 'react'
import {Link,useNavigate,useParams} from 'react-router-dom'
import {ChevronDown,Spade,Star,Users,X} from 'lucide-react'
import {playableCharacters,useEquippedCharacter} from '../characters/EquippedCharacter'
import {RoomNav} from '../spectator-alpha/RoomNav'
import {CommunityCards,symmetricSeats} from '../spectator-alpha/HostedTable'
import {displayPokerCard} from '../spectator-alpha/pokerDemo'
import {pokerBotCharacters,pokerBotLevels,pokerRules} from '../spectator-alpha/pokerRoom'
import {errorText,isConnectionError,isRoomUnavailable,isRoomConflict,roomApi,roomPath,useNetworkRooms,type RoomView} from './client'
import {usePlayableSessions} from '../session-alpha/PlayableSessions'
import {usePokerSessions} from '../spectator-alpha/PokerSessions'

import {PokerHandSummary,PokerResult} from '../spectator-alpha/PokerResult'
import {PokerJournalEntries} from '../spectator-alpha/PokerJournal'
import {PokerLines,usePokerExpressions,pokerSpecialArt,riverCue,handPayoutCue} from '../spectator-alpha/PokerExpressions'
import {GameSpecial,useGameSpecial} from '../spectator-alpha/GameSpecial'
import {BlackjackRoomSidebar} from './BlackjackRoomSidebar'
import {GameBoard} from './GameBoard'
import {RouletteHud} from './RouletteHud'
import {ReactionFlights} from './ReactionFlights'
import {gameLabels,isTable,isTimed} from './games'
import {matchRules} from './sessionScoring'
import {PokerDecision,PokerRhythm} from './PokerRhythm'
import './rooms.css'

function TableTools({watchers,players,capacity,onDismiss,children}:{
  watchers:number; players:number; capacity:number; onDismiss:()=>void;children:ReactNode
}){
  const [open,setOpen]=useState(false)
  const root=useRef<HTMLDivElement>(null)
  const trigger=useRef<HTMLButtonElement>(null)
  const panelId=useId()
  const dismiss=useCallback((restoreFocus=false)=>{
    setOpen(false)
    onDismiss()
    if(restoreFocus)trigger.current?.focus()
  },[onDismiss])
  useEffect(()=>{
    if(!open)return
    function outside(e:PointerEvent){if(e.target instanceof Node && !root.current?.contains(e.target))dismiss()}
    function escape(e:KeyboardEvent){if(e.key==='Escape' && !e.defaultPrevented && root.current?.contains(document.activeElement)){e.preventDefault();dismiss(true)}}
    document.addEventListener('pointerdown',outside)
    document.addEventListener('keydown',escape)
    return ()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape)}
  },[open,dismiss])
  return <div ref={root} className="poker-table-tools">
    <button ref={trigger} className="poker-table-trigger" aria-expanded={open} aria-controls={open?panelId:undefined}
      onClick={()=>open?dismiss():setOpen(true)} type="button"><Users size={14} aria-hidden="true"/><span>Table · {watchers} watching</span><small aria-label={players+' of '+capacity+' seats'}>{players}/{capacity}</small><ChevronDown size={12} aria-hidden="true"/></button>
    {open&&<section className="poker-table-popover spect-panel" aria-label="Действия комнаты" id={panelId}>
      <h2><Users size={14} aria-hidden="true"/> Комната <button type="button" className="poker-table-popover-close" aria-label="Закрыть меню стола" onClick={()=>dismiss(true)}><X size={14}/></button></h2>
      {children}
    </section>}
  </div>
}

export function LiveRoomPage(){
  const {id,inviteKey}=useParams()
  return <LiveRoom key={id+':'+(inviteKey??'')} id={id!} inviteKey={inviteKey}/>
}
function LiveRoom({id,inviteKey}:{id:string;inviteKey?:string}){
  const navigate=useNavigate()
  const {character}=useEquippedCharacter()
  const {refresh}=useNetworkRooms()
  const sessions=usePlayableSessions().length+usePokerSessions().rooms.length
  const [room,setRoom]=useState<RoomView|null>(null)
  const [error,setError]=useState('')
  const [offline,setOffline]=useState(!navigator.onLine)
  const [unavailable,setUnavailable]=useState(false)
  const interrupted=useRef(!navigator.onLine)
  const retry=useRef<()=>void>(()=>{})
  const [copied,setCopied]=useState(false)
  const [busy,setBusy]=useState(false)
  const controlsPaused=busy||offline
  const [amount,setAmount]=useState('')
  const [message,setMessage]=useState('')
  const [reset,setReset]=useState(false)
  const [confirmClose,setConfirmClose]=useState(false)
  const resetTableTools=useCallback(()=>setConfirmClose(false),[])
  const {lines}=usePokerExpressions(character)
  const played=useRef(0)
  useEffect(()=>{if(room?.phase==='round')played.current=room.serial},[room?.phase,room?.serial])
  const result=room?.hand?.result
  const winnerProfile=result?room?.hand?.players[result.winners[0]]:null
  const winnerCharacter=playableCharacters.find(c=>c.id===winnerProfile?.character)??character
  const ordinaryResult=!!result && room?.hand?.matchWinner==null && played.current===room?.serial
  const reachedRiver=room?.phase==='round' && room.pokerTempo!=='runout' && room.pokerTempo!=='settling' && room.hand?.street===3 && room.seat>=0 && !room.hand.folded.includes(room.seat)
  const cue=ordinaryResult?handPayoutCue(result!):reachedRiver?riverCue(character):null
  const special=useGameSpecial(id+':'+room?.serial,cue,ordinaryResult?{...pokerSpecialArt(winnerCharacter),name:result?.won.filter(chips=>chips>0).length===1?winnerProfile?.name:undefined}:pokerSpecialArt(character),!!cue)
  const ticket=useRef(0)
  const locked=useRef(false)
  useEffect(()=>{
    let active=true, polling=false, stopped=false
    let timer:number
    let failures=0
    let pollDelay=550
    let invite=location.pathname.startsWith('/rooms/invite/')
    const degraded=()=>{interrupted.current=true;setOffline(true)}
    async function poll(){
      if(!active||stopped||polling)return
      if(locked.current||!navigator.onLine){timer=window.setTimeout(poll,pollDelay);return}
      polling=true
      const seen=++ticket.current
      try {
        const view=await roomApi<RoomView>('/'+id,invite?{action:'previewInvite',inviteKey}:undefined)
        invite=false
        if(active && seen===ticket.current){
          pollDelay=view.game==='blackjack'?200:550
          setRoom(view);interrupted.current=!navigator.onLine;setOffline(interrupted.current);failures=0
        }
      }catch(e){if(active && seen===ticket.current){
        if(isRoomUnavailable(e)){stopped=true;setUnavailable(true);setRoom(null)}
        else {degraded();failures++}
      }}finally{
        polling=false
        if(active&&!stopped)timer=window.setTimeout(poll,failures?Math.min(500*2**failures,4000):pollDelay)
      }
    }
    const resume=()=>{if(polling||stopped)return;clearTimeout(timer);void poll()}
    retry.current=resume
    window.addEventListener('offline',degraded)
    window.addEventListener('online',resume)
    void poll()
    return ()=>{
      active=false;clearTimeout(timer);ticket.current++
      window.removeEventListener('offline',degraded);window.removeEventListener('online',resume)
    }
  },[id,inviteKey])
  const legal=room?.hand?.legal
  useEffect(()=>setAmount(String(legal?.raise?.min??'')),[legal?.raise?.min,room?.revision])
  async function act(action:string,extra:object={}){
    if(locked.current || interrupted.current || !room)return false
    locked.current=true
    setBusy(true);setError('');ticket.current++
    try{
      const view=await roomApi<RoomView&{closed?:boolean}>('/'+id,{action,revision:room.revision,...(room.game==='blackjack'?{serial:room.serial}:{}),character:character.id,...extra})
      void refresh()
      if(view.closed || (action==='leave' && !(view.game==='mahjong' && view.phase==='round')) || action==='close')navigate('/rooms')
      else {setRoom(view);if((action==='join'||action==='watch') && location.pathname!==roomPath(id))navigate(roomPath(id),{replace:true})}
      return true
    }catch(e){
      if(isConnectionError(e)){interrupted.current=true;setOffline(true)}
      else if(room.game==='blackjack'&&isRoomConflict(e)){
        // A ready/turn update may have raced the click. Refresh in the same room;
        // never replay an action without knowing that it still means the same move.
        try{
          const latest=await roomApi<RoomView>('/'+id)
          setRoom(latest)
          if(action!=='start'||latest.serial===room.serial)
            setError(action==='play'?'Стол обновился. Если ход ещё твой, нажми снова.':errorText(e))
        }catch(refreshError){
          if(isConnectionError(refreshError)){interrupted.current=true;setOffline(true)}
          else setError(errorText(refreshError))
        }
      }else setError(errorText(e))
      return false
    }finally{locked.current=false;setBusy(false);if(interrupted.current)retry.current()}
  }
  if(!room)return <section className="spect-page"><p role="status">{unavailable?'This room is no longer available.':offline?'Connection interrupted. Reconnecting…':'Connecting to room…'}</p>{offline&&!unavailable&&<button className="spect-secondary" onClick={()=>retry.current()}>Retry now</button>}<Link to="/rooms">Game Rooms</Link></section>
  const rule=room.rule?pokerRules[room.rule]:undefined, hand=room.hand
  const game=gameLabels[room.game], table=isTable(room.game), timer=isTimed(room.game)
  const spectator=room.role==='spectator', visitor=room.role==='visitor', owner=room.role==='owner'
  const own=room.seats[room.seat],active=table && room.phase==='round'
  const invite=room.visibility==='public'||owner&&room.inviteKey?new URL('/rooms/invite/'+id+(room.inviteKey?'/'+room.inviteKey:''),location.origin).href:null
  const positions=symmetricSeats[room.capacity]??[]
  const botTurn=active && hand?.turn!=null ? room.seats[hand.turn]?.botLevel : undefined
  const botAuto=room.pokerTempo==='autoplay' || room.pokerTempo==='paused'
  const outOfChips=room.game==='poker' && own?.chips===0 && (room.phase==='result' || !hand?.ownCards.length)
  const matchWinner=hand?.matchWinner??null
  const botMoveLabels={fold:'Пас',check:'Чек',call:'Колл',bet:'Ставка',raise:'Рейз'} as const
  const dealtPlayers=hand?.players.map(player=>{
    const c=playableCharacters.find(c=>c.id===player?.character)??pokerBotCharacters.find(c=>c.id===player?.character)??playableCharacters[0]
    return {name:player?.name??'Open seat',portrait:c.portrait,banner:'/assets/poker-victory/'+(c.id==='goro-rey'?'velvetrose':c.id)+'.webp'}
  })??[]
  const felt=room.game==='poker' && (
        <div className="spect-table"><span className="poker-felt-brand"><Spade size={15}/> CAZE POKER CLUB</span>
          <div className="spect-community">{hand?<PokerRhythm hand={hand} serial={room.serial} seats={room.seats}/>:<>
            <span className="spect-stage-label">Ожидание первой раздачи</span><CommunityCards cards={[]} showSlots/>
          </>}</div>
          {room.seats.map((player,i)=>{
            const mine=i===room.seat, turn=hand?.turn===i
            const botMove=player?.botLevel&&hand?.journal.slice().reverse().find(event=>'seat'in event && event.seat===i)
            const cards=mine?hand?.ownCards:hand?.shownCards[i]
            const position=positions[(i-Math.max(0,room.seat)+room.capacity)%room.capacity]
            return <div key={i} className={'spect-seat spect-seat-'+position+(mine?' spect-own-character':'')} data-turn={turn} data-vacant={!player} data-folded={hand?.folded.includes(i)}>
              <span className="poker-seat-portrait">{player?<img className="spect-avatar" src={(playableCharacters.find(c=>c.id===player.character)??pokerBotCharacters.find(c=>c.id===player.character))?.portrait} alt=""/>:<Star size={15}/>}</span>
              <div className="poker-seat-meta"><b>{player?.name??'Open seat'}</b>{player && <small className="holdem-seat-chips">{player.chips} ф. {player.botLevel?pokerBotLevels.find(x=>x.id===player.botLevel)?.label:player.ready&&!active?'✓':''}</small>}
                {player&&hand&&active&&<span className="poker-seat-badges">
                  {hand.button===i&&<abbr title="Дилер" aria-label="Дилер">D</abbr>}
                  {hand.smallSeat===i&&<abbr title="Малый блайнд" aria-label="Малый блайнд">SB</abbr>}
                  {hand.bigSeat===i&&<abbr title="Большой блайнд" aria-label="Большой блайнд">BB</abbr>}
                  {hand.folded.includes(i)?<span className="poker-seat-fold">Пас</span>:hand.bets[i]>0&&<span key={hand.street+':'+hand.bets[i]} className="poker-seat-bet" aria-label={'Вложено на текущем этапе: '+hand.bets[i]+' фишек'}>{hand.bets[i]} ф.</span>}
                </span>}
              </div>
              {player && room.messages.at(-1)?.sender===player.id && Date.now()-room.messages.at(-1)!.at<3200 && <div className="poker-bubble">{room.messages.at(-1)!.text}</div>}
              {turn && <small className="poker-seat-turn">{mine?'Твой ход':player?.botLevel?'Думает…':'Ходит'}</small>}
              {player?.botLevel && active && botMove && 'seat' in botMove &&
                <small className="poker-bot-last" key={botMove.id}>{botMoveLabels[botMove.kind]}{botMove.amount?' '+botMove.amount+' ф.':''}</small>}
              {!!cards?.length && <div className="poker-private" data-rule={room.rule??undefined}><span className="spect-stage-label">{mine?'Твои карты':'Открытые карты'}</span><div className="spect-cards poker-pocket-deal" aria-label={mine?'Your private cards':'Открытые карты: '+player?.name} key={room.serial}>{cards.map(c=><span data-red={/[♥♦]/.test(c)} key={c}>{displayPokerCard(c)}</span>)}</div></div>}
            </div>
          })}
        </div>
  )
  const pokerRoom=room.game==='poker', blackjackRoom=room.game==='blackjack', rouletteRoom=room.game==='roulette'
  const diceRoom=room.game==='dice', slotsRoom=room.game==='slots', minesRoom=room.game==='mines', integratedRoom=rouletteRoom||diceRoom||slotsRoom||minesRoom
  const slotsFull=slotsRoom&&!!room.slotsAttendance&&room.slotsAttendance.count>=room.slotsAttendance.max
  const multiplayerDice=room.state?.kind==='dice'?room.state.multiplayer:undefined
  const multiplayerMines=room.state?.kind==='mines'?room.state.minesLobby:undefined
  const blackjackState=room.state?.kind==='blackjack'?room.state:undefined
  const blackjackAuto=!!blackjackState?.stage&&blackjackState.round>0&&!room.canStart
  const nextBlackjackDeal=blackjackState?.nextDealAt
  const awaitingBlackjackGuest=blackjackAuto&&blackjackState?.done&&nextBlackjackDeal==null
    &&room.seats.some(seat=>seat&&seat.id!==room.owner&&!seat.botLevel&&!seat.ready)
  const turnStatus=active && room.game==='poker' && <p role="status">{room.pokerTempo==='runout'?'Ставки завершены. Открываем карты.':room.pokerTempo==='settling'?'Ставки завершены. Подводим итог.':own?.leaving?'Leaving after this hand':legal?'Your turn':botTurn?(room.seats[hand!.turn!]?.name??'Бот')+' думает…':'Turn · '+(room.seats[hand!.turn!]?.name??'')}</p>
  const clock=active && !offline && room.turnDeadline!=null && <p className="network-turn-clock" aria-label="Time left on turn">Time left · <b>{Math.max(0,Math.ceil((room.turnDeadline-room.serverNow)/1000))} s</b></p>
  const blackjackClock=!offline&&nextBlackjackDeal!=null
    ? <p className="network-turn-clock" aria-label="До следующей раздачи">Раздача · <b>{Math.max(1,Math.ceil((nextBlackjackDeal-room.serverNow)/1000))} с</b></p>
    : awaitingBlackjackGuest?<p className="network-turn-clock" title="Ждём готовности нового игрока">Ждём игрока</p>:clock
  const controls=<fieldset className={pokerRoom?"poker-dock-fields":blackjackRoom?"bj-live-fields":"spect-panel-body"} disabled={controlsPaused} style={{border:0,margin:0}}>
        {pokerRoom&&active&&<div className="poker-dock-status">{turnStatus}{clock}</div>}
        {hand?.result && matchWinner===null && <PokerHandSummary result={hand.result} players={dealtPlayers} cards={hand.shownCards}/>}
        {visitor && <>{sessions>=10 && <p>Ten active sessions. Close one to enter.</p>}{slotsFull&&<p role="status">Комната заполнена: {room.slotsAttendance?.count} из {room.slotsAttendance?.max} участников.</p>}{(table||multiplayerDice||multiplayerMines) && <button className="spect-primary" disabled={!room.canSit || sessions>=10} onClick={()=>act('join')}>Join as player</button>}<button className="spect-secondary" disabled={sessions>=10||slotsFull} onClick={()=>act('watch')}>Watch room</button></>}
        {outOfChips && <p>{matchWinner!==null?'У тебя закончились фишки. Партия завершена.':'У тебя закончились фишки. Можно остаться и смотреть, как доиграют остальные.'}</p>}
        {owner && botAuto && !active && <button className="spect-secondary" onClick={()=>act('pauseBots',{value:room.pokerTempo==='autoplay'})}>{room.pokerTempo==='paused'?'Продолжить игру ботов':'Пауза между раздачами'}</button>}
        {owner && table && !active && !botAuto && !blackjackAuto && matchWinner===null && <button className="spect-primary" disabled={!room.canStart} onClick={()=>act('start')}>{room.game==='mahjong'?'Deal tiles':hand?.result?'Следующая раздача':'Deal hand'}</button>}
        {table && room.role==='player' && !active && (!blackjackAuto||!own?.ready) && matchWinner===null && <button className="spect-primary" aria-pressed={own?.ready} onClick={()=>act('ready',{value:!own?.ready})}>{own?.ready?'Cancel ready':'Ready'}</button>}
        {spectator&&(multiplayerDice||multiplayerMines)&&room.canSit&&<button className="spect-primary" onClick={()=>act('sit')}>Занять место</button>}
        {spectator && table && <><p>{room.offered?'Seat offered · '+Math.max(0,Math.ceil((room.offered-Date.now())/1000))+' s':room.queued?'Queue #'+room.queued:'Spectator'}</p>
          {(room.offered || room.canSit) && <button className="spect-primary" onClick={()=>act('sit')}>Take seat</button>}
          {!room.canSit && <button className="spect-secondary" onClick={()=>act(room.queued?'cancel':'queue')}>{room.queued?'Leave queue':'Join queue'}</button>}</>}
        {!pokerRoom&&!blackjackRoom&&clock}
        {legal && hand && <PokerDecision hand={hand} seat={room.seat} stack={own?.chips??0} potLimit={room.rule==='omaha'} amount={amount} setAmount={setAmount} move={(kind,to)=>void act('move',{move:{kind,to}})}/>}
        {!blackjackRoom && room.state && 'turn' in room.state && active && <p role="status">{room.state.turn===room.seat?'Your turn':'Turn · '+(room.seats[room.state.turn!]?.name??'')}</p>}
        {own?.leaving && room.game==='mahjong' && <p>Finish your turns. Your seat will be released after this hand.</p>}
        {owner && hand?.result && <>{reset ? <><p>Reset all stacks and blinds for a new match?</p><button className="spect-primary" onClick={()=>{setReset(false);void act('newMatch')}}>Reset match</button><button className="spect-secondary" onClick={()=>setReset(false)}>Cancel</button></>:<button className="spect-secondary" onClick={()=>setReset(true)}>New match…</button>}</>}
        {timer && room.game!=='roulette' && <p>{room.phase==='round'?'You can register for the next round.':'Waiting for the owner to start a round.'}</p>}
        {timer && room.game!=='roulette' && owner && room.phase!=='round' && <button className="spect-primary" onClick={()=>act('startTimed')}>{room.phase==='lobby'?'Start round':'Start next round'}</button>}
        {error && !blackjackRoom && <p role="alert">{error}</p>}
      </fieldset>
  const invitation=invite&&<>
    <label className="network-invite">Invitation link<input aria-label="Invitation link" readOnly value={invite} onFocus={e=>e.target.select()}/></label>
    <button className="spect-secondary" onClick={async()=>{try{await navigator.clipboard.writeText(invite);setCopied(true)}catch{setError('Select and copy the invitation link.')}}}>{copied?'Copied':'Copy link'}</button>
  </>
  const roomActions=<>
    {table && room.role==='player' && <button className="spect-secondary" disabled={controlsPaused||own?.leaving} onClick={()=>act('release')}>{active?'Watch after hand':'Release seat and watch'}</button>}
    {owner?(confirmClose?<><p>End this session for everyone? An unfinished round will be discarded.</p><button className="spect-primary" disabled={controlsPaused} onClick={()=>act('close')}>End session for everyone</button><button className="spect-secondary" disabled={controlsPaused} onClick={()=>setConfirmClose(false)}>Keep playing</button></>:<button className="spect-secondary" disabled={controlsPaused} onClick={()=>room.phase==='round'?setConfirmClose(true):void act('close')}>Close room</button>):<button className="spect-secondary" disabled={controlsPaused||own?.leaving} onClick={()=>act('leave')}>{active&&own?'Leave after hand':'Leave room'}</button>}
  </>
  const tableTools=<div className="spect-panel-body">
    {invitation}
    {!pokerRoom&&<><div aria-label="Reactions">{['♥','👏','✨','👍'].map(symbol=><button key={symbol} disabled={controlsPaused} className="spect-secondary" onClick={()=>act('react',{symbol})}>{symbol}</button>)}</div>
    <div aria-live="polite">{room.reactions.slice(-3).map(r=><span key={r.id}>{r.name} {r.symbol}</span>)}</div></>}
    <details><summary>Room chat</summary><ol>{room.messages.slice(-10).map(m=><li key={m.id}><b>{m.name}</b> {m.text}</li>)}</ol>
      <form onSubmit={e=>{e.preventDefault();if(message.trim()){void act('message',{text:message});setMessage('')}}}><label>Message<input value={message} maxLength={200} onChange={e=>setMessage(e.target.value)}/></label><button className="spect-secondary" disabled={controlsPaused||!message.trim()}>Send</button></form></details>
    {roomActions}
  </div>
  const sessionProgressBody=<div className="spect-panel-body">
          <p>{multiplayerDice?'Общий бросок. Каждая ставка меняет только счёт этого стола.':multiplayerMines?'У каждого своё поле. Очки считаются отдельно.':matchRules[room.game]}</p>
          <strong aria-label="Completed rounds">{room.session.completed} completed {room.game==='poker'?(room.session.completed===1?'hand':'hands'):(room.session.completed===1?'round':'rounds')}</strong>
          {room.session.scores.length>0&&<ol>{room.session.scores.map((entry,i)=><li key={entry.name+i}><span>{entry.name}</span><b>{entry.score} {room.session.unit}</b></li>)}</ol>}
        </div>
  const rouletteHud=integratedRoom&&(!multiplayerMines||multiplayerMines.personal)?<RouletteHud completed={room.session.completed}
    progress={sessionProgressBody}/>:undefined
  const rouletteVoice=integratedRoom&&!visitor?<PokerLines character={character}
    lines={owner||((multiplayerDice||multiplayerMines)&&room.seat>=0)||(room.state?.kind==='roulette'&&(room.state.current||room.state.next))?lines:[]}
    disabled={controlsPaused} onSay={text=>void act('message',{text,line:true})} onReact={symbol=>void act('react',{symbol})}/>:null
  const rouletteSettings=<>{invitation}{roomActions}</>
  const rouletteNotice=integratedRoom?(visitor||(multiplayerDice||multiplayerMines)&&spectator&&room.canSit?controls:error?<p className="roulette-room-error" role="alert">{error}</p>:undefined):undefined
  const blackjackTools=blackjackRoom&&!visitor?<TableTools watchers={room.watchers} players={room.players} capacity={room.capacity} onDismiss={()=>setCopied(false)}>
    <div className="spect-panel-body">{invitation??<p>Приглашение доступно хозяину комнаты.</p>}</div>
  </TableTools>:null
  const blackjackVoice=blackjackRoom&&!visitor?<PokerLines character={character} lines={active&&room.seat>=0?lines:[]} disabled={controlsPaused}
    onSay={text=>void act('message',{text,line:true})} onReact={symbol=>void act('react',{symbol})}/>:null
  return <section className="spect-page" data-hosted-poker={room.game==='poker'?id:undefined} data-playable-room={room.game} aria-labelledby="spect-title">
    <header className="spect-titlebar"><div><Spade/><div><h1 id="spect-title">{room.name}</h1><p>{game} · {rule?.short} {room.host}{room.visibility==='private'?' · Invite only':''}</p></div></div><b>{room.role.toUpperCase()}</b></header>
    <RoomNav game={game} rule={rule} role={room.role}/>
    {offline && <div className="network-reconnect-notice"><span role="status"><b>Connection interrupted. Reconnecting…</b> {active?'The turn timer keeps running on the server.':'Your last view stays visible.'}</span><button className="spect-secondary" onClick={()=>retry.current()}>Retry now</button></div>}
    <div className="spect-grid"><div className={pokerRoom?"spect-room-view network-poker-layout":blackjackRoom?"spect-room-view network-bj-layout":rouletteRoom?"spect-room-view network-roulette-layout":diceRoom?"spect-room-view network-dice-layout":slotsRoom?"spect-room-view network-slots-layout":minesRoom?"spect-room-view network-mines-layout":"spect-room-view"}>
      {room.game!=='poker'?<GameBoard room={room} busy={controlsPaused} controls={blackjackRoom?controls:undefined} voice={integratedRoom?rouletteVoice:blackjackVoice} clock={blackjackRoom?blackjackClock:undefined} controlError={blackjackRoom?error:undefined} startTimed={rouletteRoom?()=>void act('startTimed'):undefined} roomHud={rouletteHud} roomNotice={rouletteNotice} play={body=>void act('play',body)}/>:<section className="spect-stage network-poker-screen spect-poker spect-table-poker poker-classic poker-focus-table poker-symmetric-table" data-poker-seats={room.capacity}><div className="poker-playfield">
        <div className="spect-stage-top"><strong className="spect-tag">{hand?'Hand '+room.serial:'Lobby'}</strong>{visitor&&<span className="spect-tag"><Users size={14}/>{room.players} / {room.capacity}</span>}</div>
        {hand?.result && matchWinner!==null?<PokerResult key={room.serial} animate={played.current===room.serial} poker={{result:hand.result,cards:hand.shownCards}} cards={hand.board} players={dealtPlayers} underlay={felt}
          champion={{seat:matchWinner,hands:room.serial,chips:hand.matchWinnerChips??0}}/>:felt}
        {!visitor&&<PokerLines character={character} lines={active&&hand?.ownCards.length?lines:[]} disabled={controlsPaused}
          onSay={text=>void act('message',{text})} onReact={symbol=>void act('react',{symbol})}/>}
        {special && <GameSpecial event={special}/>}
        {!visitor && <ReactionFlights reactions={room.reactions} announce/>}
      </div><section className="poker-dock" aria-label="Управление покером" data-live={active} data-your-turn={!!legal}>{controls}</section>
      {!visitor&&<TableTools watchers={room.watchers} players={room.players} capacity={room.capacity} onDismiss={resetTableTools}>{tableTools}</TableTools>}
      </section>}
      {integratedRoom?(!visitor&&<BlackjackRoomSidebar room={room} settings={rouletteSettings} tableTools={null}
        confirming={confirmClose} paused={controlsPaused} send={text=>act('message',{text})}/>):blackjackRoom?!visitor&&<BlackjackRoomSidebar room={room} settings={roomActions} tableTools={blackjackTools} confirming={confirmClose} paused={controlsPaused} send={text=>act('message',{text})}/>:<aside className="spect-side">{!pokerRoom&&<section className="spect-panel"><h2><Spade size={15}/> {room.phase==='result'?'Result':room.phase==='lobby'?'Lobby':'Actions'}</h2>{controls}</section>}
      <section className="spect-panel network-match-sheet" aria-label="Session progress"><h2><Star size={15}/> Session progress</h2>
        {sessionProgressBody}</section>
      {hand && <PokerJournalEntries events={hand.journal} round={room.serial} players={dealtPlayers} seat={room.seat}/>}
      {!pokerRoom && !visitor && <section className="spect-panel"><h2><Users size={15}/> Table · {room.watchers} watching</h2>{tableTools}</section>}</aside>}
    </div></div>
  </section>
}
