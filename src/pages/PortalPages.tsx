import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  Archive, ArrowLeft, Award, Bell, Check, CheckCircle2, ChevronRight, CircleHelp,
  Coins, Crown, Gift, Mail, Plus, Search, Send,
  Settings, Shield, ShoppingBag, Sparkles, Trophy, Users, X,
} from 'lucide-react'
import { WindowPanel } from '../components/Shell'
import { ProgressBar } from '../components/ui'
import { characterImageStyle, gameCharacters, type GameId } from '../data/characters'
import { grantProfileCosmetic, readProfileInventory, type ProfileCosmeticKind } from '../data/profileInventory'
import './PortalPages.css'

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

const passRewards = [
  ['08', '250 Coins', '🪙'], ['09', 'Cherry Sticker', '🍒'], ['10', 'Star Frame', '⭐'], ['11', '500 Coins', '🪙'], ['12', 'Lucky Emote', '✨'], ['13', 'Host Token', '🎟️'],
]
function BattlePassPage() {
  const [premium, setPremium] = useState(false)
  const [claimed, setClaimed] = useState<number[]>([])
  return <>
    <PortalHeading eyebrow="SEASON 03 · CASINO NIGHTS" title="Battle Pass" description="Collect seasonal cosmetics as you progress through the demo track." icon="🎟️"/>
    <div className="battle-season-banner"><div><small>SEASON 03</small><h2>Casino Nights</h2><p>Season length and XP rules are still being tuned.</p></div><div className="battle-level"><b>08</b><small>LEVEL</small></div></div>
    <section className="portal-panel pass-progress"><div><span>Season XP</span><b>2,400 / 3,000</b></div><ProgressBar value={2400} max={3000} label="Battle pass season XP"/><small>Demo progress · XP and unlock rules are TBD</small></section>
    <div className="portal-toolbar pass-toolbar"><Tabs options={['Free Track', 'Premium Track']} value={premium ? 'Premium Track' : 'Free Track'} onChange={value => setPremium(value === 'Premium Track')}/><StatusPill tone={premium ? 'gold' : ''}>{premium ? 'Premium preview' : 'Free track'}</StatusPill></div>
    <div className="pass-reward-grid">{passRewards.map(([level, title, icon], index) => <article className={'pass-reward ' + (index < 2 ? 'unlocked' : '')} key={level}><small>LEVEL {level}</small><span>{premium && index % 2 === 1 ? '👑' : icon}</span><b>{premium && index % 2 === 1 ? 'Premium bonus' : title}</b><button disabled={index > 1 || claimed.includes(index)} onClick={() => setClaimed([...claimed, index])}>{claimed.includes(index) ? 'Collected' : index < 2 ? 'Claim demo' : 'Locked'}</button></article>)}</div>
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
  const [spins, setSpins] = useState(0)
  const visible = eventItems.filter(event => tab === 'All Events' || event.status === tab.replace(/s$/, ''))
  return <>
    <PortalHeading eyebrow="SEASONAL ACTIVITIES" title="Events Hub" description="Limited-time challenges, seasonal collections, and community previews." icon="🎪"/>
    <div className="portal-toolbar"><Tabs options={['All Events', 'Active', 'Upcoming', 'Archive']} value={tab} onChange={setTab}/><StatusPill tone="gold">Winter Event Live</StatusPill></div>
    <div className="events-layout"><section className="event-grid">{visible.map(event => <article className={'event-card event-' + event.color} key={event.title}><div className="event-card-top"><span>{event.icon}</span><StatusPill>{event.status}</StatusPill></div><small>CAZE.EXE EVENT</small><h2>{event.title}</h2><p>{event.subtitle}</p><ProgressBar value={event.status === 'Active' ? 1 : 0} max={3} label={event.title + ' progress'}/><button>View event <ChevronRight size={14}/></button></article>)}</section><aside className="portal-panel event-wheel"><div className="portal-panel-title"><h2><Sparkles size={16}/> Lucky Draw Preview</h2><StatusPill tone="gold">Demo</StatusPill></div><div className={'event-prize-wheel spin-' + (spins % 2)}><span>🎁</span></div><p>Preview-only draw · no odds, price, or reward pool is configured.</p><button className="portal-primary-button" onClick={() => setSpins(spins + 1)}>Try animation {spins > 0 ? `(${spins})` : ''}</button></aside></div>
  </>
}

