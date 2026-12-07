import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { ArrowRight, CircleDot, Clock3, Dice5, Eye, Gem, Heart, ListOrdered, Radio, Spade, Star, Ticket, Users } from 'lucide-react'
import { hostedTableConfig, HostedTable, isHostedTable, type TableHost } from './HostedTable'
import { MahjongDiscards } from './MahjongDiscards'
import { useRoomHistoryVisit } from './RoomHistory'
import { isTimedRoom, timedRoomInfo, TimedRoom, useTimedRounds, type TimedId } from './TimedRoom'
import { RoomNav } from './RoomNav'
import { RoomSurface, wheelMarks } from '../session-alpha/RoomSurfaces'
import './spectator-alpha.css'

const assets = '/assets/desktop-art/'
const people = [
  { name: 'VelvetRose', avatar: 'velvetrose' }, { name: 'BearDude', avatar: 'beardude' },
  { name: 'LotusFox', avatar: 'lotusfox' }, { name: 'CherryFox', avatar: 'cherryfox' },
  { name: 'RazeWolf', avatar: 'rank1' }, { name: 'VexRogue', avatar: 'vexrogue' },
]
const emojis = [{ icon: '♥', label: 'Сердце' }, { icon: '✦', label: 'Звезда' }, { icon: '🔥', label: 'Огонь' }, { icon: '👏', label: 'Аплодисменты' }]
const diceRolls = [[3,5], [6,4], [2,3], [4,6], [1,5], [5,2]]
const solo = {
  dice: { name: 'Dice & Chill', game: 'Dice', host: 'VexRogue', avatar: 'vexrogue', viewers: 4, step: 'Следующий бросок', Icon: Dice5 },
  slots: { name: 'Slots Together', game: 'Slots', host: 'CherryFox', avatar: 'cherryfox', viewers: 5, step: 'Следующее вращение', Icon: Ticket },
  mines: { name: 'Mines Expedition', game: 'Mines', host: 'CherryFox', avatar: 'cherryfox', viewers: 3, step: 'Открыть следующую клетку', Icon: Gem },
  'wheel-of-fortune': { name: 'The Grand Wheel', game: 'Wheel of Fortune', host: 'VelvetRose', avatar: 'velvetrose', viewers: 5, step: 'Следующее вращение', Icon: CircleDot },
} as const
export type SoloId = keyof typeof solo
export const hostGameOptions = [{id:'dice', label:'Dice'}, {id:'slots', label:'Slots'}, {id:'mines', label:'Mines'}, {id:'wheel-of-fortune', label:'Wheel of Fortune'}, {id:'poker', label:'Poker'}, {id:'blackjack', label:'Blackjack'}, {id:'mahjong', label:'Mahjong'}] as const
export type HostGameId = typeof hostGameOptions[number]['id']
type SoloState = { round: number; closed: boolean; count: number }
const wheelOrder = [2,6,0,5,3,7,1,4] as const
const wheelSegment = (round: number) => round > 0 ? wheelOrder[(round - 1) % wheelOrder.length] : undefined
function WheelBoard({round}: {round:number}) {
  const selected = wheelSegment(round)
  return <div className="spect-wheel-board">
    <RoomSurface id="wheel-of-fortune" selected={selected} turns={round}/>
  </div>
}
const newStream = (): SoloState => ({round:0, closed:false, count:0})
const reels = [['7','★','♥'], ['♥','7','★'], ['★','★','♥'], ['7','★','7']]
const publicTiles = [7,11,13,16,5,21] // Only cells opened by the demo host.
const multiplayer = {
  poker: {name:'Late Night Poker', game:'Poker', Icon:Spade, players:people,
    watch:'Зрители видят только общие карты. Закрытые карты игроков не показываются.'},
  mahjong: {name:'Mahjong Practice', game:'Mahjong', Icon:Gem,
    players:[people[2], people[0], people[1], people[5]],
    watch:'Зрители видят только сброшенные кости. Закрытые руки игроков не показываются.'},
  'poker-lounge': {name:'Poker Lounge', game:'Poker', Icon:Spade, players:[people[1],people[0],people[2],people[3],people[4],people[5]],
    watch:'Зрители видят только общие карты. Закрытые карты игроков не показываются.'},
  blackjack: {name:'Blackjack Club', game:'Blackjack', Icon:Spade, players:[people[2],people[1],people[0],people[4],people[5],people[3]],
    watch:'Зрителям видны открытые карты дилера. Место за столом доступно между раздачами.'},
} as const
type MatchId = keyof typeof multiplayer

