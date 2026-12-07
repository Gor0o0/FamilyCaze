import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode, type RefObject } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { Bell, ChevronRight, Eye, Mail, Users, X } from 'lucide-react'
import { useRoomEntry } from './SpectatorAlpha'

const invites = [
  {id:'late-night-poker', roomId:'poker', game:'Poker', room:'Late Night Poker', from:'VelvetRose', avatar:'velvetrose'},
  {id:'mahjong-practice', roomId:'mahjong', game:'Mahjong', room:'Mahjong Practice', from:'LotusFox', avatar:'lotusfox'},
  {id:'dice-and-chill', roomId:'dice', game:'Dice', room:'Dice & Chill', from:'VexRogue', avatar:'vexrogue'},
] as const
type Invite = typeof invites[number]
type Decision = 'accepted' | 'declined'
type Toast = { invite:Invite; key:number; expiry:number; x:number; y:number }
const toastDuration = 10_000
const demoInterval = 3_200
type InviteState = {
  decisions: Partial<Record<Invite['id'], Decision>>
  decide: (id:Invite['id'], decision:Decision)=>void
  visible: Toast[]
  received: Invite[]
  dismiss: (key:number)=>void
  testing:boolean
  demo: ()=>void
}
const RoomInvitesContext = createContext<InviteState|null>(null)

export function RoomInvitesProvider({children}: {children:ReactNode}) {
  const [decisions,set] = useState<InviteState['decisions']>({})
  const decisionRef = useRef(decisions)
  const [visible,setVisible] = useState<Toast[]>([])
  const [received,setReceived] = useState<Invite[]>([])
  const [testing,setTesting] = useState(false)
  const demoTimers = useRef<number[]>([])
  const serial = useRef(0)
  useEffect(() => () => demoTimers.current.forEach(timer=>window.clearTimeout(timer)), [])
  useEffect(() => {
    if (!visible.length) return
    const expire = () => {
      const now = Date.now()
      setVisible(previous => previous.some(t=>t.expiry<=now) ? previous.filter(t=>t.expiry>now) : previous)
    }
    const next = Math.min(...visible.map(t=>t.expiry))
    const timer = window.setTimeout(expire,Math.max(0,next-Date.now()))
    document.addEventListener('visibilitychange',expire)
    return () => {window.clearTimeout(timer);document.removeEventListener('visibilitychange',expire)}
  },[visible])
  function show(invite:Invite) {
    if (decisionRef.current[invite.id]) return
    const now = Date.now()
    const toast = {invite,key:++serial.current,expiry:now+toastDuration,x:Math.floor(Math.random()*17),y:Math.floor(Math.random()*8)}
    setReceived(previous=>[invite,...previous.filter(i=>i.id!==invite.id)])
    setVisible(previous=>[...previous.filter(t=>t.expiry>now&&t.invite.id!==invite.id).slice(-1),toast])
  }
  const decide: InviteState['decide'] = (id,decision)=>{
    if (decisionRef.current[id]) return
    decisionRef.current = {...decisionRef.current,[id]:decision}
    set(decisionRef.current)
    setVisible(previous=>previous.filter(t=>t.invite.id!==id))
  }
  function demo() {
    if (testing) return
    const remaining = invites.filter(i=>!decisionRef.current[i.id])
    if (!remaining.length) return
    setTesting(true)
    remaining.forEach((invite,i)=>{
      if (i===0) show(invite)
      else demoTimers.current.push(window.setTimeout(()=>show(invite),i*demoInterval))
    })
    demoTimers.current.push(window.setTimeout(()=>{
      demoTimers.current=[]
      setTesting(false)
    },(remaining.length-1)*demoInterval+toastDuration))
  }
  return <RoomInvitesContext.Provider value={{decisions,decide,visible,received,testing,demo,dismiss:key=>setVisible(previous=>previous.filter(t=>t.key!==key))}}>{children}</RoomInvitesContext.Provider>
}
function useInvites() {
  const model = useContext(RoomInvitesContext)
  if (!model) throw new Error('RoomInvitesProvider is required')
  return model
}
function decisionLabel(d?: Decision) {return d==='accepted' ? 'Accepted' : d==='declined' ? 'Declined' : 'New invite'}