function TasksPage() {
  const [claimed, setClaimed] = useState(false)
  const [done, setDone] = useState<number[]>([])
  const [spins, setSpins] = useState(0)
  const taskList = [['Play any game', '0 / 3', '+100 XP'], ['Win a demo round', '0 / 1', '+50 XP'], ['Visit a friend profile', '0 / 1', '+50 XP'], ['Claim the daily spin', spins > 0 ? '1 / 1' : '0 / 1', '+100 XP']]
  return <>
    <PortalHeading eyebrow="DAILY REWARDS & TASKS" title="Daily Tasks" description="A gentle daily routine with a login calendar, prize wheel, and small goals." icon="🎁"/>
    <div className="tasks-top-grid"><section className="portal-panel login-calendar"><div className="portal-panel-title"><h2><Gift size={16}/> Daily Login Calendar</h2><StatusPill tone="green">Day 4 streak</StatusPill></div><div className="login-day-grid">{['✓', '🪙', '🎁', '⭐', '🪙', '🎟️', '👑'].map((reward, index) => <div className={index === 0 ? 'claimed' : index === 3 ? 'today' : ''} key={index}><span>{reward}</span><small>Day {index + 1}</small></div>)}</div><button className="portal-primary-button" onClick={() => setClaimed(true)}>{claimed ? <><Check size={15}/> Daily gift collected</> : <><Gift size={15}/> Claim today’s demo gift</>}</button></section><section className="portal-panel daily-wheel"><div className="portal-panel-title"><h2><Sparkles size={16}/> Daily Wheel</h2><StatusPill>Free preview</StatusPill></div><button className={'daily-wheel-disc wheel-turn-' + (spins % 2)} onClick={() => setSpins(spins + 1)} aria-label="Spin daily wheel">🎡</button><b>{spins ? 'Wheel animation played' : 'Spin once per day'}</b><small>Rewards and eligibility are TBD.</small><button className="portal-secondary-button" onClick={() => setSpins(spins + 1)}>Spin preview</button></section></div>
    <section className="portal-panel task-list-panel"><div className="portal-panel-title"><h2><CheckCircle2 size={16}/> Daily Tasks</h2><small>Refresh in 08:42:15</small></div>{taskList.map(([title, progress, reward], index) => <div className="task-row" key={title}><button className={'task-box ' + (done.includes(index) ? 'checked' : '')} aria-label={'Mark ' + title} onClick={() => setDone(done.includes(index) ? done.filter(item => item !== index) : [...done, index])}>{done.includes(index) && <Check size={13}/>}</button><div><b>{title}</b><small>{done.includes(index) ? 'Completed in this local preview' : progress + ' complete'}</small></div><span>{reward}</span><button className="task-claim" onClick={() => setDone(done.includes(index) ? done : [...done, index])}>{done.includes(index) ? 'Done' : 'Mark'}</button></div>)}<div className="weekly-strip"><Trophy size={17}/><span><b>Weekly goals</b><small>Complete 5 daily tasks to unlock a bonus preview.</small></span><ProgressBar value={done.length} max={5} label="Weekly task progress"/><b>{done.length}/5</b></div></section>
  </>
}

const leaderboardRows = [
  { rank: 1, name: 'Lady Jackpot', score: '48,250', game: 'Slots', icon: '👑' },
  { rank: 2, name: 'Wolf Monocle', score: '42,810', game: 'Poker', icon: '🐺' },
  { rank: 3, name: 'Mimi Stardust', score: '39,400', game: 'Mahjong', icon: '🌟' },
  { rank: 4, name: 'VelvetJack', score: '35,720', game: 'Blackjack', icon: '🂡' },
  { rank: 5, name: 'LuckyWolf', score: '31,880', game: 'Dice', icon: '🎲' },
]
function LeaderboardPage() {
  const [tab, setTab] = useState('Overall')
  return <>
    <PortalHeading eyebrow="SEASON 03 · CASINO NIGHTS" title="Leaderboard" description="Friendly standings with clearly fictional demo players." icon="🏆"/>
    <div className="portal-toolbar"><Tabs options={['Overall', 'Weekly', 'Monthly', 'Biggest Wins', 'Events']} value={tab} onChange={setTab}/><StatusPill>NPC demo standings</StatusPill></div>
    <div className="leaderboard-layout"><section className="portal-panel leaderboard-table"><div className="portal-panel-title"><h2><Trophy size={16}/> {tab} Standings</h2><small>Updates are illustrative only</small></div><div className="leaderboard-head"><span>Rank</span><span>Player</span><span>Favorite game</span><span>Demo points</span></div>{leaderboardRows.map(row => <div className={'leaderboard-row rank-' + row.rank} key={row.name}><b className="rank-number">{row.rank < 4 ? ['🥇', '🥈', '🥉'][row.rank - 1] : row.rank}</b><div className="leader-player"><span>{row.icon}</span><b>{row.name}</b><StatusPill>NPC</StatusPill></div><span>{row.game}</span><b>{row.score}</b></div>)}<div className="leaderboard-row your-rank"><b className="rank-number">42</b><div className="leader-player"><span>G</span><b>You · GoroSeracapo</b><StatusPill tone="gold">Demo</StatusPill></div><span>Mixed</span><b>12,580</b></div><p className="leader-note"><Shield size={14}/> All names and scores on this screen are fictional examples, not live player records.</p></section><aside className="portal-panel your-rank-card"><Trophy size={30}/><small>YOUR DEMO RANK</small><b>#42</b><span>12,580 points</span><ProgressBar value={45} max={100} label="Demo leaderboard progress"/><Link to="/casino">Play a game <ChevronRight size={14}/></Link></aside></div>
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
    <PortalHeading eyebrow="COLLECT BADGES" title="Achievements" description="Track the milestones you have reached across Caze.exe." icon="🏅"/>
    <div className="portal-toolbar"><Tabs options={['All Achievements', 'Casino', 'Games', 'Social', 'Collection', 'Secret']} value={tab} onChange={setTab}/><StatusPill tone="gold">3 / 24 complete</StatusPill></div>
    <div className="achievement-page-layout"><section className="portal-panel achievement-list"><div className="portal-panel-title"><h2><Award size={16}/> {tab}</h2><small>Progress is a local preview</small></div>{filtered.map(item => <button className={'achievement-row ' + (selected.name === item.name ? 'selected' : '')} key={item.name} onClick={() => setSelected(item)}><span>{item.icon}</span><div><b>{item.name}</b><small>{item.description}</small><ProgressBar value={item.progress} max={item.max} label={item.name + ' progress'}/></div><small>{item.progress}/{item.max}</small>{item.progress === item.max && <CheckCircle2 size={17}/>}</button>)}</section><aside className="portal-panel achievement-detail"><span>{selected.icon}</span><StatusPill>{selected.category}</StatusPill><h2>{selected.name}</h2><p>{selected.description}</p><div><b>Progress</b><span>{selected.progress} / {selected.max}</span></div><ProgressBar value={selected.progress} max={selected.max} label={selected.name + ' progress'}/><div className="achievement-reward"><Gift size={15}/><b>{selected.reward}</b></div><small>Achievement rewards are visual placeholders.</small></aside></div>
  </>
}

