import { useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  Archive, ArrowLeft, Award, Check, CheckCircle2, ChevronRight, CircleHelp,
  Coins, Crown, Gift, Mail, Plus, Search, Send,
  Settings, ShoppingBag, Sparkles, Users, X,
} from 'lucide-react'
import { WindowPanel } from '../components/Shell'
import { ProgressBar } from '../components/ui'
import { characterImageStyle, gameCharacters, type GameId } from '../data/characters'
import { grantProfileCosmetic, readProfileInventory, type ProfileCosmeticKind } from '../data/profileInventory'
import './PortalPages.css'
import './BattlePass.css'
import './Events.css'

type TabProps = { options: string[]; value: string; onChange: (value: string) => void }
function Tabs({ options, value, onChange }: TabProps) {
  return <div className="portal-tabs" role="tablist">{options.map(option => <button role="tab" aria-selected={value === option} className={value === option ? 'selected' : ''} key={option} onClick={() => onChange(option)}>{option}</button>)}</div>
}

function PortalHeading({ eyebrow, title, description, icon }: { eyebrow: string; title: string; description: string; icon: string }) {
  return <div className="portal-heading"><span className="portal-heading-icon" aria-hidden="true">{icon}</span><div><small>{eyebrow}</small><h1>{title}</h1><p>{description}</p></div></div>
}

function StatusPill({ children, tone = '' }: { children: ReactNode; tone?: string }) {
  return <span className={'portal-pill ' + tone}>{children}</span>
}

const roomRows = [
  { name: 'Blackjack Club', game: 'Blackjack', id: 'blackjack-club', icon: 'blackjack', players: '4 / 6', privacy: 'Public', status: 'Waiting', host: 'VelvetRose', mode: 'Classic', chat: true, owner: true },
  { name: 'Late Night Poker', game: 'Poker', id: 'late-night-poker', icon: 'poker', players: '5 / 8', privacy: 'Public', status: 'Waiting', host: 'BearDude', mode: 'High Stakes', chat: true },
  { name: 'Roulette x10', game: 'Roulette', id: 'roulette-x10', icon: 'roulette', players: '2 / 6', privacy: 'Public', status: 'Waiting', host: 'LustDealer', mode: 'Quick', chat: true, history: true },
  { name: 'Dice & Chill ♡', game: 'Dice', id: 'dice-and-chill', icon: 'dice', players: '3 / 5', privacy: 'Friends Only', status: 'Waiting', host: 'VexRogue', mode: 'Classic', chat: false, invite: true },
  { name: 'Highflyers', game: 'Crash', id: 'highflyers', icon: 'rocket', players: '6 / 8', privacy: 'Public', status: 'In Game', host: 'WolfyAce', mode: 'Quick', chat: true },
]

function RoomsPage() {
  const navigate = useNavigate()
  const [tab, setTab] = useState('Public Rooms')
  const [search, setSearch] = useState('')
  const [game, setGame] = useState('All games')
  const [mode, setMode] = useState('All modes')
  const [withFriends, setWithFriends] = useState(false)
  const [withChat, setWithChat] = useState(false)
  const [roomName, setRoomName] = useState("Goro's Table")
  const [newRoomGame, setNewRoomGame] = useState('Poker')
  const [privacy, setPrivacy] = useState('Friends Only')
  const [maxPlayers, setMaxPlayers] = useState(6)
  const [chatEnabled, setChatEnabled] = useState(true)
  const [password, setPassword] = useState('')
  const filteredRooms = roomRows.filter(room => (tab !== 'My Rooms' || room.owner) && (tab !== 'Invites' || room.invite) && (tab !== 'History' || room.history) && room.name.toLowerCase().includes(search.toLowerCase()) && (game === 'All games' || room.game === game) && (mode === 'All modes' || room.mode === mode) && (!withFriends || room.privacy === 'Friends Only') && (!withChat || room.chat))
  const submitRoom = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const safeName = roomName.trim() || "Goro's Table"
    const roomId = safeName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'goros-table'
    navigate('/rooms/' + roomId, { state: { name: safeName, game: newRoomGame, privacy, players: `1 / ${maxPlayers}`, chat: chatEnabled, password: Boolean(password) } })
  }
  return <div className="rooms-reference-page">
    <main className="rooms-reference-main">
      <section className="rooms-showcase">
        <div className="rooms-wolf-art" style={characterImageStyle(gameCharacters.poker)}><span>♠</span><div><small>ROOM HOST</small><b>Wolf Monocle</b></div></div>
        <section className="rooms-center-panel">
          <header className="rooms-title-banner"><div><small>PLAY TOGETHER</small><h1>Game Rooms</h1><p>Create your own room,<br/>invite friends and play together! ♡</p></div><span>🎮</span><i>✦　♛　✦</i></header>
          <div className="rooms-reference-tabs"><Tabs options={['Public Rooms', 'My Rooms', 'Invites', 'History']} value={tab} onChange={setTab}/></div>
          <div className="rooms-filter-bar">
            <select aria-label="Filter rooms by game" value={game} onChange={event => setGame(event.target.value)}><option>All games</option>{['Blackjack', 'Poker', 'Roulette', 'Dice', 'Crash'].map(item => <option key={item}>{item}</option>)}</select>
            <select aria-label="Filter rooms by mode" value={mode} onChange={event => setMode(event.target.value)}><option>All modes</option>{['Classic', 'High Stakes', 'Quick'].map(item => <option key={item}>{item}</option>)}</select>
            <label><input type="checkbox" checked={withFriends} onChange={event => setWithFriends(event.target.checked)}/> With Friends</label>
            <label><input type="checkbox" checked={withChat} onChange={event => setWithChat(event.target.checked)}/> With Chat</label>
            <label className="rooms-search"><Search size={14}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search room..."/></label>
          </div>
          <section className="rooms-public-panel">
            <header><b><Users size={14}/>{tab}</b><small>{filteredRooms.length} rooms</small></header>
            <div className="rooms-reference-list">{filteredRooms.length ? filteredRooms.map(room => <article className="rooms-reference-row" key={room.id}>
              <div className="rooms-row-art"><img src={'/assets/game-art/' + room.icon + '.png'} alt=""/><b>{room.game}</b></div>
              <div className="rooms-row-copy"><b>{room.name}</b><small><Crown size={12}/>{room.host}</small></div>
              <span className="rooms-row-players"><Users size={14}/>{room.players}</span>
              <span className={'rooms-row-privacy ' + (room.privacy === 'Public' ? 'public' : '')}>{room.privacy === 'Friends Only' ? '🔒 Friends' : 'Public'}</span>
              <button className="rooms-row-chat" aria-label="Room chat">💬</button><span className="rooms-row-signal">▂▄▆</span>
              <button className="rooms-row-join" onClick={() => navigate('/rooms/' + room.id)}>{room.status === 'Waiting' ? 'Join' : 'View'} <ChevronRight size={14}/></button>
            </article>) : <div className="rooms-empty-state">No rooms match these filters. Try another game or mode.</div>}</div>
          </section>
        </section>
      </section>
      <section className="rooms-create-banner"><span className="rooms-banner-dice">🎲</span><span className="rooms-banner-crown">👑</span><div><h2>Create, Invite,<br/>Play!</h2></div><p>Your own rooms.<br/>Your rules.<br/>More fun together!</p><span className="rooms-banner-chair">🂡</span></section>
    </main>
    <aside className="rooms-reference-rail">
      <section className="rooms-rail-panel rooms-create-panel"><header><span>★ Create Room</span></header><form onSubmit={submitRoom}>
        <label>Game<select value={newRoomGame} onChange={event => setNewRoomGame(event.target.value)}>{['Poker', 'Blackjack', 'Roulette', 'Dice', 'Crash'].map(item => <option key={item}>{item}</option>)}</select></label>
        <label>Room Name<input value={roomName} onChange={event => setRoomName(event.target.value)} maxLength={32}/></label>
        <label>Max Players<span className="rooms-player-stepper"><button type="button" aria-label="Decrease max players" onClick={() => setMaxPlayers(Math.max(2, maxPlayers - 1))}>‹</button><b>{maxPlayers}</b><button type="button" aria-label="Increase max players" onClick={() => setMaxPlayers(Math.min(12, maxPlayers + 1))}>›</button></span></label>
        <label>Privacy<select value={privacy} onChange={event => setPrivacy(event.target.value)}><option>Public</option><option>Friends Only</option></select></label>
        <label className="rooms-create-check"><input type="checkbox" checked={chatEnabled} onChange={event => setChatEnabled(event.target.checked)}/> Enable Chat</label>
        <label className="rooms-password-field">Password<input type="password" value={password} onChange={event => setPassword(event.target.value)} placeholder="Optional"/></label>
        <button className="rooms-create-submit" type="submit"><Sparkles size={15}/> Create Room</button>
      </form></section>
      <section className="rooms-rail-panel rooms-info-panel"><header><span>★ Room Info</span></header><div className="rooms-info-body"><span className="rooms-info-game-art"><img src={'/assets/game-art/' + ({ Poker:'poker', Blackjack:'blackjack', Roulette:'roulette', Dice:'dice', Crash:'rocket' } as Record<string,string>)[newRoomGame] + '.png'} alt=""/></span><div><b>{newRoomGame}</b><p>{newRoomGame === 'Poker' ? "Classic Texas Hold'em. Play with friends or join public tables!" : `Join a ${newRoomGame} room, invite your friends and play together!`}</p></div><span className="rooms-info-cards">🂡♥</span></div></section>
      <section className="rooms-rail-panel rooms-online-panel"><header><span>★ Online Friends (12)</span><Link to="/friends">View All »</Link></header><div>{[['VelvetRose','In Room','🎮'],['BearDude','In Game','🎮'],['LustDealer','Online',''],['WolfyAce','Online','']].map(([name,status,icon],index) => <article key={name}><span className={'rooms-friend-avatar avatar-' + index}>{name.slice(0,1)}</span><i /><b>{name}</b><small>{status} {icon}</small><button aria-label={'Message ' + name}>▢</button></article>)}</div></section>
    </aside>
  </div>
}

