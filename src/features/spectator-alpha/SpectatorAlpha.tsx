import { GameSpecial, gameSpecialArt, useGameSpecial } from './GameSpecial'
import { soloSpecial } from './gameSpecialEvents'
import {pokerSessionPath, sessionLimit, usePokerSessions} from './PokerSessions'
import {PlayableSessionsContext,type PlayableSession} from '../session-alpha/PlayableSessions'
import {defaultPokerSetup, type PokerRoomSetup} from './pokerRoom'
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { CircleDot, Dice5, Gem, Heart, Radio, Ticket } from 'lucide-react'
import { hostedTableConfig, tableCapacity, HostedTable, isHostedTable, type TableHost } from './HostedTable'
import {useNetworkRooms,roomPath} from '../network-rooms/client'
import { useRoomHistoryVisit } from './RoomHistory'
import { isTimedRoom, timedRoomInfo, TimedRoom, useTimedRounds, type TimedId } from './TimedRoom'
import {dealMines,diceBand,diceLabels,rollDice,slotCombination,spinSlots,spinWheel,wheelPoints,type DicePick} from './practiceRules'
import {RoomReadout,type ReadoutRow} from './RoomReadout'
import { RoomNav } from './RoomNav'
import { RoomSurface, wheelMarks } from '../session-alpha/RoomSurfaces'
import './spectator-alpha.css'