function Avatar({ avatar }: { avatar: string }) {
  return <img className="spect-avatar" alt="" src={assets + avatar + '.jpg'}/>
}

type Flight = {id:number; icon:string; lane:number}
function ReactionLayer({items}: {items: Flight[]}) {
  return <div className="spect-floats" aria-hidden="true">{items.map(r => <span key={r.id} style={{'--lane': r.lane} as CSSProperties}>{r.icon}</span>)}</div>
}
function useFlights() {
  const [items,setItems] = useState<Flight[]>([])
  const serial = useRef(0)
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach(timer => window.clearTimeout(timer)), [])
  return {
    items,
    clear: () => setItems([]),
    send(icon: string) {
      const id = ++serial.current
      setItems(prev => [...prev.slice(-7),{id,icon,lane:id%4}])
      const timer = window.setTimeout(() => {
        setItems(prev => prev.filter(item => item.id !== id))
        timers.current = timers.current.filter(t => t !== timer)
      },1120)
      timers.current.push(timer)
    },
  }
}
function SoloRoom({id}: {id: SoloId}) {
  const {streams, setStreams} = useRoomWatch()
  const {round, closed, count} = streams[id]
  const room = solo[id]
  const flights = useFlights()
  const nextAt = useRef(0)
  function update(change: (state: SoloState) => SoloState) {
    setStreams(all => ({...all, [id]:change(all[id])}))
  }
  function react(icon: string) {
    if (closed || performance.now() < nextAt.current) return
    nextAt.current = performance.now() + 120
    update(current => current.closed ? current : {...current, count: current.count + 1})
    flights.send(icon)
  }
  const pips = diceRolls[round % diceRolls.length]
  return <>
    <section className={`spect-stage spect-${id}`} aria-label={`Эфир ${room.game}`}>
      <div className="spect-stage-top"><span className="spect-tag"><Radio size={14}/>{closed ? 'ЭФИР ЗАВЕРШЁН' : 'В ЭФИРЕ'}</span><span className="spect-tag"><Eye size={14}/>{closed ? 0 : room.viewers} {closed || room.viewers > 4 ? 'зрителей' : 'зрителя'}</span></div>
      {closed ? <div className="spect-finish"><Heart size={30}/><strong>Эфир завершён</strong><small>Хозяин вышел. Игровое место не передаётся.</small></div> :
        <div className={`spect-dice-content spect-solo-content-${id}`}>
          <span className="spect-stage-label">{room.name.toUpperCase()} • {id === 'mines' ? `ОТКРЫТО: ${(round%publicTiles.length)+1}` : `РАУНД ${round+1}`}</span>
          {id === 'dice' ? <div className="spect-cubes" key={round} aria-label={`Выпало ${pips.join(' и ')}`}>{pips.map((value,i) => <span aria-hidden="true" key={i}>{['⚀','⚁','⚂','⚃','⚄','⚅'][value-1]}</span>)}</div>
            : id === 'slots' ? <div className="spect-reels" key={round} aria-label={`Барабаны: ${reels[round%reels.length].join(' ')}`}>{reels[round%reels.length].map((symbol,i)=><span key={i} aria-hidden="true">{symbol}</span>)}</div>
            : id === 'wheel-of-fortune' ? <><WheelBoard round={round}/><span className="spect-host-result" role="status">{round > 0 ? `Отмечен сектор: ${wheelMarks[wheelSegment(round)!]}` : 'Колесо готово к вращению'}</span></>
            : <div className="spect-mines-grid" role="img" aria-label={`Поле: открыто ${(round%publicTiles.length)+1} из 25 клеток`}>{Array.from({length:25},(_,i) => {
              const tile = publicTiles.indexOf(i)
              const opened = tile >= 0 && tile <= round%publicTiles.length
              return <span key={i} aria-hidden="true" data-open={opened} data-fresh={opened && tile===round%publicTiles.length}>{opened ? '◆' : ''}</span>
            })}</div>}
          <b>{id === 'dice' ? 'Ход' : 'Играет'} {room.host}</b>
        </div>}
      <ReactionLayer items={flights.items}/>
    </section>
    <div className="spect-side">
      <section className="spect-panel"><h2><Eye size={15}/> Место зрителя</h2><div className="spect-panel-body">
        <div className="spect-person"><Avatar avatar={room.avatar}/><div><b>{room.host}</b><small>{closed ? 'Хозяин вышел' : 'Хозяин · 1 / 1 за столом'}</small></div></div>
        <p>Ты смотришь эфир. Между раундами место остаётся у хозяина.</p>
        <div className="spect-reactions">{emojis.map(e => <button key={e.label} type="button" aria-label={e.label} disabled={closed} onClick={() => react(e.icon)}>{e.icon}</button>)}</div>
        <small>Реакций от тебя: <b>{count}</b></small>
      </div></section>
      <section className="spect-panel"><h2>Пульт демо</h2><div className="spect-panel-body spect-tools">
        <button type="button" className="spect-secondary" disabled={closed} onClick={() => update(current => current.closed ? current : {...current, round:current.round+1})}>{room.step}</button>
        {closed ? <button type="button" className="spect-secondary" onClick={() => update(newStream)}>Перезапустить эфир</button> :
          <button type="button" className="spect-secondary" onClick={() => {update(current => ({...current,closed:true}));flights.clear()}}>Хозяин выходит</button>}
      </div></section>
    </div>
  </>
}