function RoomLobbyPage() {
  const { roomId = 'demo-room' } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const roomMeta = location.state as { name?: string; game?: string; privacy?: string; players?: string } | null
  const [ready, setReady] = useState(false)
  const [invited, setInvited] = useState(false)
  const roomName = roomMeta?.name ?? roomRows.find(room => room.id === roomId)?.name ?? roomId.split('-').map(part => part ? part[0].toUpperCase() + part.slice(1) : '').join(' ')
  const roomGame = roomMeta?.game ?? roomRows.find(room => room.id === roomId)?.game ?? 'Slots'
  const players = ['GoroSeracapo', 'MimiStardust', ...(invited ? ['LuckyWolf'] : []), 'Open seat']
  return <>
    <PortalHeading eyebrow="ROOM LOBBY" title={roomName} description="Get settled, invite friends, and mark yourself ready." icon="🌙"/>
    <div className="room-lobby-layout"><section className="portal-panel"><div className="portal-panel-title"><h2><Users size={16}/> Players</h2><StatusPill tone="green">{players.filter(player => player !== 'Open seat').length} online</StatusPill></div><div className="room-player-grid">{players.map((player, index) => <article className={'room-player-card ' + (player === 'Open seat' ? 'empty-seat' : '')} key={player}><span>{player === 'Open seat' ? <Plus size={20}/> : ['G', 'M', 'L'][index]}</span><div><b>{player}</b><small>{player === 'Open seat' ? 'Waiting for a player' : index === 0 ? 'Room host' : ready && index === 0 ? 'Ready' : 'Online'}</small></div>{player !== 'Open seat' && <CheckCircle2 className={ready && index === 0 ? 'ready-check' : ''} size={17}/>}</article>)}</div><div className="room-lobby-actions"><button onClick={() => setInvited(!invited)}><Users size={15}/>{invited ? 'Friend invited' : 'Invite a friend'}</button><button className={ready ? 'ready' : ''} onClick={() => setReady(!ready)}>{ready ? <Check size={15}/> : <Sparkles size={15}/>} {ready ? 'You are ready' : 'I’m Ready'}</button><button onClick={() => navigate('/rooms')}>Leave room</button></div></section><aside className="portal-panel room-side-panel"><h2><CircleHelp size={16}/> Room details</h2><dl className="room-details"><div><dt>Game</dt><dd>{roomGame}</dd></div><div><dt>Privacy</dt><dd>{roomMeta?.privacy ?? roomRows.find(room => room.id === roomId)?.privacy ?? 'Public preview'}</dd></div><div><dt>Room code</dt><dd>CAZE-42</dd></div><div><dt>Server</dt><dd><StatusPill tone="green">Local demo</StatusPill></dd></div></dl><p>Ready state and invitations are stored only for this screen. No live multiplayer connection is active.</p></aside></div>
  </>
}

type FriendStatus = 'online' | 'room' | 'game' | 'offline'
type FriendData = { name: string; status: FriendStatus; activity: string; host: GameId; favorite: boolean }

const friendsData: FriendData[] = [
  { name: 'VelvetRose', status: 'online', activity: 'Playing Poker', host: 'blackjack', favorite: true },
  { name: 'BearDude', status: 'online', activity: 'In Game: Mahjong', host: 'dice', favorite: false },
  { name: 'LotusFox', status: 'online', activity: 'Chilling in Lobby', host: 'slots', favorite: true },
  { name: 'VoxRogue', status: 'room', activity: 'In Room: Roulette', host: 'roulette', favorite: false },
  { name: 'WolfyAce', status: 'game', activity: 'Playing Mines', host: 'poker', favorite: false },
  { name: 'CherryFox', status: 'offline', activity: 'Last seen 3 hours ago', host: 'wheel', favorite: false },
]

const friendRequests: Array<{ name: string; host: GameId }> = [
  { name: 'StarPlayer', host: 'slots' },
  { name: 'MimiLuxe', host: 'blackjack' },
]

function FriendPortrait({ host, status, compact = false }: { host: GameId; status?: FriendStatus; compact?: boolean }) {
  const character = gameCharacters[host]
  return <span className={'friends-portrait ' + (compact ? 'compact' : '')} style={characterImageStyle(character)} aria-hidden="true">{status && <i className={'friend-status-dot ' + status}/>}</span>
}