const settingsTabs = ['General', 'Account', 'Privacy', 'Notifications', 'Audio', 'Interface', 'More']
function SettingsPage() {
  const [tab, setTab] = useState('General')
  const [saved, setSaved] = useState(false)
  const groups: Record<string, [string, string, boolean?][]> = {
    General: [['Launch with Windows', 'Start Caze.exe when you sign in'], ['Auto-check for updates', 'Check for client updates'], ['Confirm before leaving a game', 'Show a leave-room prompt', true]],
    Account: [['Profile visibility', 'Choose who can view your profile'], ['Show online status', 'Let friends see your status', true], ['Allow friend requests', 'Accept requests from other players', true]],
    Privacy: [['Personalized activity', 'Use your activity for local suggestions'], ['Hide demo statistics', 'Keep illustrative stats off your profile'], ['Friend list visibility', 'Visible to friends only', true]],
    Notifications: [['Friend requests', 'Notify me about new requests', true], ['Mailbox rewards', 'Show a notice when rewards arrive', true], ['Event announcements', 'Show seasonal event updates', true]],
    Audio: [['Music volume', 'Adjust client music'], ['Sound effects', 'Adjust interface and game sounds', true], ['Mute when minimized', 'Pause sounds when the window is minimized']],
    Interface: [['Reduce motion', 'Use simpler transitions'], ['Compact layout', 'Fit more panels on screen'], ['Language', 'English · more languages planned']],
    More: [['Open data folder', 'Manage local client files'], ['Clear cache', 'Remove temporary client files'], ['Terms of Service', 'Review client terms']],
  }
  return <>
    <PortalHeading eyebrow="CLIENT PREFERENCES" title="Settings" description="Personalize how the Caze.exe desktop client looks and behaves." icon="⚙️"/>
    <div className="portal-toolbar settings-toolbar"><Tabs options={settingsTabs} value={tab} onChange={value => { setTab(value); setSaved(false) }}/><StatusPill>Local preferences</StatusPill></div>
    <div className="settings-layout"><nav className="portal-panel settings-nav" aria-label="Settings categories">{settingsTabs.map(item => <button className={tab === item ? 'selected' : ''} key={item} onClick={() => { setTab(item); setSaved(false) }}>{item === 'General' ? <Settings size={15}/> : item === 'Privacy' ? <Shield size={15}/> : item === 'Notifications' ? <Bell size={15}/> : <Sparkles size={15}/>} {item}<ChevronRight size={14}/></button>)}</nav><section className="portal-panel settings-content"><div className="portal-panel-title"><h2>{tab}</h2><small>Changes are stored in this screen only</small></div>{groups[tab].map(([title, description, defaultOn]) => <label className="settings-row" key={title}><span><b>{title}</b><small>{description}</small></span>{tab === 'Interface' && title === 'Language' ? <select><option>English</option><option>Русский (coming soon)</option></select> : tab === 'Audio' && title === 'Music volume' ? <input type="range" defaultValue="70" aria-label="Music volume"/> : <input type="checkbox" defaultChecked={defaultOn} onChange={() => setSaved(false)}/>}</label>)}<div className="settings-save-row"><small>{saved ? 'Preferences saved for this preview.' : 'This demo does not write settings to a server.'}</small><button onClick={() => setSaved(true)}>{saved ? <Check size={15}/> : <Settings size={15}/>} {saved ? 'Saved' : 'Save preferences'}</button></div></section></div>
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