type Queue = 'watch' | 'waiting' | 'offer' | 'seated' | 'passed'
type TableState = { phase: 'round' | 'break'; queue: Queue; leave: boolean; vacant: boolean; next: boolean; expiry: number; hand: number }
type HostedRoom = {
  id: SoloId; instance:number; name: string; live: boolean; round: number; dice: readonly [number,number] | null
  board: number; opened: number[]; hit: number | null
}
const hostedPath = (id: HostGameId) => '/rooms/host/' + id
const tableInit: TableState = {phase:'round',queue:'watch',leave:false,vacant:false,next:false,expiry:0,hand:1}
function isSoloRoom(id: string): id is SoloId { return Object.prototype.hasOwnProperty.call(solo,id) }
function isMatchRoom(id: string): id is MatchId { return Object.prototype.hasOwnProperty.call(multiplayer,id) }
export function isWatchRoom(id: string): id is SoloId | MatchId | TimedId { return isMatchRoom(id) || isSoloRoom(id) || isTimedRoom(id) }
export function hostGameHint(id: HostGameId) {
  if (!isHostedTable(id)) return '1 player seat · 3 simulated spectators. Local demo.'
  const {capacity,minGuests} = hostedTableConfig[id]
  const readiness = minGuests===0 ? 'Try cards against the dealer; guests are optional.' : capacity===minGuests+1 ? 'Start when all seats are filled and ready.' : `Start with at least ${minGuests+1} players; all seated guests must be ready.`
  return `${capacity} seats · ${readiness} Local demo.`
}