function FriendsPage() {
  const navigate = useNavigate()
  const [tab, setTab] = useState('All Friends (24)')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('Online First')
  const [view, setView] = useState<'list' | 'grid'>('list')
  const [activeMenu, setActiveMenu] = useState<string | null>(null)
  const [messageMenu, setMessageMenu] = useState(false)
  const [notice, setNotice] = useState('')
  const [requests, setRequests] = useState(friendRequests)

  const visibleFriends = useMemo(() => {
    const term = search.trim().toLowerCase()
    let list = friendsData.filter(friend => friend.name.toLowerCase().includes(term))
    if (tab === 'Online (12)') list = list.filter(friend => friend.status === 'online')
    if (tab === 'Blocked (1)') list = []
    if (sort === 'Name A–Z') list = [...list].sort((a, b) => a.name.localeCompare(b.name))
    return list
  }, [search, sort, tab])

  const chooseMessage = (friend: string, text: string) => {
    setNotice('“' + text + '” prepared for ' + friend + ' in local preview.')
    setActiveMenu(null)
    setMessageMenu(false)
  }

  const resolveRequest = (name: string, accepted: boolean) => {
    setRequests(items => items.filter(item => item.name !== name))
    setNotice(name + (accepted ? ' added to your friend list.' : ' request declined.'))
  }

  return <div className="friends-reference-page">
    <main className="friends-reference-main">
      <section className="friends-hero-reference">
        <span className="friends-hero-stars" aria-hidden="true">✦　✧　✦　✧</span>
        <span className="friends-hero-person" style={characterImageStyle(gameCharacters.slots)} aria-hidden="true"/>
        <div className="friends-hero-copy"><small>CAZE.EXE COMMUNITY</small><h1>Friends</h1><p>Find friends, add new ones and play together!</p></div>
        <div className="friends-hero-console" aria-hidden="true"><span>♡</span><i>✦</i><b>⌁</b></div>
      </section>

      <nav className="friends-reference-tabs" aria-label="Friends filters">
        {['All Friends (24)', 'Online (12)', 'Requests (2)', 'Blocked (1)'].map(item => <button key={item} className={tab === item ? 'selected' : ''} onClick={() => { setTab(item); setActiveMenu(null) }}><span>{item.startsWith('All') ? '♟' : item.startsWith('Online') ? '●' : item.startsWith('Requests') ? '✉' : '⊘'}</span>{item}{item.startsWith('Requests') && requests.length > 0 && <b>{requests.length}</b>}</button>)}
      </nav>

      <div className="friends-list-tools">
        <label><Search size={14}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search users by username…"/></label>
        <span>Sort:</span><select aria-label="Sort friends" value={sort} onChange={event => setSort(event.target.value)}><option>Online First</option><option>Name A–Z</option></select>
        <button className={view === 'list' ? 'selected' : ''} aria-label="List view" onClick={() => setView('list')}>☷</button>
        <button className={view === 'grid' ? 'selected' : ''} aria-label="Grid view" onClick={() => setView('grid')}>▦</button>
      </div>

      {tab === 'Requests (2)' ? <section className="friends-reference-list request-list-main">{requests.length ? requests.map(request => <article className="friends-reference-row" key={request.name}><FriendPortrait host={request.host} status="online"/><div className="friends-row-info"><b>{request.name}</b><span>Wants to add you!</span></div><div className="friends-row-actions"><button className="friend-accept" onClick={() => resolveRequest(request.name, true)}>Accept ✓</button><button className="friend-decline" onClick={() => resolveRequest(request.name, false)}>Decline ×</button></div></article>) : <div className="friends-empty-state">No new friend requests.</div>}</section> : tab === 'Blocked (1)' ? <section className="friends-reference-list"><div className="friends-empty-state">No blocked players are shown in this preview.</div></section> : <section className={'friends-reference-list ' + (view === 'grid' ? 'grid-view' : '')}>{visibleFriends.length ? visibleFriends.map(friend => <article className="friends-reference-row" key={friend.name}><FriendPortrait host={friend.host} status={friend.status}/><div className="friends-row-info"><b>{friend.name}</b><span><i className={'friend-row-status ' + friend.status}/>{friend.status === 'online' ? 'Online' : friend.status === 'offline' ? 'Offline' : friend.status === 'room' ? 'In Room' : 'In Game'}</span><small>{friend.activity}</small></div><div className="friends-row-actions"><button className={'friend-favorite ' + (friend.favorite ? 'is-favorite' : '')} aria-label={'Favorite ' + friend.name} onClick={() => setNotice(friend.name + ' favorite toggled locally.')}>★</button><button onClick={() => setNotice(friend.name + ' profile opened locally.')}>View Profile</button><button onClick={() => navigate('/rooms/cherry-lounge')}>🎮 Invite to Room</button><button className="friend-more" aria-label={'More actions for ' + friend.name} onClick={() => { setActiveMenu(activeMenu === friend.name ? null : friend.name); setMessageMenu(false) }}>•••</button></div>{activeMenu === friend.name && <div className="friends-context-menu"><button onClick={() => { setNotice(friend.name + ' profile opened locally.'); setActiveMenu(null) }}>♟ View Profile</button><button onClick={() => { setNotice(friend.name + ' removed in this local preview.'); setActiveMenu(null) }}>× Remove Friend</button><button onClick={() => setMessageMenu(!messageMenu)}>✉ Send Message <ChevronRight size={13}/></button><button onClick={() => navigate('/rooms/cherry-lounge')}>🎮 Invite to Room</button><button onClick={() => setActiveMenu(null)}>••• More</button>{messageMenu && <div className="friends-message-submenu"><small>Send via Mailbox</small>{['Hey!', 'Wanna play?', 'Good game!', 'Congrats!', 'Custom Message…'].map(message => <button key={message} onClick={() => chooseMessage(friend.name, message)}>♡ {message}</button>)}</div>}</div>}</article>) : <div className="friends-empty-state">No friends found for this search.</div>}</section>}
      {notice && <div className="friends-local-notice"><CheckCircle2 size={14}/>{notice}<button aria-label="Dismiss notice" onClick={() => setNotice('')}><X size={13}/></button></div>}
    </main>

    <aside className="friends-reference-rail">
      <section className="friends-rail-panel online-friends-panel"><header><span><i/> Online Friends (12/24)</span><b>□ ×</b></header><div className="online-friends-strip">{(['blackjack', 'slots', 'poker', 'roulette'] as GameId[]).map(host => <FriendPortrait host={host} compact key={host}/>) }<button aria-label="More online friends">•••</button></div></section>
      <section className="friends-rail-panel request-rail-panel"><header><span>★ Friend Requests ({requests.length})</span><b>ⓘ</b></header>{requests.length ? requests.map(request => <div className="rail-request" key={request.name}><FriendPortrait host={request.host} compact/><div><b>{request.name}</b><small>Wants to add you!</small></div><button className="friend-accept" onClick={() => resolveRequest(request.name, true)}>Accept ✓</button><button className="friend-decline" onClick={() => resolveRequest(request.name, false)}>×</button></div>) : <p className="rail-empty">All caught up.</p>}</section>
      <section className="friends-rail-panel friends-activity-panel"><header><span>★ Friend Activity</span><b>ⓘ</b></header><ul>{[['🎲', 'BearDude started playing Mahjong.', '5 min ago'], ['🍒', 'LotusFox got a big win in Slots!', '18 min ago'], ['♠', 'VoxRogue created a room!', '27 min ago'], ['⭐', 'WolfyAce reached Level 25!', '1 h ago'], ['🎁', 'CherryFox claimed a Daily Reward!', '2 h ago']].map(([icon, text, time]) => <li key={text}><span>{icon}</span><div><b>{text}</b><small>{time}</small></div></li>)}</ul></section>
      <section className="friends-play-together"><span>🎁</span><div><h2>Play Together!</h2><p>Create rooms, invite friends and earn bonus rewards!</p></div><button onClick={() => navigate('/rooms')}>Open rooms <ChevronRight size={15}/></button></section>
    </aside>
  </div>
}

type MailboxMessage = {
  id: string
  subject: string
  preview: string
  time: string
  tab: 'Inbox' | 'System' | 'Rewards' | 'Invites'
  icon: string
  from: string
  body: string
  feature?: boolean
}

const mailboxMessages: MailboxMessage[] = [
  { id: 'daily', subject: 'Daily Reward', preview: 'Your daily reward is ready! ♡', time: 'Today', tab: 'Rewards', icon: '🎁', from: 'Caze.exe System', body: 'Here is your daily reward for visiting Caze.exe today! Come back tomorrow to keep your streak and get even bigger rewards!', feature: true },
  { id: 'winter', subject: 'Event: Winter Festival', preview: 'A new limited-time event has begun!', time: 'Today', tab: 'System', icon: '📣', from: 'Caze.exe Events', body: 'The Winter Festival is live. Complete event tasks, collect seasonal rewards and invite friends to play together.' },
  { id: 'room', subject: 'Room Invitation', preview: 'VelvetRose invited you to a room!', time: 'Yesterday', tab: 'Invites', icon: '✉️', from: 'VelvetRose', body: 'Your friend is waiting in Cherry Lounge. Join the room when you are ready for a few friendly rounds.' },
  { id: 'pass', subject: 'Battle Pass Progress', preview: 'You completed a new task!', time: 'Yesterday', tab: 'Rewards', icon: '🎁', from: 'Battle Pass', body: 'Nice work — a new Battle Pass reward is ready to collect in your progress track.' },
  { id: 'premium', subject: 'Premium Rewards', preview: 'Your Premium bonus has been delivered!', time: 'Nov 24', tab: 'Rewards', icon: '♛', from: 'Premium Club', body: 'Your weekly Premium Club bonus has arrived. Thank you for being part of the club.' },
  { id: 'update', subject: 'Game Update v0.9.2', preview: 'Patch notes and improvements.', time: 'Nov 23', tab: 'System', icon: '📣', from: 'Caze.exe Team', body: 'A fresh update is ready with small visual improvements and new ways to explore the community.' },
  { id: 'request', subject: 'Friend Request', preview: 'StarPlayer wants to add you as a friend!', time: 'Nov 22', tab: 'Invites', icon: '✉️', from: 'StarPlayer', body: 'StarPlayer sent you a friend request. Open the Friends page to accept, decline or send a quick message.' },
  { id: 'thanks', subject: 'Compensation', preview: 'Thank you for your patience!', time: 'Nov 21', tab: 'Rewards', icon: '🎁', from: 'Caze.exe System', body: 'A small thank-you gift is waiting in your account. We appreciate your patience and hope you enjoy the games.' },
]

function MailboxPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const recipient = searchParams.get('to')
  const [tab, setTab] = useState<'Inbox' | 'System' | 'Rewards' | 'Invites' | 'Archive'>('Inbox')
  const [selectedId, setSelectedId] = useState('daily')
  const [claimed, setClaimed] = useState(false)
  const [archived, setArchived] = useState<string[]>([])
  const [notice, setNotice] = useState('')
  const visible = mailboxMessages.filter(message => tab === 'Archive' ? archived.includes(message.id) : tab === 'Inbox' ? !archived.includes(message.id) : message.tab === tab && !archived.includes(message.id))
  const active = mailboxMessages.find(message => message.id === selectedId) ?? mailboxMessages[0]
  const selectMessage = (id: string) => { setSelectedId(id); setNotice('') }
  const archiveActive = () => {
    setArchived(items => items.includes(active.id) ? items : [...items, active.id])
    setNotice(active.subject + ' moved to Archive.')
  }
  const claimReward = () => {
    setClaimed(true)
    setNotice('Daily reward collected in this local preview.')
  }

  return <div className="mail-reference-page">
    <nav className="mail-reference-tabs" aria-label="Mailbox folders">
      {([{ id: 'Inbox', label: '✉  Inbox (3)' }, { id: 'System', label: '📣  System' }, { id: 'Rewards', label: '🎁  Rewards' }, { id: 'Invites', label: '♟  Invites' }, { id: 'Archive', label: '▣  Archive' }] as const).map(folder => <button key={folder.id} className={tab === folder.id ? 'selected' : ''} onClick={() => setTab(folder.id)}>{folder.label}</button>)}
    </nav>
    {recipient && <div className="mail-reference-notice"><Mail size={13}/> Quick reply for <b>{recipient}</b><button onClick={() => { setSearchParams({}); setNotice('Reply draft closed.') }}>×</button></div>}
    <div className="mail-reference-workspace">
      <section className="mail-reference-list" aria-label="Messages">
        {visible.length ? visible.map(message => <button className={'mail-reference-row ' + (active.id === message.id ? 'selected' : '')} key={message.id} onClick={() => selectMessage(message.id)}><span className="mail-reference-icon">{message.icon}</span><span className="mail-reference-copy"><b>{message.subject}</b><small>{message.preview}</small></span><small className="mail-reference-time">{message.time}</small>{message.id === 'daily' && !claimed && <i/>}</button>) : <div className="mail-reference-empty">No messages in this folder.</div>}
        <footer className="mail-reference-pagination"><button onClick={() => setNotice('Previous message page is not available in this preview.')}>‹</button><b>1 / 5</b><button onClick={() => setNotice('Next message page is not available in this preview.')}>›</button></footer>
      </section>
      <article className="mail-reference-detail">
        <header><span>{active.icon}</span><h1>{active.subject}</h1><aside><b>From: {active.from}</b><small>Date: Today, 09:00</small></aside></header>
        <div className={'mail-reference-banner ' + (!active.feature ? 'alternate' : '')}>
          <span className="mail-banner-person" aria-hidden="true">♠</span><div><small>{active.feature ? 'YOUR DAILY BONUS' : 'CAZE.EXE MESSAGE'}</small><h2>{active.feature ? 'Daily\nReward!' : active.subject}</h2></div><span className="mail-banner-gift" aria-hidden="true">🎁</span><i aria-hidden="true">✦　✧　✦</i>
        </div>
        <p className="mail-reference-body">Hello, GoroSeracapo!<br/>{active.body} ♡</p>
        {active.feature && <div className="mail-reference-rewards"><div><span>🪙</span><b>Coins<br/><small>× 1,000</small></b></div><div><span>💎</span><b>Gems<br/><small>× 50</small></b></div><div><span>⭐</span><b>XP<br/><small>× 500</small></b></div><div><span>🎟️</span><b>Spin Ticket<br/><small>× 1</small></b></div></div>}
        <div className="mail-reference-actions">{active.feature ? <button className={claimed ? 'claimed' : ''} onClick={claimReward}>{claimed ? <><Check size={17}/> Rewards Claimed</> : <><Gift size={17}/> Claim Rewards</>}</button> : <button onClick={() => setNotice('Reply prepared for ' + active.from + ' in this local preview.')}><Send size={16}/> Reply to message</button>}<button className="mail-archive-button" aria-label="Archive message" onClick={archiveActive}><Archive size={15}/></button></div>
        {notice && <p className="mail-reference-status"><CheckCircle2 size={13}/>{notice}<button aria-label="Dismiss notice" onClick={() => setNotice('')}><X size={13}/></button></p>}
      </article>
    </div>
  </div>
}

type InventoryItem = {
  name: string
  category: 'Avatars' | 'Frames' | 'Banners' | 'Effects' | 'Consumables'
  rarity: 'Common' | 'Rare' | 'Epic'
  icon: string
  description: string
  favorite?: boolean
  equipped?: boolean
}

const cosmeticItems: InventoryItem[] = [
  { name: "Wolf's Prestige Frame", category: 'Frames', rarity: 'Epic', icon: '🌹', description: 'A special frame for those who play with style.', favorite: true, equipped: true },
  { name: 'Goro Rey Avatar', category: 'Avatars', rarity: 'Rare', icon: '🃏', description: 'A royal roulette host portrait.', favorite: true },
  { name: 'Night City Banner', category: 'Banners', rarity: 'Epic', icon: '🌃', description: 'Casino lights above the city skyline.', favorite: true },
  { name: 'Velvet Frame', category: 'Frames', rarity: 'Rare', icon: '🖼️', description: 'A gold-trimmed velvet collector frame.', favorite: true },
  { name: 'Cherry Luck', category: 'Effects', rarity: 'Common', icon: '🍒', description: 'A lucky cherry effect for your profile.', favorite: true },
  { name: 'Heart Ribbon', category: 'Effects', rarity: 'Rare', icon: '🎀', description: 'A sweet ribbon flourish.', favorite: true },
  { name: 'Lucky Shades', category: 'Avatars', rarity: 'Common', icon: '🕶️', description: 'A confident look for the lobby.', favorite: true },
  { name: 'Hot Cocoa', category: 'Consumables', rarity: 'Common', icon: '☕', description: 'A warm break between rounds.', favorite: true },
  { name: 'Ace Display', category: 'Banners', rarity: 'Rare', icon: '🂡', description: 'A sharp card-table banner.', favorite: true },
  { name: 'Crown of Luck', category: 'Avatars', rarity: 'Epic', icon: '👑', description: 'A crown for a proven winner.', favorite: true },
  { name: 'Top Cat Charm', category: 'Avatars', rarity: 'Common', icon: '🐱', description: 'The Caze.exe mascot charm.', favorite: true },
  { name: 'Lucky Paw', category: 'Effects', rarity: 'Common', icon: '🐾', description: 'A tiny lucky paw trail.', favorite: true },
  { name: 'Ruby Chip', category: 'Consumables', rarity: 'Rare', icon: '🔴', description: 'A polished chip from the high-roller table.', favorite: true },
  { name: 'Bow Spark', category: 'Effects', rarity: 'Rare', icon: '🎀', description: 'A festive bow sparkle.', favorite: true },
  { name: 'Star Burst', category: 'Effects', rarity: 'Common', icon: '✨', description: 'Golden stars around your profile.', favorite: true },
  { name: 'Rose Emblem', category: 'Frames', rarity: 'Rare', icon: '🌹', description: 'A romantic rose detail for collectors.', favorite: true },
  { name: 'Candy Wheel', category: 'Consumables', rarity: 'Common', icon: '🎡', description: 'A playful wheel token.', favorite: true },
  { name: 'Dice Charm', category: 'Consumables', rarity: 'Common', icon: '🎲', description: 'A tiny charm for every table.', favorite: true },
]

function InventoryPage() {
  const categories = [{ id: 'All Items', label: 'All Items', count: 142, icon: '✦' }, { id: 'Avatars', label: 'Avatars', count: 36, icon: '♟' }, { id: 'Frames', label: 'Frames', count: 18, icon: '▣' }, { id: 'Banners', label: 'Banners', count: 12, icon: '▤' }, { id: 'Effects', label: 'Effects', count: 10, icon: '✧' }, { id: 'Consumables', label: 'Consumables', count: 24, icon: '♨' }] as const
  const [category, setCategory] = useState<(typeof categories)[number]['id']>('All Items')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('Newest')
  const [selected, setSelected] = useState(cosmeticItems[0].name)
  const [notice, setNotice] = useState('')
  const selectedItem = cosmeticItems.find(item => item.name === selected) ?? cosmeticItems[0]
  const visibleItems = cosmeticItems.filter(item => (category === 'All Items' || item.category === category) && item.name.toLowerCase().includes(query.toLowerCase())).sort((a, b) => sort === 'A–Z' ? a.name.localeCompare(b.name) : 0)

  return <div className="inventory-reference-page">
    <section className="inventory-reference-hero">
      <span className="inventory-hero-host" aria-hidden="true">♠</span><div><small>YOUR COLLECTION</small><h1>Inventory</h1><p>All your items, cosmetics<br/>and collections!</p></div><span className="inventory-hero-chest" aria-hidden="true">🎁</span><i aria-hidden="true">✦　♡　✦</i>
    </section>
    <nav className="inventory-reference-tabs" aria-label="Inventory categories">{categories.map(item => <button key={item.id} className={category === item.id ? 'selected' : ''} onClick={() => setCategory(item.id)}><span>{item.icon}</span>{item.label} ({item.count})</button>)}</nav>
    <div className="inventory-reference-tools"><label><Search size={14}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search in inventory..."/></label><span>Sort:</span><select aria-label="Sort inventory" value={sort} onChange={event => setSort(event.target.value)}><option>Newest</option><option>A–Z</option></select><button aria-label="List view">☷</button><button className="selected" aria-label="Grid view">▦</button></div>
    <div className="inventory-reference-content">
      <section className="inventory-reference-grid-panel"><div className="inventory-reference-grid">{visibleItems.map(item => <button key={item.name} className={'inventory-reference-card ' + (selected === item.name ? 'selected ' : '') + 'rarity-' + item.rarity.toLowerCase()} onClick={() => { setSelected(item.name); setNotice('') }}><span className="inventory-card-art">{item.icon}</span>{item.favorite && <i>♡</i>}</button>)}</div>{!visibleItems.length && <div className="inventory-reference-empty">No items found in this category.</div>}<footer><button onClick={() => setNotice('Previous inventory page is not available in this preview.')}>‹</button><b>1 / 6</b><button onClick={() => setNotice('Next inventory page is not available in this preview.')}>›</button><span>Items: <b>142 / 500</b></span><button aria-label="Add inventory space" onClick={() => setNotice('Inventory capacity upgrade is a local preview.')}>+</button></footer></section>
      <aside className="inventory-reference-detail"><header><span>★ Item Details</span><b>□ ×</b></header><div className={'inventory-detail-art rarity-' + selectedItem.rarity.toLowerCase()}><span>{selectedItem.icon}</span><i>✦</i><b>♡</b></div><h2>{selectedItem.name}</h2><div className="inventory-detail-tags"><span>▣ Profile Frame</span><span>{selectedItem.rarity}</span></div><p>{selectedItem.description}</p><button className={selectedItem.equipped ? 'equipped' : ''} onClick={() => setNotice(selectedItem.name + (selectedItem.equipped ? ' is already equipped.' : ' equipped in this local preview.'))}>{selectedItem.equipped ? <><Check size={16}/> Equipped</> : <><Check size={16}/> Equip</>}</button><button className="inventory-favorite" onClick={() => setNotice(selectedItem.name + ' added to favorites locally.')}><span>♡</span> Add to Favorites</button>{notice && <small className="inventory-reference-notice"><CheckCircle2 size={12}/>{notice}<button aria-label="Dismiss notice" onClick={() => setNotice('')}><X size={12}/></button></small>}</aside>
    </div>
  </div>
}