const solo = {
  dice:{game:'Dice',Icon:Dice5},slots:{game:'Slots',Icon:Ticket},
  mines:{game:'Mines',Icon:Gem},'wheel-of-fortune':{game:'Wheel of Fortune',Icon:CircleDot},
} as const
export type SoloId = keyof typeof solo
export const hostGameOptions = [{id:'dice', label:'Dice'}, {id:'slots', label:'Slots'}, {id:'mines', label:'Mines'}, {id:'wheel-of-fortune', label:'Wheel of Fortune'}, {id:'poker', label:'Poker'}, {id:'blackjack', label:'Blackjack'}, {id:'mahjong', label:'Mahjong'}] as const
export type HostGameId = typeof hostGameOptions[number]['id']
function WheelBoard({round,selected}: {round:number;selected?:number}) {
  return <div className="spect-wheel-board">
    <RoomSurface id="wheel-of-fortune" selected={selected} turns={round}/>
  </div>
}
type HostedRoom = {
  id: SoloId; instance:number; name: string; live: boolean; round: number; dice: readonly [number,number] | null
  board: number; opened: number[]; hit: number | null; mines?:number[];
  dicePick?:DicePick; symbols?:string[]; sector?:number; score?:number; history?:ReadoutRow[]; bestMines?:number
}
type HostRoom=HostedRoom|TableHost
const hostedPath = (id: HostGameId) => '/rooms/host/' + id
function useWatchState() {
  const {directory}=useNetworkRooms()
  const [hostedRooms,setHostedRooms]=useState<Partial<Record<HostGameId,HostRoom>>>({})
  const [watchTabs,setWatchTabs]=useState<TimedId[]>([])
  const liveRooms=Object.values(hostedRooms).filter((room):room is HostRoom=>Boolean(room?.live))
  const playable:PlayableSession[]=[
    ...(directory?.rooms.filter(r=>r.joined).map(r=>({id:r.game,name:r.name,target:roomPath(r.id),note:r.yourTurn?'Твой ход':r.phase,urgent:r.yourTurn}))??[]),
    ...liveRooms.map(room=>({id:room.id,name:room.name,target:hostedPath(room.id),
      note:'phase' in room && room.phase==='result'?'Итоги':('phase' in room ? room.phase==='round' : room.round>0)?'В игре':'Готово к старту'})),
    ...watchTabs.map(id=>({id,name:timedRoomInfo[id].name,target:'/rooms/practice/'+id,note:'Общие раунды'})),
  ]
  function updateHost(id:HostGameId,fn:(room:HostRoom|null)=>HostRoom|null) {
    setHostedRooms(all=>{
      const previous=all[id]??null
      const next=fn(previous)
      return next===previous ? all : {...all,[id]:next??undefined}
    })
  }
  const hostSerial = useRef(0)
  const timed = useTimedRounds()
  return { timed, hostedRooms, liveRooms, updateHost, hostSerial, playable, watchTabs, setWatchTabs }
}
const WatchContext = createContext<ReturnType<typeof useWatchState> | null>(null)
export function WatchProvider({ children }: { children: ReactNode }) {
  const model = useWatchState()
  return <WatchContext.Provider value={model}><PlayableSessionsContext.Provider value={model.playable}>{children}</PlayableSessionsContext.Provider></WatchContext.Provider>
}
function useRoomWatch() {
  const model = useContext(WatchContext)
  if (!model) throw new Error('WatchProvider is required')
  return model
}
export function useRoomEntry() {
  const {hostedRooms,liveRooms,updateHost,hostSerial,playable} = useRoomWatch()
  const navigate = useNavigate()
  const pokerSessions=usePokerSessions()
  const extra=playable.length
  const full=pokerSessions.rooms.length+extra>=sessionLimit
  return {
    pokerRooms:pokerSessions.rooms,
    pokerFull:full,
    full,
    resumePoker(instance:number) { navigate(pokerSessionPath(instance)) },
    hosted:liveRooms,
    hostSeats(room:HostRoom) {
      return 'phase' in room ? `${room.id==='mahjong'?4:room.guests+1+(room.pokerSetup?.bots.length??0)} / ${tableCapacity(room)}` : '1 / 1'
    },
    resumeHost(room:HostRoom) { if(room.live) navigate(hostedPath(room.id)) },
    createHostedRoom(id: HostGameId, rawName: string, pokerSetup:PokerRoomSetup = defaultPokerSetup) {
      const name = rawName.trim().slice(0,32)
      if (name.length < 2) return
      if (id==='poker') {
        const instance = pokerSessions.create(name,pokerSetup,extra)
        if(instance!==null) navigate(pokerSessionPath(instance))
        return
      }
      if (hostedRooms[id]?.live) {
        navigate(hostedPath(id))
        return
      }
      if(full) return
      const instance = ++hostSerial.current
      updateHost(id,current=>current?.live ? current : isHostedTable(id) ? {id,instance,name,live:true,phase:'waiting',hand:0,guests:0,ready:0,leaving:false} : {id,instance,name,live:true,round:0,dice:null,board:0,opened:[],hit:null})
      navigate(hostedPath(id))
    },
  }
}
export function WatchRoomPage() {
  const { id } = useParams()
  const {timed,watchTabs,setWatchTabs,playable}=useRoomWatch()
  const poker=usePokerSessions()
  const leave=useNavigate()
  const closingTimed=useRef<TimedId|null>(null)
  const timedId=id && isTimedRoom(id)?id:null
  const pinned=timedId!==null && watchTabs.includes(timedId)
  const canPin=playable.length+poker.rooms.length<sessionLimit
  useEffect(()=>{
    if(timedId && timedId!==closingTimed.current && canPin && !pinned) setWatchTabs(all=>all.includes(timedId)?all:[...all,timedId])
  },[timedId,canPin,pinned,setWatchTabs])
  if(!timedId || (!canPin && !pinned))return <Navigate to="/rooms/practice" replace/>
  const room=timedRoomInfo[timedId]
  return <section className="spect-page" data-playable-room={timedId}>
    <header className="spect-titlebar"><h1>{room.game} · Local practice</h1></header><RoomNav game={room.game} role="Тренировка"/>
    <div className="spect-grid"><div className="spect-room-view"><TimedRoom key={timedId} id={timedId} model={timed} pinned={pinned} onClose={()=>{closingTimed.current=timedId;timed.leave(timedId);leave('/rooms/practice');setWatchTabs(all=>all.filter(t=>t!==timedId))}}/></div></div>
  </section>
}

const diceSides = ['⚀','⚁','⚂','⚃','⚄','⚅'] as const
const mineCount = 3
const soloSpecialDelay:Record<SoloId,number>={dice:350,slots:440,mines:240,'wheel-of-fortune':440}