function useMatchState() {
  const [s, set] = useState<TableState>(tableInit)
  const [now, setNow] = useState(0)
  const canOffer = s.phase === 'break' && s.vacant && s.queue === 'waiting'
  useEffect(() => {
    if (s.queue !== 'offer') return
    const tick = () => {
      const t = Date.now()
      setNow(t)
      if (t >= s.expiry) set(v => v.queue === 'offer' ? {...v, queue:'passed', next:true, vacant:false} : v)
    }
    const timer = window.setInterval(tick, 100)
    document.addEventListener('visibilitychange', tick)
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', tick) }
  }, [s.queue,s.expiry])
  useEffect(() => {
    if (!canOffer) return
    const t = Date.now()
    setNow(t)
    set(v => v.phase === 'break' && v.vacant && v.queue === 'waiting' ? {...v,queue:'offer',expiry:t+15000} : v)
  }, [canOffer])
  return { s, set, now, setNow, canOffer }
}
function useWatchState() {
  const [streams, setStreams] = useState<Record<SoloId,SoloState>>(() => ({dice:newStream(),slots:newStream(),mines:newStream(),'wheel-of-fortune':newStream()}))
  const [hostedRoom, setHostedRoom] = useState<HostedRoom | TableHost | null>(null)
  const hostSerial = useRef(0)
  const poker = useMatchState()
  const mahjong = useMatchState()
  const pokerLounge = useMatchState()
  const blackjack = useMatchState()
  const timed = useTimedRounds()
  return { streams, setStreams, matches:{poker,mahjong,'poker-lounge':pokerLounge,blackjack}, timed, hostedRoom, setHostedRoom, hostSerial }
}
const WatchContext = createContext<ReturnType<typeof useWatchState> | null>(null)
export function WatchProvider({ children }: { children: ReactNode }) {
  const model = useWatchState()
  return <WatchContext.Provider value={model}>{children}</WatchContext.Provider>
}
function useRoomWatch() {
  const model = useContext(WatchContext)
  if (!model) throw new Error('WatchProvider is required')
  return model
}
function canJoinTable(s: TableState) {
  return s.phase === 'break' && s.vacant && (s.queue === 'watch' || s.queue === 'passed')
}
export function useRoomEntry() {
  const {matches,streams,timed,hostedRoom,setHostedRoom,hostSerial} = useRoomWatch()
  const navigate = useNavigate()
  return {
    hosting: hostedRoom?.live ? hostedRoom : null,
    hostSeats: hostedRoom && 'phase' in hostedRoom ? `${hostedRoom.guests+1} / ${hostedTableConfig[hostedRoom.id].capacity}` : '1 / 1',
    resumeHost() { if (hostedRoom?.live) navigate(hostedPath(hostedRoom.id)) },
    createHostedRoom(id: HostGameId, rawName: string) {
      const name = rawName.trim().slice(0,32)
      if (name.length < 2) return
      if (hostedRoom?.live) {
        navigate(hostedPath(hostedRoom.id))
        return
      }
      const instance = ++hostSerial.current
      setHostedRoom(isHostedTable(id) ? {id,instance,name,live:true,phase:'waiting',hand:0,guests:0,ready:0,leaving:false} : {id,instance,name,live:true,round:0,dice:null,board:0,opened:[],hit:null})
      navigate(hostedPath(id))
    },
    entry(id: string) {
      if (isTimedRoom(id)) return {action:timed.hasCurrentOrUpcoming(id) ? 'Open' : 'Watch', seats:'—',status:'Timed rounds'}
      if (isSoloRoom(id)) return { action:'Watch', seats:streams[id].closed ? '0 / 1' : '1 / 1', status:streams[id].closed ? 'Ended' : 'Live' }
      if (isMatchRoom(id)) {
        const {s} = matches[id]
        const capacity = multiplayer[id].players.length
        return {action:s.queue === 'seated' ? 'Open' : canJoinTable(s) ? 'Join' : 'Watch',
          seats:`${capacity-Number(s.vacant)} / ${capacity}`,status:s.phase === 'round' ? 'In progress' : 'Between rounds'}
      }
      return null
    },
    enter(id: SoloId | MatchId | TimedId) {
      if (isMatchRoom(id)) matches[id].set(v => canJoinTable(v) ? {...v,queue:'seated',vacant:false} : v)
      navigate('/rooms/watch/' + id)
    },
  }
}
function MatchRoom({id}: {id: MatchId}) {
  const {s,set,now,setNow,canOffer} = useRoomWatch().matches[id]
  const game = multiplayer[id]
  const last = game.players.length-1
  const isPoker = game.game === 'Poker'
  const boardLabel = isPoker ? 'ОБЩИЕ КАРТЫ' : id === 'blackjack' ? 'КАРТЫ ДИЛЕРА' : 'СБРОШЕННЫЕ КОСТИ'
  const blackjackCards = s.hand % 2 ? ['J♣','7♦'] : ['9♠','K♦']
  const departing = game.players[last].name
  const inRound = s.phase === 'round'
  function finish() {set(v => v.phase === 'round' ? {...v, phase:'break', vacant:v.leave || v.vacant,
    queue:v.leave && v.queue==='seated' ? 'watch' : v.queue, leave:false} : v)}
  function leaveSeat() {set(v => v.queue === 'seated' ? v.phase === 'round'
    ? {...v,leave:true}
    : {...v,queue:'watch',vacant:true,leave:false} : v)}
  function free() {set(v => v.phase === 'round' ? {...v,leave:true} : {...v,vacant:true})}
  function accept() {set(v => v.queue === 'offer' && v.phase === 'break' && v.vacant ? Date.now() < v.expiry ? {...v,queue:'seated',vacant:false} : {...v,queue:'passed',next:true,vacant:false} : v)}
  const backfillStatus = s.queue === 'passed' ? 'Предложение ушло следующему зрителю. В демо Нова заняла место.' : ''
  return <>
    <section className={`spect-stage spect-poker spect-table-${id}`} aria-label={`Стол ${game.game}`}>
      <div className="spect-stage-top"><span className="spect-tag"><game.Icon size={14}/>{inRound ? 'РАУНД '+s.hand : 'ПЕРЕРЫВ'}</span><span className="spect-tag"><Users size={14}/>{game.players.length-Number(s.vacant)} / {game.players.length} мест</span></div>
      <div className="spect-table">
        <div className="spect-community">
          <span className="spect-stage-label">{boardLabel}</span>
          {isPoker ? <div className="spect-cards">{(inRound ? ['A♠','7♥','K♣'] : ['A♠','7♥','K♣','2♦','9♠']).map(c => <span key={c} data-red={/[♥♦]/.test(c)}>{c}</span>)}</div>
            : id === 'blackjack' ? <div className="spect-cards">{blackjackCards.slice(0,inRound ? 1 : 2).map(c => <span key={c} data-red={/[♥♦]/.test(c)}>{c}</span>)}{inRound && <span className="spect-bj-cover" role="img" aria-label="Закрытая карта">◆</span>}</div>
            : <MahjongDiscards count={inRound ? 3 : 6}/>}
        </div>
        {game.players.map((p,i) => <div key={p.name} className={`spect-seat spect-seat-${i}`} data-turn={i === 0 && inRound} data-vacant={i===last&&s.vacant}>
          <span>{i===last && s.vacant ? <Star size={16}/> : <Avatar avatar={i===last && s.next ? 'rank1' : p.avatar}/>}</span>
          <b>{i===last ? s.queue==='seated' ? 'Ты' : s.next ? 'Nova' : s.vacant ? 'Свободно' : p.name : p.name}</b>
        </div>)}
      </div>
      <div className="spect-table-note">{inRound ? s.leave ? (s.queue==='seated' ? 'Твоё место освободится после раунда' : `${departing} уйдёт после раунда`) : `Ход ${game.players[0].name}` : 'Раунд завершён'}</div>
    </section>
    <div className="spect-side">
      <section className="spect-panel"><h2>{s.queue === 'seated' ? <Spade size={15}/> : <Eye size={15}/>} {s.queue === 'seated' ? 'Ты за столом' : 'Место зрителя'}</h2><div className="spect-panel-body">
        <div className="spect-queue-state" role="status">{s.queue === 'watch' ? game.watch : s.queue === 'waiting' ? 'Ты №1 в очереди. Ждём свободное место между раундами.' : s.queue === 'offer' ? 'Место освободилось. Войти в следующий раунд?' : s.queue === 'seated' ? (s.leave ? 'Твоё место освободится после раунда.' : inRound ? 'Ты за столом. Раунд идёт.' : 'Место занято тобой. Игра продолжится со следующего раунда.') : backfillStatus}</div>
        {s.queue === 'watch' && <button className="spect-primary" type="button" onClick={() => set({...s,queue:'waiting'})}><ListOrdered size={17}/> Встать в очередь</button>}
        {s.queue === 'waiting' && <button className="spect-secondary" type="button" onClick={() => set({...s,queue:'watch'})}>Выйти из очереди</button>}
        {s.queue === 'offer' && <div className="spect-offer"><small><Clock3 size={14}/> {Math.max(0, Math.ceil((s.expiry - (now || Date.now()))/1000))} с на ответ</small><button className="spect-primary" type="button" onClick={accept}>Занять место <ArrowRight size={16}/></button><button className="spect-secondary" type="button" onClick={() => set({...s,queue:'passed',next:true,vacant:false})}>Пропустить</button></div>}
        {s.queue === 'seated' && <button className="spect-secondary" type="button" disabled={s.leave} onClick={leaveSeat}>{inRound ? 'Выйти после раунда' : 'Освободить место'}</button>}
        {s.queue !== 'seated' && <small className="spect-next">Следующий в демо: Nova</small>}
      </div></section>
      <section className="spect-panel"><h2>Пульт демо</h2><div className="spect-panel-body spect-tools">
        <button type="button" className="spect-secondary" disabled={s.leave || s.vacant || s.next || s.queue==='seated'} onClick={free}>{departing} выходит</button>
        {s.phase==='round' ? <button type="button" className="spect-secondary" onClick={finish}>Завершить раунд</button> :
          <button type="button" className="spect-secondary" disabled={s.queue==='offer'||canOffer} onClick={() => set({...s,phase:'round',hand:s.hand+1})}>Следующий раунд</button>}
        <button type="button" className="spect-reset" onClick={() => {set(tableInit);setNow(0)}}>Сбросить демо</button>
      </div></section>
    </div>
  </>
}
export function WatchRoomPage() {
  const { id } = useParams()
  const {matches,timed} = useRoomWatch()
  const room = id && isWatchRoom(id) ? isTimedRoom(id) ? timedRoomInfo[id] : isMatchRoom(id) ? multiplayer[id] : solo[id] : null
  const player = id && isMatchRoom(id) && matches[id].s.queue==='seated'
  useRoomHistoryVisit(id && room && !isTimedRoom(id) ? {id,key:'public:'+id,name:room.name,game:room.game,role:player ? 'Player' : 'Spectator'} : null)
  if (!id || !room || !isWatchRoom(id)) return <Navigate to="/rooms" replace/>
  return <section className="spect-page" aria-labelledby="spect-title">
    <header className="spect-titlebar"><div><room.Icon size={22}/><div><h1 id="spect-title">{room.name}</h1><p>Game Rooms · Локальная демокомната</p></div></div><b>ALPHA</b></header>
    <RoomNav game={room.game} role={isTimedRoom(id) ? 'Общие раунды' : player ? 'Игрок' : 'Зритель'}/>
    <div className="spect-grid"><div className="spect-room-view">{isTimedRoom(id) ? <TimedRoom key={id} id={id} model={timed}/> : isMatchRoom(id) ? <MatchRoom key={id} id={id}/> : <SoloRoom key={id} id={id}/>}</div></div>
    <footer className="spect-foot"><span>Тестовая среда · игроки и события симулируются</span><span>✦ Caze.exe Labs</span></footer>
  </section>
}