type ShopCosmetic = { name: string; category: 'Avatars' | 'Frames' | 'Banners' | 'Effects' | 'Consumables'; icon: string; art?: string; price: string; oldPrice?: string; rarity: string; description: string; profileCosmetic?: { kind: ProfileCosmeticKind; id: string } }
const shopItems: ShopCosmetic[] = [
  { name: 'Slot Frame', category: 'Frames', icon: '🎰', art: '/assets/game-art/slots.png', price: '2,200', rarity: 'Rare', description: 'A cherry-bright frame for your profile.', profileCosmetic: { kind: 'frame', id: 'slot-frame' } },
  { name: 'Night City', category: 'Banners', icon: '🌃', art: '/assets/header-city-background.png', price: '1,800', rarity: 'Epic', description: 'A skyline glowing after dark.' },
  { name: 'Caze Avatar', category: 'Avatars', icon: '🐱', art: '/assets/game-art/cat.png', price: '1,200', rarity: 'Rare', description: 'The lucky mascot joins your profile.', profileCosmetic: { kind: 'avatar', id: 'caze-avatar' } },
  { name: 'Heart Effect', category: 'Effects', icon: '💗', price: '1,500', rarity: 'Rare', description: 'A little love around your profile.' },
  { name: 'Dice Charm', category: 'Consumables', icon: '🎲', art: '/assets/game-art/dice.png', price: '800', rarity: 'Common', description: 'A lucky charm for the next table.' },
  { name: 'Cherry Drink', category: 'Consumables', icon: '🍹', price: '600', rarity: 'Common', description: 'A sweet refreshment between games.' },
]
const featuredHosts: Array<{ name: string; game: GameId; price: string; role: string; avatarId: string }> = [
  { name: 'Goro Rey', game: 'wheel', price: '7,500', role: 'Wheel of Fortune Host', avatarId: 'goro-rey' },
  { name: 'Velvet', game: 'poker', price: '7,500', role: 'Poker Host', avatarId: 'velvet' },
  { name: 'Milo', game: 'slots', price: '6,800', role: 'Slots Host', avatarId: 'milo' },
]
const shopCategories = ['Featured', 'Characters', 'Avatars', 'Frames', 'Banners', 'Effects', 'Consumables']

function ShopPage() {
  const [tab, setTab] = useState('Featured')
  const [selectedHost, setSelectedHost] = useState<GameId>('wheel')
  const [query, setQuery] = useState('')
  const [notice, setNotice] = useState('')
  const [dealBought, setDealBought] = useState(false)
  const [profileInventory, setProfileInventory] = useState(readProfileInventory)
  const filteredItems = shopItems.filter(item => (tab === 'Featured' || tab === 'Characters' || item.category === tab) && item.name.toLowerCase().includes(query.toLowerCase()))
  const visibleHosts = featuredHosts.filter(host => host.name.toLowerCase().includes(query.toLowerCase()))
  const selectedCharacter = gameCharacters[selectedHost]
  const selectedHostDetails = featuredHosts.find(host => host.game === selectedHost)
  const selectedHostOwned = Boolean(selectedHostDetails && profileInventory.avatarIds.includes(selectedHostDetails.avatarId))
  const chooseHost = (game: GameId) => { setSelectedHost(game); setNotice('') }
  const buy = (name: string, price: string) => setNotice(name + ' · ' + price + ' Coins. Purchase is a local preview.')
  const buyProfileCosmetic = (name: string, price: string, kind: ProfileCosmeticKind, id: string) => {
    const inventory = readProfileInventory()
    const ownedIds = kind === 'avatar' ? inventory.avatarIds : inventory.frameIds
    if (ownedIds.includes(id)) { setNotice(name + ' is already in your collection.'); return }
    setProfileInventory(grantProfileCosmetic(kind, id))
    setNotice(name + ' · ' + price + ' Coins. Added to your ' + (kind === 'avatar' ? 'Avatar' : 'Frame') + ' collection.')
  }
  const buyShopItem = (item: ShopCosmetic) => item.profileCosmetic
    ? buyProfileCosmetic(item.name, item.price, item.profileCosmetic.kind, item.profileCosmetic.id)
    : buy(item.name, item.price)
  const buyFeaturedCharacter = () => {
    if (selectedHostDetails) buyProfileCosmetic(selectedHostDetails.name, selectedHostDetails.price, 'avatar', selectedHostDetails.avatarId)
  }

  return <div className="shop-reference-page">
    <main className="shop-reference-main">
      <section className="shop-reference-hero"><span className="shop-hero-host" style={characterImageStyle(gameCharacters.wheel)} aria-hidden="true"/><div><small>NEW ARRIVALS</small><h1>Shop</h1><p>Characters, cosmetics,<br/>frames and more! ♡</p></div><span className="shop-hero-gift" aria-hidden="true">🎁</span><i>✦　♡　✦</i></section>
      <nav className="shop-reference-tabs" aria-label="Shop categories">{shopCategories.map((category, index) => <button key={category} className={tab === category ? 'selected' : ''} onClick={() => setTab(category)}><span>{['✦', '♟', '♙', '▣', '▤', '✧', '♨'][index]}</span>{category}</button>)}</nav>
      <div className="shop-reference-search"><label><Search size={13}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search characters and items..."/></label><span className="portal-currency"><Coins size={13}/>12,580</span></div>
      {tab === 'Featured' || tab === 'Characters' ? <div className="shop-featured-layout">
        <section className="shop-featured-panel"><header><span>★ Featured Characters</span><button onClick={() => setTab('Characters')}>View All <ChevronRight size={12}/></button></header><div className="shop-host-cards">{visibleHosts.map(host => <button key={host.name} className={'shop-host-card ' + (selectedHost === host.game ? 'selected' : '')} onClick={() => chooseHost(host.game)}><span className="shop-host-art" style={characterImageStyle(gameCharacters[host.game])}><i>Character</i><b>♡</b><strong>{host.name}</strong></span><span className="shop-host-price"><Coins size={11}/>{host.price}</span></button>)}</div></section>
        {tab === 'Featured' && <section className="shop-daily-deal"><header><span>★ Daily Deal</span><small>◷ 18:24:09</small></header><div className="daily-deal-art"><span>🕶️</span><b>-30%</b></div><h3>Vintage Shades</h3><div className="daily-deal-price"><s>2,800</s><button onClick={() => { setDealBought(true); buy('Vintage Shades', '1,900') }}><Coins size={11}/>{dealBought ? 'Owned' : '1,900'}</button></div></section>}
      </div> : <section className="shop-category-panel"><header><span>★ {tab}</span><small>{filteredItems.length} items</small></header><div className="shop-popular-grid">{filteredItems.map(item => <ShopItemCard item={item} key={item.name} onBuy={buyShopItem} owned={Boolean(item.profileCosmetic && (item.profileCosmetic.kind === 'avatar' ? profileInventory.avatarIds : profileInventory.frameIds).includes(item.profileCosmetic.id))}/>)}</div></section>}
      {tab === 'Featured' && <section className="shop-popular-panel"><header><span>★ Popular Items</span><button onClick={() => setTab('Avatars')}>View All <ChevronRight size={12}/></button></header><div className="shop-popular-grid">{filteredItems.map(item => <ShopItemCard item={item} key={item.name} onBuy={buyShopItem} owned={Boolean(item.profileCosmetic && (item.profileCosmetic.kind === 'avatar' ? profileInventory.avatarIds : profileInventory.frameIds).includes(item.profileCosmetic.id))}/>)}</div></section>}
      {notice && <p className="shop-reference-notice"><CheckCircle2 size={12}/>{notice}<button aria-label="Dismiss notice" onClick={() => setNotice('')}><X size={12}/></button></p>}
    </main>
    <aside className="shop-character-preview"><header><span>♟ Character Preview</span><b>□ ×</b></header><div className="shop-preview-art" style={characterImageStyle(selectedCharacter)}><button aria-label="Previous character" onClick={() => chooseHost(selectedHost === 'wheel' ? 'poker' : selectedHost === 'poker' ? 'slots' : 'wheel')}>‹</button><button aria-label="Next character" onClick={() => chooseHost(selectedHost === 'wheel' ? 'slots' : selectedHost === 'slots' ? 'poker' : 'wheel')}>›</button></div><h2>{selectedHostDetails?.name}</h2><div className="shop-preview-tags"><span>🎮 Playable Character</span><span>★ Epic</span></div><p>A charismatic game host who always plays to win. ♡</p><div className="shop-preview-buy"><button disabled={selectedHostOwned} onClick={buyFeaturedCharacter}><Coins size={14}/>{selectedHostOwned ? 'Owned' : selectedHostDetails?.price ?? '7,500'}</button><button aria-label="Add character to cart" onClick={() => setNotice('Character added to cart in this local preview.')}><ShoppingBag size={16}/></button></div></aside>
  </div>
}