export function HostedRoomPage() {
  const {id,instance} = useParams()
  const {hostedRooms,updateHost}=useRoomWatch()
  const pokerSessions=usePokerSessions()
  const pokerRoom=id==='poker' ? pokerSessions.rooms.find(room=>String(room.instance)===instance) : null
  const room=id==='poker' ? pokerRoom : !instance && id && Object.hasOwn(hostedRooms,id) ? hostedRooms[id as HostGameId]??null : null
  useRoomHistoryVisit(room?.live ?
    {id:room.id,key:room.id==='poker' ? `host:poker:${room.instance}` : `host:${room.instance}`,name:room.name,game:'phase' in room ? hostedTableConfig[room.id].label : solo[room.id].game,role:'Host'} : null)
  if(id==='poker' && !instance && pokerSessions.rooms.length) return <Navigate to={pokerSessionPath(pokerSessions.rooms[0].instance)} replace/>
  if(!room) return <Navigate to={id==='poker' ? '/rooms?tab=mine' : '/rooms'} replace/>
  if(pokerRoom) return <HostedTable key={'poker:'+pokerRoom.instance} room={pokerRoom} update={action=>pokerSessions.update(pokerRoom.instance,action)}/>
  return 'phase' in room
    ? <HostedTable key={room.instance} room={room} update={action=>updateHost(room.id,current=>current && 'phase' in current && current.instance===room.instance ? action(current) : current)}/>
    : <HostedSoloPage key={room.instance} room={room}/>
}