const diceSides = ['⚀','⚁','⚂','⚃','⚄','⚅'] as const
const demoViewers = [
  {name:'VelvetRose', avatar:'velvetrose', icon:'♥'},
  {name:'LotusFox', avatar:'lotusfox', icon:'✦'},
  {name:'CherryFox', avatar:'cherryfox', icon:'🔥'},
] as const

const minePatterns = [[4,10,23],[0,12,24],[3,15,21]] as const
const mineCount = minePatterns[0].length

export function HostedRoomPage() {
  const {id} = useParams()
  const {hostedRoom:room, setHostedRoom} = useRoomWatch()
  useRoomHistoryVisit(room?.live && room.id===id ?
    {id,key:`host:${room.instance}`,name:room.name,game:'phase' in room ? hostedTableConfig[room.id].label : solo[room.id].game,role:'Host'} : null)
  if (!room || room.id!==id) return <Navigate to="/rooms" replace/>
  return 'phase' in room
    ? <HostedTable key={room.instance} room={room} update={action=>setHostedRoom(current=>current && 'phase' in current && current.instance===room.instance ? action(current) : current)}/>
    : <HostedSoloPage key={room.instance} room={room}/>
}

function HostedSoloPage({room}: {room: HostedRoom}) {
  const {setHostedRoom} = useRoomWatch()
  const flights = useFlights()
  const lock = useRef(0)
  const ended = useRef<HTMLDivElement>(null)
  const [tileFocus,setTileFocus] = useState(0)
  useEffect(() => { if (!room.live) ended.current?.focus() }, [room.live])
  const info = solo[room.id]
  const lastViewer = room.round ? demoViewers[(room.round-1)%demoViewers.length] : null
  const streamEnded = !room.live
  const fieldEnded = room.hit !== null || room.opened.length === 25-mineCount
  const currentReels = reels[room.round%reels.length]

  function play(tile?: number) {
    if (!room?.live || performance.now() < lock.current) return
    if (room.id === 'mines' && (tile === undefined || fieldEnded || room.opened.includes(tile))) return
    lock.current = performance.now()+(room.id==='mines' ? 100 : 220)
    const dice = room.id === 'dice' ? [1+Math.floor(Math.random()*6),1+Math.floor(Math.random()*6)] as const : null
    const next = demoViewers[room.round%demoViewers.length]
    setHostedRoom(current => {
      if (!current?.live || current.id !== room.id || current.instance !== room.instance) return current
      if (current.id !== 'mines' || tile === undefined) return {...current,round:current.round+1,dice}
      if (current.hit !== null || current.opened.includes(tile) || current.opened.length === 25-mineCount) return current
      const mines: readonly number[] = minePatterns[current.board%minePatterns.length]
      return mines.includes(tile) ? {...current,round:current.round+1,hit:tile} : {...current,round:current.round+1,opened:[...current.opened,tile]}
    })
    flights.send(next.icon)
  }
  function renewField() {
    setTileFocus(0)
    setHostedRoom(current => current?.live && current.id==='mines' ? {...current,board:current.board+1,opened:[],hit:null} : current)
    requestAnimationFrame(() => document.getElementById('host-mine-cell-0')?.focus())
  }
  function finish() {
    setHostedRoom(current => current ? {...current,live:false} : null)
    flights.clear()
  }
  const result = room.id === 'dice'
    ? room.dice ? `Выпало: ${room.dice.join(' + ')} = ${room.dice[0]+room.dice[1]}` : 'Зрители ждут первого броска'
    : room.id === 'slots'
      ? room.round ? `На барабанах: ${currentReels.join(' · ')}` : 'Зрители ждут первого вращения'
      : room.id === 'wheel-of-fortune'
        ? room.round ? `Отмечен сектор: ${wheelMarks[wheelSegment(room.round)!]}` : 'Колесо готово к вращению'
        : room.hit !== null ? 'Мина! Поле завершено.' : fieldEnded ? 'Все безопасные клетки открыты.' : `Открыто безопасных клеток: ${room.opened.length}`
  return <section className="spect-page" aria-labelledby="spect-title">
    <header className="spect-titlebar"><div><info.Icon size={22}/><div><h1 id="spect-title">{room.name}</h1><p>{info.game} · Твоя локальная комната</p></div></div><b>ХОЗЯИН</b></header>
    <RoomNav game={info.game} role="Хозяин"/>
    <div className="spect-grid"><div className="spect-room-view">
      <section className={`spect-stage spect-${room.id}`} aria-label={`Твой эфир ${info.game}`}>
        <div className="spect-stage-top"><span className="spect-tag"><Radio size={14}/>{streamEnded ? 'ЭФИР ЗАВЕРШЁН' : 'В ЭФИРЕ'}</span><span className="spect-tag"><Eye size={14}/>{streamEnded ? '0 зрителей' : '3 демозрителя'}</span></div>
        {!streamEnded ? <div className={`spect-dice-content spect-host-table spect-host-${room.id}`}>
          <span className="spect-stage-label">{room.id==='dice' ? room.dice ? `DICE • БРОСОК ${room.round}` : 'DICE • ТВОЙ ХОД' : room.id==='slots' ? `SLOTS • ВРАЩЕНИЕ ${room.round}` : room.id==='wheel-of-fortune' ? `WHEEL • ВРАЩЕНИЕ ${room.round}` : `MINES • ПОЛЕ ${room.board+1}`}</span>
          {room.id==='dice' && <>
            <div className="spect-cubes" key={room.round} role="img" aria-label={room.dice ? `Выпало ${room.dice.join(' и ')}` : 'Кубики готовы к броску'}>{(room.dice ?? [1,1]).map((value,i)=><span key={i} aria-hidden="true">{diceSides[value-1]}</span>)}</div>
            <button type="button" className="spect-primary" onClick={()=>play()}><Dice5 size={17}/> Бросить кубики</button>
          </>}
          {room.id==='slots' && <>
            <div className="spect-reels" key={room.round} role="img" aria-label={`Барабаны: ${currentReels.join(' ')}`}>{currentReels.map((symbol,i)=><span key={i} aria-hidden="true">{symbol}</span>)}</div>
            <button type="button" className="spect-primary" onClick={()=>play()}><Ticket size={17}/> Крутить барабаны</button>
          </>}
          {room.id==='wheel-of-fortune' && <>
            <WheelBoard round={room.round}/>
            <button type="button" className="spect-primary" onClick={()=>play()}><CircleDot size={17}/> Повернуть колесо</button>
          </>}
          {room.id==='mines' && <>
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
              return <button id={'host-mine-cell-'+i} key={i} type="button" data-tile={i} data-open={open} data-hit={hit} tabIndex={i===tileFocus ? 0 : -1}
                aria-label={`Клетка ${i+1}${hit ? ', мина' : open ? ', открыта' : ''}`}
                aria-disabled={fieldEnded||open} onFocus={()=>setTileFocus(i)} onClick={()=>play(i)}>{hit ? '✹' : open ? '◆' : ''}</button>
            })}</div>
            {fieldEnded && <button type="button" className="spect-primary" onClick={renewField}>Новое поле</button>}
          </>}
          <span className="spect-host-result" role="status">{result}</span>
        </div> : <div className="spect-finish" ref={ended} tabIndex={-1}><Heart size={30}/><strong>Эфир завершён</strong><small>Твоя комната закрыта. Зрители не могут занять твоё место.</small><Link className="spect-secondary" to="/rooms">Вернуться к комнатам</Link></div>}
        <ReactionLayer items={flights.items}/>
      </section>
      <div className="spect-side">
        <section className="spect-panel"><h2><Eye size={15}/> Зрители</h2><div className="spect-panel-body">
          {room.live ? <><div className="spect-host-viewers">{demoViewers.map(v => <div key={v.name} className="spect-person"><Avatar avatar={v.avatar}/><b>{v.name}</b></div>)}</div>
          <p>{lastViewer ? `Последняя реакция: ${lastViewer.name} ${lastViewer.icon}` : 'Демозрители отреагируют после первого хода.'}</p></> : <p>Эфир окончен. Зрители разошлись.</p>}
        </div></section>
        {room.live && <section className="spect-panel"><h2>Комната хозяина</h2><div className="spect-panel-body">
          <p>Ты занимаешь единственное игровое место. Уход в каталог не закрывает эфир.</p>
          <button type="button" className="spect-secondary" onClick={finish}>Завершить эфир</button>
        </div></section>}
      </div>
    </div></div>
    <footer className="spect-foot"><span>Локальное демо · зрители и реакции симулируются</span><span>✦ Caze.exe Labs</span></footer>
  </section>
}