function ShopItemCard({ item, onBuy, owned = false }: { item: ShopCosmetic; onBuy: (item: ShopCosmetic) => void; owned?: boolean }) {
  return <article className="shop-popular-item"><button className="shop-item-art-ref" aria-label={'View ' + item.name}>{item.art ? <img src={item.art} alt=""/> : item.icon}</button><b>{item.name}</b><button className="shop-item-buy" disabled={owned} onClick={() => onBuy(item)}>{owned ? <><Check size={10}/>Owned</> : <><Coins size={10}/>{item.price}</>}</button></article>
}

function PremiumPage() {
  const [notice, setNotice] = useState('')
  const benefits = [
    ['🎁', 'Daily Login Reward', '×1', '×3'],
    ['🪙', 'Coins from games', '+0%', '+50%'],
    ['💎', 'XP Gain', '+0%', '+50%'],
    ['👑', 'Battle Pass (Premium Track)', '—', '✓'],
    ['🎮', 'Exclusive Characters', '—', '✓'],
    ['👗', 'Premium Cosmetics', 'Limited', 'Full Access'],
    ['🎀', 'Monthly Gift', '—', '✓'],
    ['🚫', 'Ad-free Experience', '—', '✓'],
    ['⭐', 'Premium Badge & Profile Flair', '—', '👑'],
  ]
  const featured = [
    ['Exclusive Characters', '🎭'],
    ['Special Cosmetics', '👕'],
    ['More Rewards', '🌟'],
    ['Faster Progress', '💎'],
    ['No Ads', '🚫'],
  ]
  return <div className="premium-reference-page">
    <main className="premium-reference-main">
      <section className="premium-membership-overview">
        <div className="premium-character-art" style={characterImageStyle(gameCharacters.wheel)}>
          <span className="premium-character-mark"><Crown size={20} fill="currentColor"/></span>
          <div className="premium-character-caption"><small>PREMIUM HOST</small><b>Goro Rey</b></div>
        </div>
        <div className="premium-offer-content">
          <header className="premium-wordmark">
            <Crown size={48} fill="currentColor"/>
            <div><small>CAZE.EXE MEMBERSHIP</small><h1>Premium</h1><p>Upgrade your Caze.exe experience<br/>and get exclusive benefits! ♡</p></div>
            <span>✦　✧　✦</span>
          </header>
          <section className="premium-benefit-table" aria-label="Premium benefits comparison">
            <header><b>Benefits</b><span>Free</span><strong>Premium <Crown size={14} fill="currentColor"/></strong></header>
            {benefits.map(([icon, title, free, premium]) => <div className="premium-benefit-row" key={title}><span>{icon}</span><b>{title}</b><span>{free}</span><strong>{premium === '✓' ? <Check size={17}/> : premium}</strong></div>)}
          </section>
        </div>
      </section>
      <section className="premium-featured-panel">
        <header><span>★ Premium Featured</span><small>MEMBER EXTRAS</small></header>
        <div className="premium-featured-grid">{featured.map(([title, icon]) => <article key={title}><span>{icon}</span><b>{title}</b></article>)}</div>
      </section>
    </main>
    <aside className="premium-reference-rail">
      <section className="premium-rail-panel premium-exclusive-panel">
        <header><span><Sparkles size={15}/> Exclusive Rewards</span></header>
        <div className="premium-exclusive-grid">
          <div className="premium-exclusive-character" style={characterImageStyle(gameCharacters.crash)}><b>Velvet</b></div>
          <div><span>🌹</span><b>Rose Frame</b></div>
          <div><span>👑</span><b>Premium Card</b></div>
        </div>
      </section>
      <section className="premium-rail-panel premium-monthly-panel">
        <header><span><Gift size={15}/> Monthly Premium Gift</span></header>
        <b className="premium-monthly-title">Get a special gift every 30 days!</b>
        <div className="premium-gift-showcase"><span>👑</span><span>🪙</span><span>💎</span><span>🎁</span></div>
      </section>
      <section className="premium-rail-panel premium-plan-panel">
        <header><span><Crown size={15} fill="currentColor"/> Choose Your Plan</span></header>
        <div className="premium-plan-card">
          <h2><Crown size={28} fill="currentColor"/> Premium — 30 Days <span>★</span></h2>
          <p>All Premium benefits for 30 days.</p>
          <div className="premium-plan-purchase"><button onClick={() => setNotice('Premium checkout is a visual preview and is not enabled yet.')}><Coins size={21}/>9,900</button><span><b>30</b><small>Days</small></span></div>
        </div>
        {notice && <small className="premium-plan-notice" role="status">{notice}</small>}
      </section>
    </aside>
  </div>
}

function BattlePassPage() {
  const [premium, setPremium] = useState(false)
  const [claimed, setClaimed] = useState<number[]>([])
  const rewardViewport = useRef<HTMLDivElement>(null)
  const levels = Array.from({ length: 50 }, (_, index) => index + 1)
  const freeReward = (level: number) => level % 5 === 0 ? `${level * 100} Coins` : ['Coins', 'Sticker', 'XP', 'Token', 'Frame'][level % 5]
  const premiumReward = (level: number) => ['Banner', 'Gems', 'Character', 'Frame', 'Premium Crate'][level % 5]
  return <>
    <div className="ref-page battle-ref">
      <section className="ref-hero" aria-label="Battle Pass season banner"/>
      <aside className="ref-season"><header>★ Season 5: Velvet Gamble</header><div className="ref-art"/><b>Season Duration: Nov 1 – Dec 1</b><span>Remaining: 24d 16h</span></aside>
      <section className="ref-progress"><b>Battle Pass XP</b><strong>2,400 / 3,000 XP</strong><ProgressBar value={2400} max={3000} label="Battle pass XP"/><button onClick={() => setPremium(!premium)}>{premium ? 'Premium Pass Active' : 'Buy Premium Pass'}</button><span><small>Lv.</small>24</span></section>
      <div className="ref-track-viewport" ref={rewardViewport} aria-label="Battle pass rewards, levels 1 to 50"><section className="ref-track"><header><span>Level</span>{levels.map(level=><b className={level===24?'current':''} key={level}>Lv.{level}</b>)}</header><div className="ref-reward-row"><strong>Free</strong>{levels.map(level=><button key={level} disabled={level>24} onClick={()=>setClaimed(claimed.includes(level)?claimed.filter(item=>item!==level):[...claimed,level])} className={`${level<=24?'unlocked':''} ${claimed.includes(level)?'claimed':''}`} aria-label={`Free reward level ${level}, ${freeReward(level)}`}><i className="ref-art"/><b>{claimed.includes(level)?'✓ ':''}{freeReward(level)}</b></button>)}</div><div className="ref-reward-row premium-row"><strong>Premium</strong>{levels.map(level=><button key={level} aria-label={`Premium reward level ${level}, ${premiumReward(level)}`}><i className="ref-art"/><b>{premiumReward(level)}</b></button>)}</div></section></div>
      <section className="ref-tasks"><header>★ Season Tasks</header>{[['Win 5 games in any mode','3 / 5','500 XP'],['Play 10 rounds of Poker','10 / 10','1,000 XP'],['Earn 50,000 Coins','32,000 / 50,000','1,500 XP']].map(([t,p,r])=><div key={t}><b>{t}</b><ProgressBar value={p.startsWith('3')?3:p.startsWith('10')?10:32} max={p.startsWith('3')?5:p.startsWith('10')?10:50} label={t}/><span>{p}</span><strong>{r}</strong></div>)}</section>
      <section className="ref-bp-promo ref-bp-next-banner"><header>↗ Coming Next</header><div className="ref-art"/><div><small>NEXT SEASON</small><h2>Coming Next</h2><p>A new season, new rewards and fresh challenges are on the way.</p></div></section>
      <section className="ref-bp-promo ref-bp-ad"><header>★ Featured Season</header><div className="ref-art"/><div><small>CAZE.EXE SEASON</small><h2>Season: Velvet Gamble</h2><p>Unlock the full reward track and collect exclusive season rewards.</p><button onClick={() => setPremium(true)}>Explore Season</button></div></section>
    </div>
  </>
}