function HostedSoloPage({room}: {room: HostedRoom}) {
  const {updateHost} = useRoomWatch()
  const lock = useRef(0)
  const ended = useRef<HTMLDivElement>(null)
  const [tileFocus,setTileFocus] = useState(0)
  const [guess,setGuess] = useState<DicePick>(room.dicePick ?? 'over')
  useEffect(() => { if (!room.live) ended.current?.focus() }, [room.live])
  const info = solo[room.id]
  const streamEnded = !room.live
  const fieldEnded = room.hit !== null || room.opened.length === 25-mineCount
  const currentReels=room.symbols ?? ['·','·','·']
  const combo=slotCombination(currentReels)
  const special=useGameSpecial(`${room.id}:${room.instance}:${room.board}:${room.round}`,
    soloSpecial({...room,safeCells:25-mineCount}),gameSpecialArt(room.id),room.live,soloSpecialDelay[room.id])
  const logHeader={dice:'История бросков',slots:'История вращений',mines:'История полей','wheel-of-fortune':'История секторов'}[room.id]
  function history(current:HostedRoom,entry:ReadoutRow){return [entry,...(current.history??[])].slice(0,5)}

  function play(tile?: number) {
    if (!room?.live || performance.now() < lock.current) return
    if (room.id === 'mines' && (tile === undefined || fieldEnded || room.opened.includes(tile))) return
    lock.current = performance.now()+(room.id==='mines' ? 100 : 220)
    const dice=room.id==='dice'?rollDice():null
    const symbols=room.id==='slots'?spinSlots():undefined
    const sector=room.id==='wheel-of-fortune'?spinWheel():undefined
    const mines=room.id==='mines' && tile!==undefined && !room.mines ? dealMines(tile,mineCount) : undefined
    updateHost(room.id,current=>{
      if(!current?.live || 'phase' in current || current.id!==room.id || current.instance!==room.instance) return current
      const round=current.round+1
      const score=current.score ?? 0
      if(dice) {
        const sum=dice[0]+dice[1], good=diceBand(sum)===guess
        return {...current,round,dice,dicePick:guess,score:score+Number(good),
          history:history(current,{round,summary:diceLabels[guess],value:String(sum),kind:good?'good':'bad'})}
      }
      if(symbols) {
        const points=slotCombination(symbols)
        return {...current,round,symbols,score:score+points,
          history:history(current,{round,summary:symbols.join(' · '),value:`+${points} очк.`,kind:points?'good':undefined})}
      }
      if(sector!==undefined) return {...current,round,sector,score:score+wheelPoints[sector],
        history:history(current,{round,summary:`Сектор ${wheelMarks[sector]}`,value:`+${wheelPoints[sector]} очк.`,kind:'good'})}
      if(current.id!=='mines' || tile===undefined || current.hit!==null || current.opened.includes(tile) || current.opened.length===25-mineCount) return current
      const hidden=current.mines ?? mines
      if(!hidden) return current
      const hit=hidden.includes(tile),opened=hit?current.opened:[...current.opened,tile]
      const done=hit || opened.length===25-mineCount
      return {...current,mines:hidden,round,opened,hit:hit?tile:null,bestMines:Math.max(current.bestMines??0,opened.length),
        history:done ? history(current,{round:current.board+1,summary:hit?'Найдена мина':'Поле очищено',value:`${opened.length} / 22`,kind:hit?'bad':'good'}) : current.history}
    })
  }
  function renewField() {
    setTileFocus(0)
    updateHost(room.id,current => current?.live && current.id==='mines' ? {...current,board:current.board+1,opened:[],hit:null,mines:undefined} : current)
    requestAnimationFrame(() => document.getElementById('host-mine-cell-0')?.focus())
  }
  function finish() {
    updateHost(room.id,current => current ? {...current,live:false} : null)
  }
  const result = room.id==='dice'
    ? room.dice && room.dicePick ? `${room.dice.join(' + ')} = ${room.dice[0]+room.dice[1]} · ${diceBand(room.dice[0]+room.dice[1])===room.dicePick?'Прогноз верный':'Прогноз не сбылся'}` : 'Выбери прогноз на сумму двух кубиков.'
    : room.id==='slots'
      ? room.round ? combo===3?'Три одинаковых · +3 очка':combo===2?'Пара · +2 очка':'Нет совпадения' : 'Пара — 2 очка, три одинаковых — 3.'
      : room.id==='wheel-of-fortune'
        ? room.sector!==undefined ? `Сектор ${wheelMarks[room.sector]} · +${wheelPoints[room.sector]} очк.` : 'Колесо готово к вращению'
        : room.hit!==null ? 'Мина! Поле завершено.' : fieldEnded ? 'Все безопасные клетки открыты.' : `Открыто: ${room.opened.length} / ${25-mineCount} · Мин: ${mineCount}`
  return <section className="spect-page" data-playable-room={room.live?room.id:undefined} aria-labelledby="spect-title">
    <header className="spect-titlebar"><div><info.Icon size={22}/><div><h1 id="spect-title">{room.name}</h1><p>{info.game} · Твоя локальная комната</p></div></div><b>ХОЗЯИН</b></header>
    <RoomNav game={info.game} role="Хозяин"/>
    <div className="spect-grid"><div className="spect-room-view">
      <section className={`spect-stage room-solo-preview spect-${room.id}`} aria-label={`Твой эфир ${info.game}`}>
        <div className="spect-stage-top"><span className="spect-tag"><Radio size={14}/>{streamEnded ? 'ЭФИР ЗАВЕРШЁН' : 'ТРЕНИРОВКА'}</span></div>
        {!streamEnded ? <div className={`spect-dice-content spect-host-table spect-host-${room.id}`}>
          <span className="spect-stage-label">{room.id==='dice' ? room.dice ? `DICE • БРОСОК ${room.round}` : 'DICE • ТВОЙ ХОД' : room.id==='slots' ? `SLOTS • ВРАЩЕНИЕ ${room.round}` : room.id==='wheel-of-fortune' ? `WHEEL • ВРАЩЕНИЕ ${room.round}` : `MINES • ПОЛЕ ${room.board+1}`}</span>
          {room.id==='dice' && <>
            <div className="spect-cubes" key={room.round} role="img" aria-label={room.dice ? `Выпало ${room.dice.join(' и ')}` : 'Кубики готовы к броску'}>{(room.dice ?? [1,1]).map((value,i)=><span key={i} aria-hidden="true">{diceSides[value-1]}</span>)}</div>
            {room.dicePick && <small className="spect-previous-pick">Прошлый прогноз: {diceLabels[room.dicePick]}</small>}
            <div className="dice-predictions" role="group" aria-label="Прогноз суммы">
              {(Object.keys(diceLabels) as DicePick[]).map(pick=><button key={pick} type="button" className="spect-secondary" aria-pressed={guess===pick} onClick={()=>setGuess(pick)}>{diceLabels[pick]}</button>)}
            </div>
            <button type="button" className="spect-primary" onClick={()=>play()}><Dice5 size={17}/> Бросить кубики</button>
          </>}
          {room.id==='slots' && <>
            <div className="spect-reels" key={room.round} role="img" aria-label={`Барабаны: ${currentReels.join(' ')}`}>{currentReels.map((symbol,i)=><span key={i} aria-hidden="true" data-match={combo>0 && currentReels.filter(value=>value===symbol).length>1}>{symbol}</span>)}</div>
            <button type="button" className="spect-primary" onClick={()=>play()}><Ticket size={17}/> Крутить барабаны</button>
          </>}
          {room.id==='wheel-of-fortune' && <>
            <WheelBoard round={room.round} selected={room.sector}/>
            <div className="spect-wheel-result-key" aria-label="Очки за сектор">
              {wheelMarks.map((mark,index)=><span key={mark} data-active={room.sector===index}>{mark} {wheelPoints[index]}</span>)}
            </div>
            <button type="button" className="spect-primary" onClick={()=>play()}><CircleDot size={17}/> Повернуть колесо</button>
          </>}
          {room.id==='mines' && <>
            <div className="spect-mines-progress"><span>Мин: {mineCount}</span><span>Безопасных осталось: {25-mineCount-room.opened.length}</span></div>
            <div className="spect-mines-grid" role="group" aria-label="Поле Mines, 25 клеток" onKeyDown={event=>{
              const at = Number((event.target as HTMLElement).dataset.tile)
              if (!Number.isInteger(at)) return
              let next = at
              if (event.key==='ArrowRight' && at%5<4) next++
              else if (event.key==='ArrowLeft' && at%5>0) next--
              else if (event.key==='ArrowDown' && at<20) next+=5
              else if (event.key==='ArrowUp' && at>=5) next-=5
              else return
              event.preventDefault()
              setTileFocus(next)
              event.currentTarget.querySelector<HTMLButtonElement>(`[data-tile="${next}"]`)?.focus()
            }}>{Array.from({length:25},(_,i)=>{
              const open = room.opened.includes(i)
              const hit = room.hit === i
              const mine=hit || fieldEnded && Boolean(room.mines?.includes(i))
              return <button id={'host-mine-cell-'+i} key={i} type="button" data-tile={i} data-open={open} data-hit={mine} tabIndex={i===tileFocus ? 0 : -1}
                aria-label={`Клетка ${i+1}${mine ? ', мина' : open ? ', открыта' : ''}`}
                aria-disabled={fieldEnded||open} onFocus={()=>setTileFocus(i)} onClick={()=>play(i)}>{mine ? '✹' : open ? '◆' : ''}</button>
            })}</div>
            {!room.opened.length && !fieldEnded && <small className="spect-first-safe">Первая клетка безопасна</small>}
            {fieldEnded && <button type="button" className="spect-primary" onClick={renewField}>Новое поле</button>}
          </>}
          <span className="spect-host-result" role="status">{result}</span>
        </div> : <div className="spect-finish" ref={ended} tabIndex={-1}><Heart size={30}/><strong>Эфир завершён</strong><small>Твоя комната закрыта. Зрители не могут занять твоё место.</small><Link className="spect-secondary" to="/rooms">Вернуться к комнатам</Link></div>}
        {special && <GameSpecial event={special}/>}
      </section>
      <div className="spect-side">
        {room.live && <RoomReadout title={logHeader} rows={room.history??[]} empty="Здесь появятся итоги игры." close={finish}>
          {room.id==='mines' ? <p className="practice-score">Лучшее поле: <b>{room.bestMines??0} / 22</b></p> : <p className="practice-score">{room.id==='dice'?'Верные прогнозы':'Очки'}: <b>{room.score ?? 0}</b></p>}
        </RoomReadout>}
      </div>
    </div></div>
    <footer className="spect-foot"><span>Локальная тренировка</span><span>✦ Caze.exe Labs</span></footer>
  </section>
}