export function InviteNotifications({open,toggle,container,trigger,followLink}: {
  open:boolean
  toggle:()=>void
  container:RefObject<HTMLDivElement|null>
  trigger:RefObject<HTMLButtonElement|null>
  followLink:(event:MouseEvent<HTMLAnchorElement>)=>void
}) {
  const {received,visible,decisions} = useInvites()
  const archive = received.filter(invite=>!visible.some(toast=>toast.invite.id===invite.id))
  const pending = archive.filter(i=>!decisions[i.id]).length
  return <div className="invite-notification-disclosure" ref={container}>
    <button ref={trigger} type="button" className="header-icon invite-notification-toggle" aria-label="Notifications"
      aria-description={pending ? `${pending} pending ${pending===1 ? 'invitation' : 'invitations'}` : undefined}
      aria-expanded={open} aria-controls="invite-notification-messages" onClick={toggle}>
      <Bell/>{pending>0 && <i aria-hidden="true">{pending}</i>}
    </button>
    <section className="invite-notification-menu" id="invite-notification-messages" aria-label="Notification messages" hidden={!open}>
      <div className="invite-toast-heading"><span><Bell size={14}/> Notifications</span></div>
      <div className="invite-notification-list">
        {archive.length===0 ? <p>No invitation messages yet.</p> : archive.map(invite=>
          <Link className="invite-notification-message" to={'/rooms/invite/'+invite.id} key={invite.id} onClick={followLink}>
            <Mail size={17}/><span><b>{invite.room}</b><small>{invite.from} · {decisionLabel(decisions[invite.id])}</small></span><ChevronRight size={14}/>
          </Link>
        )}
      </div>
      <Link to="/rooms?tab=invites" className="invite-notification-more" onClick={followLink}>All invitations <ChevronRight size={13}/></Link>
    </section>
  </div>
}
export function InviteDemoButton() {
  const {decisions,testing,demo} = useInvites()
  return <button type="button" className="invite-demo-trigger" disabled={testing || invites.every(i=>decisions[i.id])} onClick={demo}>
    {testing ? 'Demo running…' : 'Test pop-ups'}
  </button>
}
export function InviteToastRack() {
  const {visible,decide,dismiss} = useInvites()
  const watchRooms = useRoomEntry()
  const newest = visible.at(-1)?.invite
  return <>
    <span className="invite-toast-announcer" aria-live="polite" aria-atomic="true">{newest ? `Room invitation from ${newest.from}: ${newest.room}.` : ''}</span>
    {visible.length>0 && <aside className="invite-toast-rack" aria-label="Room invite pop-ups">
      {visible.map((toast,i)=>{
        const {invite} = toast
        const action = watchRooms.entry(invite.roomId)?.action
        const style = {'--invite-layer':visible.length-1-i,'--invite-x':`${toast.x}px`,'--invite-y':`${toast.y}px`} as CSSProperties
        return <article key={toast.key} className="invite-toast" style={style} aria-label={`Invitation to ${invite.room}`}>
          <div className="invite-toast-heading">
            <span><Mail size={14}/> Room invitation</span>
            <button type="button" className="invite-toast-close" aria-label={`Dismiss invite to ${invite.room}`} onClick={()=>dismiss(toast.key)}><X size={15}/></button>
          </div>
          <div className="invite-toast-body">
            <img className="spect-avatar" alt="" src={'/assets/desktop-art/'+invite.avatar+'.jpg'}/>
            <div className="invite-toast-copy"><b>{invite.room}</b><small>{invite.from} · {action==='Watch' ? 'Spectator entry' : action==='Open' ? 'Your seat is active' : 'Seat available'}</small></div>
            <button type="button" className="invite-toast-join" onClick={()=>{decide(invite.id,'accepted');watchRooms.enter(invite.roomId)}}>Join <ChevronRight size={13}/></button>
          </div>
        </article>
      })}
    </aside>}
  </>
}
export function RoomInvitesList({filter,search}: {filter:string; search:string}) {
  const {decisions} = useInvites()
  const watchRooms = useRoomEntry()
  const rows = invites.filter(i=>(filter==='All games' || i.game===filter) &&
    `${i.room} ${i.game} ${i.from}`.toLowerCase().includes(search.trim().toLowerCase()))
  return rows.length ? rows.map(i=><article className="room-list-row" key={i.id}>
    <div className="room-game-art invite-guest-art"><img alt="" src={'/assets/desktop-art/'+i.avatar+'.jpg'}/></div>
    <div><b>{i.room}</b><small><Mail size={13}/> From {i.from}</small></div>
    <span><Users size={16}/>{watchRooms.entry(i.roomId)?.seats}</span>
    <span className="room-public-pill">{decisionLabel(decisions[i.id])}</span>
    <span className="invite-row-spacer" aria-hidden="true"/>
    <div className="room-entry-action"><Link className="action-button gold" to={'/rooms/invite/'+i.id}>View <ChevronRight size={15}/></Link></div>
  </article>) : <p className="collection-empty" role="status">No matching invitations.</p>
}
export function RoomInvitePage() {
  const {id} = useParams()
  const {decisions,decide} = useInvites()
  const watchRooms = useRoomEntry()
  const entry = invites.find(i=>i.id===id)
  if (!entry) return <Navigate to="/rooms?tab=invites" replace/>
  const state = decisions[entry.id]
  const access = watchRooms.entry(entry.roomId)
  const watching = access?.action==='Watch'
  const returnToInvites = '/rooms?tab=invites'
  return <section className="spect-page" aria-labelledby="invite-room-title">
    <header className="spect-titlebar"><div><Mail size={21}/><div><h1 id="invite-room-title">Room invitation</h1><p>Game Rooms · Local demo</p></div></div><b>INVITE</b></header>
    <div className="spect-nav"><Link className="spect-secondary" to={returnToInvites}>‹ Invites</Link></div>
    <div className="spect-grid">
      <div className="spect-room-view invite-room-view">
        <section className="spect-panel invite-room-primary">
          <h2>Invitation details</h2>
          <div className="spect-panel-body">
            <div className="spect-person"><img className="spect-avatar" alt="" src={'/assets/desktop-art/'+entry.avatar+'.jpg'}/><div><b>{entry.from}</b><small>invited you to join</small></div></div>
            <h3>{entry.room}</h3>
            <div className="invite-room-badges"><span><Users size={15}/> {access?.seats} seats</span><span>{access?.status}</span></div>
            {state!=='declined' && <p>{watching ? <><Eye size={14}/> You’ll enter as a spectator. This invitation doesn’t reserve a seat.</> : access?.action==='Open' ? 'Your seat is still active.' : 'You can take an open seat between rounds.'}</p>}
            {state && <p role="status">{state==='declined' ? 'Invitation declined.' : 'Invitation accepted.'}</p>}
            {state!=='declined' && <div className="invite-room-actions">
              <button type="button" className="spect-primary" onClick={()=>{decide(entry.id,'accepted');watchRooms.enter(entry.roomId)}}>{state ? 'Open Room' : 'Accept & Join'}</button>
              {!state && <button type="button" className="spect-secondary" onClick={()=>decide(entry.id,'declined')}>Decline</button>}
            </div>}
          </div>
        </section>
      </div>
    </div>
    <footer className="spect-foot"><span>Demo invitation · nothing is sent to another account</span><span>✦ Caze.exe Labs</span></footer>
  </section>
}