const eventItems = [
  { title: 'Casino Nights', subtitle: 'Season 03 · 12 days left', status: 'Active', icon: '🎰', color: 'wine' },
  { title: 'Mahjong Tile Hunt', subtitle: 'Daily challenge · 1 tile found', status: 'Active', icon: '🀄', color: 'gold' },
  { title: 'Winter Lights', subtitle: 'Starts Dec 01', status: 'Upcoming', icon: '❄️', color: 'blue' },
  { title: 'Lucky Screenshot Sunday', subtitle: 'Community event archive', status: 'Archive', icon: '📸', color: 'plum' },
]
function EventsPage() {
  const [tab, setTab] = useState('All Events')
  const visible = eventItems.filter(event => tab === 'All Events' || event.status === tab.replace(/s$/, ''))
  return <>
    <div className="ref-page events-ref">
      <section className="ref-hero"><div className="ref-art"/><div><small>LIMITED TIME · SEASON 5</small><h1>Events Hub</h1><p>Limited-time events, unique rewards and special games!</p></div></section>
      <div className="portal-toolbar"><Tabs options={['All Events', 'Active', 'Upcoming', 'Archive']} value={tab} onChange={setTab}/></div>
      <section className="ref-feature-event">
        <StatusPill tone="gold">★ Main Event</StatusPill>
        <div className="ref-feature-event-side">
          <span className="ref-event-remaining">◷ Remaining: 24d 16h</span>
          <div className="ref-reward-tiles">{['Character', 'Frame', 'Crown'].map(x => <i className="ref-art" key={x} title={x}/>)}</div>
          <button>Go to Event <ChevronRight size={16}/></button>
        </div>
      </section>
      <div className="ref-events-bottom">
        <section className="ref-event-list" aria-label="Events">
          {visible.map(event => <article key={event.title}><i className="ref-art"/><div><b>{event.title}</b><small>{event.subtitle}</small></div><button aria-label={'Open ' + event.title}>›</button></article>)}
        </section>
        <section className="ref-gacha">
          <header>Event Gacha · Velvet Collection</header>
          <div className="ref-gacha-items">{['Host A', 'Host B', 'Host C'].map(x => <i className="ref-art" key={x} title={x}/>)}</div>
          <button className="ref-gacha-info" type="button" disabled aria-label="Gacha information">i</button>
          <button className="ref-gacha-pull" type="button" disabled>Pull ×1 D100</button>
          <button className="ref-gacha-pull" type="button" disabled>Pull ×10 D900</button>
        </section>
      </div>
      <section className="ref-event-info">
        <header>★ Event Info</header>
        <div className="ref-event-info-main"><div className="ref-art"/><div><h3>Velvet Night Carnival</h3><p>A special seasonal event with limited games, tasks and exclusive rewards!</p></div></div>
        <div className="ref-event-rewards"><b>Rewards Include</b><div>{['Character', 'Frame', 'Crown', 'Drink'].map(x => <i className="ref-art" key={x} title={x}/>)}</div></div>
      </section>
      <section className="ref-event-tasks">
        <header>▦ Event Tasks</header>
        {[['Play event games 5 times', '3 / 5'], ['Win 3 rounds in any mode', '1 / 3'], ['Collect 1,000 event tokens', '650 / 1,000']].map(([title, progress]) => <article key={title}><b>{title}</b><small>{progress}</small><ProgressBar value={3} max={5} label={title}/></article>)}
      </section>
    </div>
  </>
}

function TasksPage() {
  const [done, setDone] = useState<number[]>([])
  const [spins, setSpins] = useState(0)
  const taskList = [['Play 3 games in any mode', '1 / 3', '500'], ['Win 1 round', '0 / 1', '1,000'], ['Send a friend request', '0 / 1', '200'], ['Claim the Daily Spin', spins > 0 ? '1 / 1' : '0 / 1', '300']]
  return <>
    <div className="ref-page tasks-ref"><section className="ref-calendar"><div className="ref-art"/><div><header>★ Daily Login Calendar</header><p>Log in every day to get rewards!<br/>Current Streak: 5 days</p></div><div className="ref-days">{['1,000 Coins','3 Potions','5 Dice','50 Gems','1 Ticket','Daily Gift','Character'].map((x,i)=><div className={i<5?'claimed':''} key={x}><small>Day {i+1}</small><i className="ref-art"/><b>{x}</b></div>)}</div></section>
      <div className="ref-task-grid"><section className="ref-daily-spin"><header>★ Daily Spin</header><div className="ref-art spin-placeholder"/><p>Spin once per day<br/>for a random reward!</p><button onClick={()=>setSpins(spins+1)}>{spins?'Spin Again':'Spin Now!'} ›</button></section><section className="ref-daily-list"><header>♨ Daily Tasks <small>Refresh in: 16:24:09</small></header>{taskList.map(([title,progress,reward],i)=><article key={title}><i className="ref-art"/><b>{title}</b><small>{done.includes(i)?'Complete':progress}</small><ProgressBar value={done.includes(i)?1:i===0?1:0} max={i===0?3:1} label={title}/><strong>{reward}</strong><button className="task-claim" onClick={()=>setDone(done.includes(i)?done.filter(x=>x!==i):[...done,i])}>{done.includes(i)?'✓':'›'}</button></article>)}</section></div>
      <div className="ref-task-grid lower"><section className="ref-streak"><header>♨ Streak Rewards</header><p>Log in several days in a row<br/>to get bigger rewards!</p><div>{['3 Days','7 Days','14 Days','21 Days','28 Days'].map((x,i)=><article key={x}><b>{x}</b><i className="ref-art"/><small>{['2,000 Coins','Gift Box','300 Gems','Profile Frame','Character'][i]}</small></article>)}</div></section><section className="ref-week-tasks"><header>▦ Weekly Tasks <small>Refresh in: 6d 16h</small></header>{[['Complete 15 daily tasks','5 / 15','2,000 XP'],['Play 10 games','3 / 10','2,000 XP'],['Win 5 games','1 / 5','100 Gems']].map(([x,p,r])=><article key={x}><i className="ref-art"/><b>{x}</b><ProgressBar value={done.length} max={5} label={x}/><small>{p}</small><strong>{r}</strong></article>)}</section></div>
      </div>
  </>
}

const leaderboardRows = [
  { rank: 1, name: 'VelvetJack', score: '2,845,300', game: 'Slots', icon: 'V' },
  { rank: 2, name: 'RazeWolf', score: '2,611,920', game: 'Poker', icon: 'R' },
  { rank: 3, name: 'Margo.exe', score: '2,509,470', game: 'Mahjong', icon: 'M' },
  { rank: 4, name: 'NoirCrown', score: '2,480,000', game: 'Blackjack', icon: 'N' },
  { rank: 5, name: 'LuckyBunny', score: '2,372,580', game: 'Slots', icon: 'L' },
  { rank: 6, name: 'CigarBear', score: '2,301,260', game: 'Dice', icon: 'C' },
  { rank: 7, name: 'CitrusShot', score: '2,284,110', game: 'Roulette', icon: 'C' },
  { rank: 8, name: 'PixelHunk', score: '2,201,980', game: 'Poker', icon: 'P' },
  { rank: 9, name: 'AstraDice', score: '2,165,430', game: 'Dice', icon: 'A' },
  { rank: 10, name: 'GoroSeracap', score: '2,140,000', game: 'Mixed', icon: 'G' },
]
function LeaderboardPage() {
  const [tab, setTab] = useState('Overall')
  return <>
    <div className="ref-page leaderboard-ref"><section className="ref-hero"><div className="ref-art"/><div><small>SEASON 5 · VELVET GAMBLE</small><h1>Leaderboard</h1><p>Compete, climb the ranks and prove your luck!</p></div></section><div className="portal-toolbar"><Tabs options={['Overall', 'Weekly', 'Monthly', 'Biggest Wins', 'Events']} value={tab} onChange={setTab}/></div>
      <div className="ref-leader-layout"><section className="ref-rank-table"><header><span>#</span><span>Player</span><span>Level</span><span>Total Points ♛</span></header>{leaderboardRows.map(row=><article className={'rank-'+row.rank} key={row.name}><b>{row.rank}</b><div><i className="ref-avatar">{row.icon}</i><strong>{row.name}</strong>{row.rank===1&&<Crown size={16}/>}</div><span>Lv.{117-row.rank}</span><strong>{row.score}</strong></article>)}<article className="you-row"><b>42</b><div><i className="ref-avatar">G</i><strong>You · GoroSeracapo</strong></div><span>Lv.42</span><strong>2,140,000</strong></article></section>
      <aside className="ref-leader-side"><section><header>♛ Your Rank</header><div className="ref-your-rank"><i className="ref-avatar">G</i><b>GoroSeracap</b><strong>#10</strong><small>Total Points</small><strong>2,140,000</strong></div></section><section><header>▦ Weekly Ranking <small>Resets in: 6d 12h</small></header>{leaderboardRows.slice(0,3).map(row=><article key={row.name}><i className="ref-avatar">{row.icon}</i><b>{row.name}</b><strong>{row.score}</strong></article>)}</section><section><header>♛ Biggest Wins</header>{leaderboardRows.slice(2,5).map((row,i)=><article key={row.name}><i className="ref-avatar">{row.icon}</i><b>{row.name}<small>{['High Roller','Poker','Roulette'][i]}</small></b><strong>{['×50,000,000','×32,000,000','×28,500,000'][i]}</strong></article>)}</section></aside></div></div>
  </>
}

const achievementRows = [
  { name: 'Lucky 7', category: 'Casino', description: 'Spin the slots seven times.', progress: 7, max: 7, reward: '+300 Coins', icon: '🎰' },
  { name: 'Social Butterfly', category: 'Social', description: 'Add five friends to your list.', progress: 3, max: 5, reward: 'Heart Frame', icon: '🦋' },
  { name: 'Tile Tactician', category: 'Games', description: 'Clear a Mahjong Solitaire layout.', progress: 1, max: 3, reward: '+500 XP', icon: '🀄' },
  { name: 'High Roller', category: 'Secret', description: 'A hidden milestone. Keep exploring.', progress: 0, max: 1, reward: '???', icon: '👑' },
  { name: 'First Steps', category: 'Collection', description: 'Collect your first cosmetic item.', progress: 1, max: 1, reward: 'Star Sticker', icon: '⭐' },
]
function AchievementsPage() {
  const [tab, setTab] = useState('All Achievements')
  const [selected, setSelected] = useState(achievementRows[0])
  const filtered = tab === 'All Achievements' ? achievementRows : achievementRows.filter(item => item.category === tab)
  return <>
    <div className="ref-page achievement-ref"><section className="ref-hero"><div className="ref-art"/><div><small>COLLECTION · MILESTONES</small><h1>Achievements</h1><p>Track progress, collect badges and claim rewards.</p></div></section><div className="portal-toolbar"><Tabs options={['All Achievements', 'Casino', 'Games', 'Social', 'Collection', 'Secret']} value={tab} onChange={setTab}/><StatusPill tone="gold">3 / 24 complete</StatusPill></div>
      <div className="achievement-page-layout"><section className="portal-panel achievement-list"><div className="portal-panel-title"><h2><Award size={16}/> {tab}</h2><small>Progress is a local preview</small></div>{filtered.map(item => <button className={'achievement-row ' + (selected.name === item.name ? 'selected' : '')} key={item.name} onClick={() => setSelected(item)}><span>{item.icon}</span><div><b>{item.name}</b><small>{item.description}</small><ProgressBar value={item.progress} max={item.max} label={item.name + ' progress'}/></div><small>{item.progress}/{item.max}</small>{item.progress === item.max && <CheckCircle2 size={17}/>}</button>)}</section><aside className="portal-panel achievement-detail"><span>{selected.icon}</span><StatusPill>{selected.category}</StatusPill><h2>{selected.name}</h2><p>{selected.description}</p><div><b>Progress</b><span>{selected.progress} / {selected.max}</span></div><ProgressBar value={selected.progress} max={selected.max} label={selected.name + ' progress'}/><div className="achievement-reward"><Gift size={15}/><b>{selected.reward}</b></div><small>Achievement rewards are visual placeholders.</small></aside></div></div>
  </>
}

const settingsTabs = ['General', 'Account', 'Privacy', 'Notifications', 'Audio', 'Interface', 'More']
function SettingsPage() {
  const [tab, setTab] = useState('General')
  const [saved, setSaved] = useState(false)
  return <>
    <div className="ref-page settings-ref"><section className="ref-hero"><div className="ref-art"/><div><small>CLIENT PREFERENCES</small><h1>Settings</h1><p>Account, gameplay, interface and more!</p></div></section><div className="portal-toolbar"><Tabs options={settingsTabs} value={tab} onChange={value => { setTab(value); setSaved(false) }}/></div>
      <div className="ref-settings-grid"><div className="ref-settings-panels"><section><header>⚙ General</header>{[['Language','English'],['Time Zone','(UTC+3) Moscow'],['Currency Display','Coins & Gems']].map(([x,v])=><label key={x}><b>{x}</b><select defaultValue={v}><option>{v}</option><option>Default</option></select></label>)}{['Launch on Startup','Remember Last Page','Auto-Check for Updates'].map(x=><label key={x}><b>{x}</b><input type="checkbox" defaultChecked/></label>)}</section><section><header>♟ Gameplay</header>{['Show Player Animations','Show Special Effects','Compact Game UI','Confirm High-Value Actions','Auto-Ready in Rooms'].map((x,i)=><label key={x}><b>{x}</b><input type="checkbox" defaultChecked={i!==2&&i!==4}/></label>)}</section><section><header>▣ Interface</header><label><b>UI Scale</b><input type="range" defaultValue="70"/></label><b>Theme</b><div className="ref-theme-options">{['Classic','Midnight','Mint','Lavender','Retro XP'].map(x=><button key={x} aria-label={x}><i className="ref-art"/><small>{x}</small></button>)}</div><label><b>Background</b><i className="ref-art settings-bg-placeholder"/></label></section><section><header>♫ Audio</header>{[['Master Volume','100'],['Music','80'],['SFX','90'],['UI Sounds','70'],['Voice','100']].map(([x,v])=><label key={x}><b>{x}</b><input type="range" defaultValue={v}/></label>)}</section></div>
      <aside className="ref-settings-side"><section><header>♟ Profile Preview</header><div className="ref-profile-preview"><i className="ref-avatar">G</i><b>GoroSeracap</b></div><i className="ref-art profile-banner-placeholder"/><div className="ref-theme-options">{['Host','Frame','Crown','Banner'].map(x=><i className="ref-art" key={x} title={x}/>)}</div><button>Customize Profile… ›</button></section><section><header>••• Other</header>{['Open Data Folder','Clear Cache… (128.4 MB)','Credits','Terms of Service','Privacy Policy'].map(x=><button key={x}>{x}<ChevronRight size={15}/></button>)}</section></aside></div>
      <div className="settings-save-row ref-settings-save"><small>{saved ? 'Preferences saved for this preview.' : 'Changes are stored in this screen only.'}</small><button onClick={() => setSaved(true)}>{saved ? <Check size={15}/> : <Settings size={15}/>} {saved ? 'Saved' : 'Save preferences'}</button></div></div>
  </>
}

function PortalContent({ path }: { path: string }) {
  switch (path) {
    case '/rooms': return <RoomsPage/>
    case '/friends': return <FriendsPage/>
    case '/mailbox': return <MailboxPage/>
    case '/inventory': return <InventoryPage/>
    case '/shop': return <ShopPage/>
    case '/premium': return <PremiumPage/>
    case '/battle-pass': return <BattlePassPage/>
    case '/events': return <EventsPage/>
    case '/tasks': return <TasksPage/>
    case '/leaderboard': return <LeaderboardPage/>
    case '/achievements': return <AchievementsPage/>
    case '/settings': return <SettingsPage/>
    default: return <RoomsPage/>
  }
}

export function PortalPages() {
  const path = useLocation().pathname
  const title: Record<string, string> = {
    '/rooms': 'Game Rooms', '/friends': 'Friends', '/mailbox': 'Mailbox', '/inventory': 'Inventory',
    '/shop': 'Shop', '/premium': 'Premium', '/battle-pass': 'Battle Pass', '/events': 'Events Hub',
    '/tasks': 'Daily Tasks', '/leaderboard': 'Leaderboard', '/achievements': 'Achievements', '/settings': 'Settings',
  }
  const content = useMemo(() => path === '/rooms' ? <RoomsPage/> : <PortalContent path={path}/>, [path])
  return <div className="app-page portal-page"><WindowPanel title={title[path] ?? 'Caze.exe'} className="portal-window">{content}</WindowPanel></div>
}

export function RoomLobby() {
  return <div className="app-page portal-page"><WindowPanel title="Room Lobby" className="portal-window" action={<Link to="/rooms" className="portal-header-back"><ArrowLeft size={14}/> Rooms</Link>}><RoomLobbyPage/></WindowPanel></div>
}
