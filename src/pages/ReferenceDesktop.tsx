import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Archive, Award, Bell, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp,
  Clock3, Coins, Crown, Dice5, Gift, Gamepad2, Heart, Info, Mail, Music,
  Plus, Search, Settings, Shield, ShoppingBag, SlidersHorizontal, Sparkles, Star, Store, Ticket,
  Trophy, Users, Volume2, X,
} from 'lucide-react'
import { playableCharacters, useEquippedCharacter } from '../features/characters/EquippedCharacter'
import '../features/characters/characters.css'
import { FrameInventory, ProfilePortrait } from '../features/profile-frames/ProfileFrames'
import { profileFrames } from '../features/profile-frames/frameCatalog'
import { navItems } from '../data'
import { GamePreviewPage } from './GamePreview'
import {gameLabels,isTimed,type Game} from '../features/network-rooms/games'
import {useRoomEntry} from '../features/spectator-alpha/SpectatorAlpha'
import {RoomSetupDetails} from '../features/network-rooms/RoomSetupDetails'
import {RoomCreationDialog} from '../features/network-rooms/RoomCreationDialog'
import {pokerRules,type PokerBot} from '../features/spectator-alpha/pokerRoom'
import {RoomBotsSetup} from '../features/network-rooms/RoomBotsSetup'
import {roomApi,roomPath,useNetworkRooms,errorText,type RoomView} from '../features/network-rooms/client'
type IconType = typeof Star

function Placeholder({ className = '', label = 'Image placeholder' }: { className?: string; label?: string }) {
  return <div className={`art-placeholder ${className}`} role="img" aria-label={label}/>
}

function Panel({ title, children, className = '', action, id }: { title: ReactNode; children: ReactNode; className?: string; action?: ReactNode; id?: string }) {
  return <section id={id} tabIndex={id ? -1 : undefined} className={`page-panel ${className}`}><header className="page-panel-head"><span role="heading" aria-level={2}>{title}</span>{action && <div className="page-panel-action">{action}</div>}</header>{children}</section>
}

function IconMark({ icons, index, size }: { icons: IconType[]; index: number; size: number }) {
  const Icon = icons[index]
  return <Icon size={size}/>
}

function Action({ children, tone = 'gold', className = '', ...props }: { children: ReactNode; tone?: 'gold' | 'dark' | 'soft'; className?: string; onClick?: () => void; disabled?: boolean; 'aria-description'?: string; type?: 'button' | 'submit' }) {
  return <button className={`action-button ${tone} ${className}`} {...props}>{children}</button>
}

function Tabs({ items, value, onChange, className = '' }: { items: string[]; value: string; onChange: (value: string) => void; className?: string }) {
  return <div className={`page-tabs ${className}`} role="group" aria-label="Categories">{items.map(item => <button key={item} type="button" aria-pressed={value === item} className={value === item ? 'selected' : ''} onClick={() => onChange(item)}>{item}</button>)}</div>
}

function Meter({ value = 58, label }: { value?: number; label?: string }) {
  return <div className="meter" role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${value}%` }}/></div>
}

function PlaceholderBanner({ button, className = '', onClick }: { button?: string; className?: string; onClick?: () => void }) {
  return <div className={`placeholder-banner ${className}`}><Placeholder label="Banner image placeholder"/>{button && <Action onClick={onClick}>{button}<ChevronRight size={16}/></Action>}</div>
}

const games = ['Slots', 'Blackjack', 'Roulette', 'Poker', 'Dice', 'Wheel of Fortune', 'Crash', 'Mines', 'Mahjong']

const casinoPromoSlides = [
  { title: 'Events', image: '/assets/desktop-art/casinoEvents.jpg', alt: 'Events: limited-time rewards and Winter Event', action: 'Open Events', href: '/events' },
  { title: 'Daily Tasks', image: '/assets/desktop-art/casinoTasks.jpg', alt: 'Daily Tasks: complete tasks and earn Coins', action: 'Open Daily Tasks', href: '/tasks' },
] as const

const profileNews = [
  { title: 'Winter Event is now live!', date: 'Dec 1', icon: Sparkles },
  { title: 'New avatar frames in the Shop!', date: 'Nov 28', icon: Gift },
  { title: 'Mahjong is in the Casino catalog.', date: 'Nov 25', icon: Gamepad2 },
  { title: 'Daily rewards have been refreshed.', date: 'Nov 22', icon: Gift },
  { title: 'Explore new rooms with friends.', date: 'Nov 19', icon: Users },
  { title: 'A new week of challenges begins.', date: 'Nov 16', icon: Star },
] as const

function ProfilePage() {
  const {character} = useEquippedCharacter()
  const [claimedDays, setClaimedDays] = useState([true, true, false, false, false, false, false])
  const [doneTasks, setDoneTasks] = useState([false, false, false])
  const [presence, setPresence] = useState('Online')
  const [newsOpen, setNewsOpen] = useState(false)
  const newsTriggerRef = useRef<HTMLButtonElement>(null)
  const newsCloseRef = useRef<HTMLButtonElement>(null)
  const navigate = useNavigate()
  const tasks = ['Play any game (0/1)', 'Win 3 rounds (0/3)', 'Spin the Daily Wheel (0/1)']

  useEffect(() => {
    if (!newsOpen) return
    const focusFrame = requestAnimationFrame(() => newsCloseRef.current?.focus())
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      setNewsOpen(false)
      requestAnimationFrame(() => newsTriggerRef.current?.focus())
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => {
      cancelAnimationFrame(focusFrame)
      window.removeEventListener('keydown', onKeyDown, true)
    }
  }, [newsOpen])

  const closeNewsDialog = () => {
    setNewsOpen(false)
    requestAnimationFrame(() => newsTriggerRef.current?.focus())
  }

  return <div className="reference-page profile-reference-page">
    <div className="profile-layout">
      <div className="profile-main">
        <Panel title="My Profile" className="profile-overview">
          <div className="profile-overview-grid"><div className="profile-avatar-wrap"><ProfilePortrait src={character.portrait} name={character.name}/><Link className="action-button soft" to="/inventory?tab=characters"><Gamepad2 size={14}/>Change Character</Link></div>
            <div className="profile-identity"><div className="profile-name-row"><h1>OGoroSeracapO</h1><button aria-label="Edit profile"><Settings size={19}/></button></div><div className="level-line"><Star size={21} fill="currentColor"/><b>Level 42</b><span>26,480 / 30,000 XP</span></div><Meter value={88} label="Level experience"/><div className="profile-stat-line"><b>Balance:</b><span><Coins size={22}/>12,580</span><Action tone="soft" aria-label="Add coins"><Plus size={18}/></Action></div><div className="profile-stat-line"><b>Tickets:</b><span><Ticket size={22}/>320</span><Action tone="soft" aria-label="Add gems"><Plus size={18}/></Action></div><div className="profile-premium-line"><b>Premium:</b><strong><Crown size={22} fill="currentColor"/>Active (29 days)</strong></div></div>
            <section className="premium-summary"><Placeholder label="Premium membership image placeholder"/><div className="premium-summary-copy"><strong>Premium</strong><span>XP & coin boost · Exclusive cosmetics</span></div><Action>Manage Subscription<ChevronRight size={15}/></Action></section>
          </div>
        </Panel>
        <div className="profile-info-row">
          <Panel title="About Me" className="profile-about" action={<WindowActions/>}><div className="profile-about-note"><p>Just a regular player trying to get lucky. <span aria-hidden="true">♡</span></p></div></Panel>
          <Panel title="Status" className="profile-status"><button className="status-select" onClick={() => setPresence(presence === 'Online' ? 'Away' : 'Online')}><i/>{presence}<ChevronDown size={15}/></button><button className="status-select"><Gamepad2 size={16}/>Playing Slots <Heart size={14}/></button></Panel>
          <Panel title={<>Achievements <small>(68 / 120)</small></>} className="profile-achievements"><div className="profile-badges">{[Award, Dice5, Crown, Sparkles].map((Icon, index) => <span className={`profile-badge badge-${index}`} key={index}><Icon size={27}/></span>)}<button aria-label="Show all achievements" onClick={() => navigate('/achievements')}>•••</button></div></Panel>
        </div>
        <Panel title="Favorite Games" className="profile-favorites" action={<Link to="/casino">View All Games <ChevronRight size={14}/></Link>}><div className="favorite-game-grid">{['Slots', 'Blackjack', 'Roulette', 'Crash', 'Mines'].map((game, index) => <Link to="/casino" className="favorite-game-card" key={game}><Placeholder label={`${game} image placeholder`} className={`tiny-game-art tint-${index}`}/><b>{game}</b></Link>)}<Link to="/casino" className="favorite-game-card add-game"><Plus size={28}/><b>Add Game</b></Link></div></Panel>
        <PlaceholderBanner className="profile-carousel" button="Open Event" onClick={() => navigate('/events')}/>
      </div>
      <aside className="profile-side">
        <Panel title="Daily Login" className="login-panel"><div className="login-day-grid">{claimedDays.map((claimed, index) => <button key={index} aria-pressed={claimed} className={`login-day ${claimed ? 'claimed' : ''}`} onClick={() => setClaimedDays(days => days.map((v, i) => i === index ? !v : v))}><span>{claimed ? <Check size={18}/> : <Gift size={18}/>}</span><small>Day {index + 1}</small></button>)}</div></Panel>
        <Panel title="Daily Tasks" className="profile-daily-tasks" action={<Link to="/tasks">View All <ChevronRight size={14}/></Link>}><div data-caze-scroll="" className="profile-task-list">{tasks.map((task, index) => <label key={task}><input type="checkbox" checked={doneTasks[index]} onChange={() => setDoneTasks(items => items.map((done, i) => i === index ? !done : done))}/><span>{task}</span><b><Coins size={16}/>+{(index + 1) * 50}</b></label>)}</div></Panel>
        <PlaceholderBanner className="profile-side-banner" button="Try Slots" onClick={() => navigate('/casino')}/>
        <PlaceholderBanner className="profile-side-banner" button="View Event" onClick={() => navigate('/events')}/>
        <Panel title="News & Updates" className="profile-news" action={<button ref={newsTriggerRef} type="button" aria-haspopup="dialog" aria-expanded={newsOpen} onClick={() => setNewsOpen(true)} onKeyDown={event => { if (event.key === 'Enter' && !event.repeat) { event.preventDefault(); setNewsOpen(true) } }}>View All <ChevronRight size={14}/></button>}><div data-caze-scroll="" className="news-list">{profileNews.slice(0, 3).map(({ title, date, icon: Icon }) => <article key={title}><span><Icon size={18}/></span><b>{title}</b><time>{date}</time></article>)}</div></Panel>
      </aside>
    </div>
    {newsOpen && <div className="profile-news-dialog-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) closeNewsDialog() }}>
      <section className="profile-news-dialog" role="dialog" aria-modal="true" aria-labelledby="profile-news-dialog-title" onKeyDown={event => { if (event.key === 'Tab') { event.preventDefault(); newsCloseRef.current?.focus() } }}>
        <header className="profile-news-dialog-title">
          <strong id="profile-news-dialog-title"><Sparkles size={16}/>News & Updates</strong>
          <span><button ref={newsCloseRef} type="button" className="dialog-close" aria-label="Close news" onClick={closeNewsDialog}><X size={14}/></button></span>
        </header>
        <div data-caze-scroll="" className="profile-news-dialog-body">
          <div className="profile-news-dialog-list">{profileNews.map(({ title, date, icon: Icon }) => <article key={title}><span><Icon size={18}/></span><b>{title}</b><time>{date}</time></article>)}</div>
        </div>
      </section>
    </div>}
  </div>
}

function CasinoPage({ openCatalog }: { openCatalog: () => void }) {
  const [category, setCategory] = useState('All Games')
  const catalogTools = useRef<HTMLDivElement>(null)
  const [search, setSearch] = useState('')
  const [favorites, setFavorites] = useState(['Slots', 'Roulette', 'Mines'])
  const [active, setActive] = useState('Slots')
  const [promoIndex, setPromoIndex] = useState(0)

  const navigate = useNavigate()
  const promo = casinoPromoSlides[promoIndex]
  const previousPromo = casinoPromoSlides[(promoIndex + casinoPromoSlides.length - 1) % casinoPromoSlides.length]
  const nextPromo = casinoPromoSlides[(promoIndex + 1) % casinoPromoSlides.length]
  const changePromo = (direction: number) => setPromoIndex(index => (index + direction + casinoPromoSlides.length) % casinoPromoSlides.length)
  const playPath = '/rooms?create=1&game=' + active.toLowerCase().replaceAll(' ', '-')
  const shown = useMemo(() => games.filter((game, index) => (category === 'All Games' || (category === 'Favorites ♡' ? favorites.includes(game) : category === ['Slots','Cards','Table','Cards','Quick','Quick','Quick','Quick','Table'][index])) && game.toLowerCase().includes(search.toLowerCase())), [category, search, favorites])
  const toggle = (game: string) => setFavorites(items => items.includes(game) ? items.filter(item => item !== game) : [...items, game])
  function showCatalog(nextCategory: string) {
    setCategory(nextCategory)
    openCatalog()
    requestAnimationFrame(() => catalogTools.current?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')?.focus())
  }
  return <div className="reference-page casino-reference-page"><div className="casino-layout-reference">
    <div className="casino-main-reference">
      <section className="placeholder-banner casino-main-banner casino-promo-banner" aria-label={`${promo.title} promotion`}>
        <Link className="casino-promo-link" to={promo.href} aria-label={promo.action}>
          <img className="casino-promo-art" src={promo.image} alt={promo.alt}/>
        </Link>
        <button type="button" className="casino-promo-arrow previous" aria-label={`Previous promotion: ${previousPromo.title}`} onClick={() => changePromo(-1)}><ChevronLeft size={23}/></button>
        <button type="button" className="casino-promo-arrow next" aria-label={`Next promotion: ${nextPromo.title}`} onClick={() => changePromo(1)}><ChevronRight size={23}/></button>
        <span className="casino-promo-status" aria-live="polite" aria-atomic="true">{promo.title}</span>
      </section>
      <Panel title="Casino Games" className="casino-games-panel" action={<><Link to="/rooms/practice" className="panel-link">Local practice</Link><WindowActions/></>}>
        <div className="casino-tools" ref={catalogTools}><Tabs items={['All Games','Slots','Cards','Table','Quick','Favorites ♡']} value={category} onChange={setCategory}/><label className="search-control"><Search size={17}/><input value={search} onChange={event => setSearch(event.target.value)} aria-label="Search games" placeholder="Search game..."/></label></div>
        {shown.length ? <div data-caze-scroll="" className="casino-card-grid" tabIndex={0} role="region" aria-label="Game catalog">
          {shown.map((game, index) => {
            const favorite = favorites.includes(game)
            return <article className="casino-game-card" key={game}>
              <Link className="casino-game-label" aria-label={game} to={`/games/${game.toLowerCase().replaceAll(' ', '-')}`}>
                <Placeholder label={`${game} image placeholder`} className={`casino-tile tint-${index % 6}`}/>
                <span>{game}</span>
              </Link>
              <button type="button" className={`heart-control ${favorite ? 'active' : ''}`} aria-label={`Toggle ${game} favorite`} aria-pressed={favorite} onClick={() => toggle(game)}>
                <Heart size={20} fill={favorite ? 'currentColor' : 'none'}/>
              </button>
            </article>
          })}
        </div> : <p className="casino-empty" role="status">No games match your search and filters.</p>}
      </Panel>
    </div>
    <aside className="casino-rail-reference">
      <Panel title={<>Your Favorites <Heart size={15}/></>} className="casino-favorites" action={<button className="panel-link" onClick={() => showCatalog('Favorites ♡')}>Manage</button>}><div className="favorite-shortcut-grid">{favorites.slice(0,3).map((game,index)=><button aria-label={`Select ${game} for Quick Play`} aria-pressed={active === game} onClick={() => setActive(game)} key={game}><Placeholder label={`${game} thumbnail placeholder`} className={`tint-${index}`}/></button>)}<button className="add-favorite" aria-label="Browse all games" onClick={() => showCatalog('All Games')}><Plus size={27}/></button></div></Panel>
      <Panel title="Quick Play" className="quick-play-panel"><div className="quick-play-layout"><Placeholder className="quick-game-placeholder" label={`${active} image placeholder`}/><div className="quick-play-controls"><Action onClick={() => navigate(playPath)}>Create {active} room <ChevronRight size={16}/></Action></div></div></Panel>
      <Panel title="Top Winners (This Week)" className="winners-panel"><ol aria-label="Weekly winners">{[['LuckyKing777','9,480,000'],['CherryFox','6,200,000'],['CasinoBot_04','4,880,000'],['WinMaster.exe','3,900,000'],['StarPlayer','3,420,000']].map(([name,value],index)=><li key={name}><span>{index < 3 ? <Crown size={17}/> : index+1}</span><b>{name}</b><strong><Coins size={16}/>{value}</strong></li>)}</ol><Link to="/leaderboard">View Full Leaderboard <ChevronRight size={14}/></Link></Panel>
    </aside>
      <div className="casino-promo-row">{[['Daily Wheel','/tasks'],['Daily Tasks','/tasks'],['Events','/events']].map(([title, route], index) => <PlaceholderBanner key={title} className={`casino-promo-tile promo-${index}`} button={title} onClick={() => location.href = route}/>)}</div>
  </div></div>
}

function WindowActions() { return <div className="inline-window-actions" aria-hidden="true"><span>−</span><span>□</span><span>×</span></div> }

const friendRows = [
  ['VelvetRose','Online','Playing Poker'],['BearDude','Online','In Game: Mahjong'],['LotusFox','Online','Chilling in Lobby'],['VexRogue','In Room','In Room: Roulette'],['WolfyAce','In Game','Playing Mines'],['CherryFox','Offline','Last seen 3 hours ago'],
]
const friendStatusOrder: Record<string, number> = {Online: 0, 'In Room': 1, 'In Game': 2, Offline: 3}

function FriendsPage() {
  const [tab, setTab] = useState('All Friends (24)')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('Online First')
  const [requests, setRequests] = useState(['StarPlayer','NyxLancer'])
  const filtered = friendRows.filter(([name,status]) => name.toLowerCase().includes(search.toLowerCase()) && (tab !== 'Online (12)' || status !== 'Offline'))
  const visible = tab === 'All Friends (24)' || tab === 'Online (12)'
    ? [...filtered].sort(([firstName, firstStatus], [secondName, secondStatus]) => {
      const byName = firstName.localeCompare(secondName, undefined, {sensitivity: 'base'})
      if (sort === 'Name A–Z') return byName
      return friendStatusOrder[firstStatus] - friendStatusOrder[secondStatus] || byName
    })
    : filtered
  return <div className="reference-page friends-reference-page"><div className="friends-layout-reference"><div className="friends-main-reference">
    <PlaceholderBanner className="friends-main-banner" button="Add Friend" onClick={() => {}}/>
    <Tabs className="friends-tabs" items={['All Friends (24)','Online (12)','Requests (2)','Blocked (1)']} value={tab} onChange={setTab}/>
    <div className="friends-toolbar"><label className="search-control"><Search size={17}/><input value={search} onChange={event => setSearch(event.target.value)} aria-label="Search friends" placeholder="Search friends…"/></label><b>Sort:</b><select value={sort} onChange={event => setSort(event.target.value)}><option>Online First</option><option>Name A–Z</option></select><button aria-label="List view">☷</button><button aria-label="Grid view">▦</button></div>
    <Panel title="Friends" className="friends-list-panel"><div data-caze-scroll="" className="friends-list-scroll">{tab === 'Requests (2)' ? requests.map((name,index)=><article className="friend-row" key={name}><Placeholder className={`friend-avatar tint-${index}`} label="Friend avatar placeholder"/><div className="friend-row-name"><b>{name}</b><span>Wants to add you!</span></div><Action tone="soft" onClick={() => setRequests(items => items.filter(item => item !== name))}>Accept <Check size={14}/></Action><Action tone="dark" onClick={() => setRequests(items => items.filter(item => item !== name))}>Decline <X size={14}/></Action></article>) : visible.map(([name,status,activity],index)=><article className="friend-row" key={name}><Placeholder className={`friend-avatar tint-${index}`} label={`${name} avatar placeholder`}/><div className="friend-row-name"><b>{name} <span className={`friend-state state-${status.toLowerCase().replaceAll(' ','-')}`}/></b><small>{activity}</small></div><Action tone="soft" aria-label={'Favorite ' + name}>★</Action><Action tone="soft">View Profile</Action><Action tone="soft"><Gamepad2 size={15}/>Invite to Room</Action><Action tone="soft" aria-label={'More actions for ' + name}>•••</Action></article>)}</div></Panel>
  </div><aside className="friends-rail-reference">
    <Panel title="Online Friends (12/24)" className="online-friends-panel"><div className="online-friend-strip">{friendRows.slice(0,4).map(([name],index)=><Placeholder key={name} className={`online-friend-avatar tint-${index}`} label={`${name} avatar placeholder`}/>)}<button>•••</button></div></Panel>
    <Panel title="Friend Requests (2)" className="friend-requests-panel" action={<Info size={15}/>}>{requests.map((name,index)=><article className="friend-request-row" key={name}><Placeholder className={`request-avatar tint-${index}`} label="Friend avatar placeholder"/><div><b>{name}</b><small>Wants to add you!</small></div><Action tone="soft" onClick={() => setRequests(items => items.filter(item => item !== name))}>Accept ✓</Action><button aria-label="Decline request" onClick={() => setRequests(items => items.filter(item => item !== name))}>×</button></article>)}</Panel>
    <Panel title="Friend Activity" className="friend-activity-panel" action={<Info size={15}/>}><div className="friend-activity-list" data-caze-scroll="">{[['BearDude started playing Mahjong.','5 min ago'],['LotusFox got a big win in Slots!','18 min ago'],['VexRogue created a room!','27 min ago'],['WolfyAce reached Level 25!','1 h ago'],['CherryFox claimed a Daily Reward!','2 h ago']].map(([text,time],index)=><article className="activity-row" key={text}><span>{<IconMark icons={[Gamepad2,Trophy,Users,Star,Gift]} index={index} size={18}/>}</span><b>{text}</b><time>{time}</time></article>)}</div></Panel>
    <PlaceholderBanner className="friends-play-banner" button="Open Rooms" onClick={() => {window.location.href='/rooms'}}/>
  </aside></div></div>
}

const mailItems = [
  ['Daily Reward','Your daily reward is ready!','Today','Rewards'],['Event: Winter Festival','A new limited-time event has begun!','Today','System'],['Room Invitation','VelvetRose invited you to a room!','Yesterday','Invites'],['Battle Pass Progress',"You've completed a new task!",'Yesterday','Rewards'],['Premium Rewards','Your Premium bonus has been delivered!','Nov 24','Rewards'],['Game Update v0.9.2','Patch notes and improvements.','Nov 23','System'],['Friend Request','StarPlayer wants to add you as a friend!','Nov 22','Invites'],['Compensation','Thank you for your patience!','Nov 21','System'],
]

function MailboxPage({ openDetails }: { openDetails: () => void }) {
  const [tab, setTab] = useState('Inbox (3)')
  const [selected, setSelected] = useState(0)
  const [page, setPage] = useState(1)
  const filtered = mailItems.filter(item => tab.startsWith('Inbox') || item[3] === tab)
  const messagesPerPage = 4
  const pageCount = Math.max(1, Math.ceil(filtered.length / messagesPerPage))
  const currentPage = Math.min(page, pageCount)
  const pageStart = (currentPage - 1) * messagesPerPage
  const pageMessages = filtered.slice(pageStart, pageStart + messagesPerPage)
  const message = filtered[selected] ?? filtered[0]
  const isDailyReward = message === mailItems[0]
  const detail = useRef<HTMLDivElement>(null)

  function changePage(nextPage: number) {
    const next = Math.min(pageCount, Math.max(1, nextPage))
    setPage(next)
    setSelected(Math.min((next - 1) * messagesPerPage, Math.max(0, filtered.length - 1)))
  }

  function selectMessage(index: number) {
    setSelected(index)
    if (detail.current?.getClientRects().length) return
    openDetails()
    requestAnimationFrame(() => detail.current?.focus())
  }
  return <div className="reference-page mailbox-reference-page"><div className="mailbox-window">
    <header className="mailbox-title"><span><Star size={20} fill="currentColor"/>Mailbox</span><WindowActions/></header>
    <Tabs className="mailbox-tabs" items={['Inbox (3)','System','Rewards','Invites','Archive']} value={tab} onChange={value => {setTab(value);setSelected(0);setPage(1)}}/>
    <div className="mailbox-workspace"><Panel title={<><Mail size={18}/>{tab}</>} className="mailbox-list-panel" action={<a className="detail-jump" href="#message-details">Message details</a>}>
      <div data-caze-scroll="" className="mail-list-scroll">
        {pageMessages.map((item,index)=>{
          const messageIndex = pageStart + index
          return <button className={`mail-list-row ${selected===messageIndex?'selected':''}`} key={item[0]} aria-pressed={selected === messageIndex} onClick={() => selectMessage(messageIndex)}>
            <span className="mail-unread-dot"/><span className="mail-type-icon">{messageIndex%3===0?<Gift size={27}/>:messageIndex%3===1?<Volume2 size={26}/>:<Mail size={27}/>}</span><span className="mail-summary"><b>{item[0]}</b><small>{item[1]}</small></span><time>{item[2]}</time><Star size={21}/>
          </button>
        })}
        {!filtered.length && <p className="collection-empty">No messages in this folder.</p>}
      </div>
      <div className="mail-pagination">
        <button aria-label="Previous page" disabled={currentPage <= 1} onClick={() => changePage(currentPage - 1)}><ChevronLeft size={20}/></button>
        <b>{currentPage} / {pageCount}</b>
        <button aria-label="Next page" disabled={currentPage >= pageCount} onClick={() => changePage(currentPage + 1)}><ChevronRight size={20}/></button>
      </div>
    </Panel>
      <Panel title={<><Mail size={19}/>{message?.[0] ?? 'Message details'}</>} className="mailbox-detail-panel" id="message-details" action={message && <div className="mail-meta"><span>From: Caze.exe System</span><span>Date: {message[2]}, 09:00</span></div>}>
        <div className="mail-detail-content" ref={detail} tabIndex={-1}>
          {isDailyReward && <PlaceholderBanner className="mail-reward-banner"/>}
          <p>{isDailyReward ? 'Hello, GoroSercapO!' : (message?.[1] ?? 'No message selected.')}</p>
          {isDailyReward && <><p>Here is your daily reward for visiting Caze.exe today! Come back tomorrow to keep your streak and get even bigger rewards!</p>
            <div className="mail-rewards">{[['Coins','×1,000'],['Gems','×50'],['XP','×500'],['Spin Ticket','×1']].map(([label,count],index)=><div className="mail-reward-card" key={label}><Placeholder className={`mail-reward-art tint-${index}`} label={`${label} reward placeholder`}/><b>{label}<small>{count}</small></b></div>)}</div></>}
          {message && <div className="mail-detail-actions"><Action tone="dark"><Archive size={16}/>Archive</Action>{isDailyReward && <Action className="mail-claim"><Gift size={18}/>Claim Rewards</Action>}</div>}
        </div>
      </Panel></div>
  </div></div>
}

const inventoryItems = ['Wolf’s Prestige Frame','Night City Banner','Golden Frame','Cherry Charm','Heart Effect','Vintage Shades','Caze Mug','Ace Cards','Royal Crown','Lucky Cat','Paw Print','Lucky Token','Velvet Bow','Star Effects','Red Rose','Spade Chip','Dice Pair']

function InventoryPage() {
  const [tab, setTab] = useState('All Items (142)')
  const [query, setQuery] = useSearchParams()
  const {character, equip} = useEquippedCharacter()
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(inventoryItems[0])
  const [view, setView] = useState('Grid')
  const list = inventoryItems.filter(item => item.toLowerCase().includes(search.toLowerCase()))
  const characters = query.get('tab') === 'characters'
  const frames = query.get('tab') === 'frames'
  const framesLabel = `Frames (${profileFrames.length})`
  const inventoryTabs = <Tabs items={['All Items (142)','Characters',framesLabel,'Banners (12)','Effects (10)','Consumables (24)']} value={characters ? 'Characters' : frames ? framesLabel : tab} onChange={value => {
    const next = new URLSearchParams(query)
    if (value === 'Characters') next.set('tab', 'characters')
    else if (value === framesLabel) next.set('tab', 'frames')
    else { next.delete('tab'); setTab(value) }
    setQuery(next, {replace:true})
  }}/>
  if (frames) return <FrameInventory tabs={inventoryTabs}/>
  if (characters) return <div className="reference-page inventory-reference-page character-inventory">
    <div className="inventory-layout-reference">
      <div className="inventory-main-reference">
        <PlaceholderBanner className="inventory-hero"/>
        {inventoryTabs}
        <Panel title="Characters" className="inventory-items-panel">
          <div className="character-choices" data-caze-scroll="" role="group" aria-label="Choose your character">
            {playableCharacters.map(option => <button key={option.id} type="button" className="character-choice" aria-label={option.name} aria-pressed={option.id === character.id} onClick={() => equip(option.id)}>
              <img src={option.portrait} alt=""/>
              <b>{option.name}</b>
              <small>{option.id === character.id ? <><Check size={13}/> Equipped</> : 'Equip'}</small>
            </button>)}
          </div>
          <div className="character-equipment-note">
            <span role="status">{character.name} is your profile avatar and Poker character.</span>
            <Link to="/profile">View profile <ChevronRight size={14}/></Link>
          </div>
        </Panel>
      </div>
      <Panel title="Equipped Character" className="character-inventory-preview">
        <img src={character.portrait} alt=""/>
        <h2>{character.name}</h2>
        <p>One character for your profile and your Poker table.</p>
      </Panel>
    </div>
  </div>
  return <div className="reference-page inventory-reference-page"><div className="inventory-layout-reference">
    <div className="inventory-main-reference"><PlaceholderBanner className="inventory-hero"/>{inventoryTabs}<div className="inventory-toolbar"><label className="search-control"><Search size={18}/><input value={search} onChange={event => setSearch(event.target.value)} aria-label="Search inventory" placeholder="Search items…"/></label><b>Sort:</b><select><option>Newest</option><option>Oldest</option></select><button aria-label="List view" className={view==='List'?'selected':''} onClick={() => setView('List')}>☷</button><button aria-label="Grid view" className={view==='Grid'?'selected':''} onClick={() => setView('Grid')}>▦</button></div><Panel title="Inventory Items" className="inventory-items-panel" action={<a className="detail-jump" href="#inventory-details">Item details</a>}><div data-caze-scroll="" className={`inventory-item-grid ${view==='List'?'list-view':''}`}>{list.map((item,index)=><button className={`inventory-item ${selected===item?'selected':''}`} key={item} aria-pressed={selected === item} onClick={() => setSelected(item)}><Placeholder className={`inventory-item-art tint-${index%6}`} label={`${item} image placeholder`}/><Heart className="item-favorite" size={18} fill="currentColor"/><b>{item}</b></button>)}</div><div className="inventory-pagination"><button aria-label="Previous inventory page"><ChevronLeft size={18}/></button><b>1 / 6</b><button aria-label="Next inventory page"><ChevronRight size={18}/></button><span>Items: 142 / 500</span><button aria-label="Increase inventory size"><Plus size={19}/></button></div></Panel></div>
    <Panel title="Item Details" className="inventory-details" id="inventory-details"><Placeholder className="inventory-detail-art" label={`${selected} image placeholder`}/><h2>{selected}</h2><div className="item-type-tags"><span>Profile Frame</span><b>★ Epic</b></div><p>A special cosmetic item for your profile.</p><Action><Check size={18}/>Equip</Action><Action tone="soft"><Heart size={18}/>Add to Favorites</Action></Panel>
  </div></div>
}

const shopItems = [['Slot Frame','2,200'],['Night City','1,800'],['Caze Avatar','1,200'],['Heart Effect','1,500'],['Dice Charm','800'],['Cherry Drink','600']]

function ShopPage({ openDetails }: { openDetails: () => void }) {
  const [tab, setTab] = useState('Featured')
  const [selected, setSelected] = useState('Goro Rey')
  const characters = [['Goro Rey','7,500'],['Velvet','7,500'],['Milo','6,800']]
  const preview = useRef<HTMLDivElement>(null)
  const selectedIndex = characters.findIndex(([name]) => name === selected)
  const price = characters[selectedIndex][1]

  function showCharacter(name: string) {
    setSelected(name)
    if (preview.current?.getClientRects().length) return
    openDetails()
    requestAnimationFrame(() => preview.current?.focus())
  }
  return <div className="reference-page shop-reference-page"><div className="shop-layout-reference"><div className="shop-main-reference"><PlaceholderBanner className="shop-hero"/><Tabs items={['Featured','Characters','Avatars','Frames','Banners','Effects','Consumables']} value={tab} onChange={setTab}/>
    <Panel title="Featured Characters" className="shop-featured-panel" action={<button className="panel-link" onClick={() => setTab('Characters')}>View All <ChevronRight size={14}/></button>}><div className="shop-character-grid">{characters.map(([name,price],index)=><article className="shop-character-card" key={name}><button aria-label={'Preview ' + name} aria-pressed={selected === name} onClick={() => showCharacter(name)}><Placeholder className={`shop-character-art tint-${index}`} label={`${name} character placeholder`}/><small>Character</small><span>♡</span></button><b>{name}</b><Action tone="gold"><Coins size={16}/>{price}</Action></article>)}<article className="shop-daily-deal"><Placeholder className="daily-deal-art" label="Daily deal image placeholder"/><div><b>Vintage Shades</b><small>Daily Deal</small></div><Action><Coins size={16}/>1,900</Action></article></div></Panel>
    <Panel title="Popular Items" className="shop-popular-panel" action={<button className="panel-link">View All <ChevronRight size={14}/></button>}><div data-caze-scroll="" className="shop-item-grid">{shopItems.map(([name,price],index)=><article key={name}><Placeholder className={`shop-item-art tint-${index}`} label={`${name} image placeholder`}/><b>{name}</b><Action tone="gold"><Coins size={14}/>{price}</Action></article>)}</div></Panel></div>
    <Panel title="Character Preview" className="shop-preview-panel"><div className="shop-preview-arrows" ref={preview} tabIndex={-1}><button aria-label="Previous character" onClick={() => setSelected(characters[(selectedIndex + characters.length - 1) % characters.length][0])}><ChevronLeft/></button><Placeholder className="shop-preview-art" label={`${selected} character placeholder`}/><button aria-label="Next character" onClick={() => setSelected(characters[(selectedIndex + 1) % characters.length][0])}><ChevronRight/></button></div><h2>{selected}</h2><div className="item-type-tags"><span><Gamepad2 size={15}/>Playable Character</span><b>★ Epic</b></div><p>A charismatic game host who always plays to win.</p><div className="shop-buy-row"><Action><Coins size={18}/>{price}</Action><Action tone="soft" aria-label="Add to cart"><ShoppingBag size={18}/></Action></div></Panel>
  </div></div>
}

function PremiumPage() {
  const benefits = [['Daily Login Reward','🎁 ×1','🎁 ×3'],['Coins from games','+0%','+50%'],['XP Gain','+0%','+50%'],['Battle Pass (Premium Track)','—','✓'],['Exclusive Characters','—','✓'],['Premium Cosmetics','Limited','Full Access'],['Monthly Gift','—','✓'],['Ad-free Experience','—','✓'],['Premium Badge & Profile Flair','—','♛']]
  return <div className="reference-page premium-reference-page"><div className="premium-layout-reference"><div className="premium-main-reference">
    <div className="premium-overview"><PlaceholderBanner className="premium-hero"/><Placeholder className="premium-title-art" label="Premium membership"/><Panel title="Benefits" className="premium-benefits"><div className="benefit-table" data-caze-scroll="" tabIndex={0} aria-label="Premium benefits"><div className="benefit-table-head"><b>Benefits</b><b>Free</b><b>Premium ♛</b></div>{benefits.map(([name,free,paid],index)=><div className="benefit-row" key={name}><span>{<IconMark icons={[Gift,Coins,Award,Crown,Gamepad2,Star,Gift,Shield,Sparkles]} index={index} size={17}/>}{name}</span><b>{free}</b><strong>{paid}</strong></div>)}</div></Panel></div>
    <Panel title="Premium Featured" className="premium-featured-panel"><div className="premium-feature-grid">{['Exclusive Characters','Special Cosmetics','More Rewards','Faster Progress','No Ads'].map((name,index)=><article key={name}><Placeholder className={`premium-feature-art tint-${index}`} label={`${name} placeholder`}/><b>{name}</b></article>)}</div></Panel>
  </div><aside className="premium-rail-reference"><Panel title="Exclusive Rewards" className="premium-exclusive"><div className="premium-exclusive-grid">{[1,2,3].map(index=><Placeholder key={index} label="Exclusive reward image placeholder" className={`tint-${index}`}/>)}</div></Panel><Panel title="Monthly Premium Gift" className="premium-gift-panel"><Placeholder className="monthly-gift-art" label="Monthly gift image placeholder"/><p>Get a special gift every 30 days!</p></Panel><Panel title="Choose Your Plan" className="premium-plan-panel"><div className="plan-card"><h2>♛ Premium — 30 Days</h2><p>All Premium benefits for 30 days.</p><div><Action><Coins size={21}/>9,900</Action><span><CalendarDays size={23}/>30<br/>Days</span></div></div></Panel></aside></div></div>
}

const battleLevels = [21, 22, 23, 24, 25, 26, 27, 30]
const levelRewards = ['1,000 Coins','×3','×10','Heart Effect','2,000 Coins','×1','×15','Mystery reward']
const premiumRewards = ['Banner','200 Gems','Avatar','Frame','×5','Crown','Headphones','Character']

function BattlePassPage() {
  const [premium, setPremium] = useState(false)
  const [claimed, setClaimed] = useState<number[]>([21,22,23,24])
  return <div className="reference-page battle-reference-page"><div className="battle-layout-reference">
    <Placeholder className="battle-hero-art" label="Battle Pass banner image placeholder"/>
    <Panel title="Season 5: Velvet Gamble" className="battle-season-panel"><Placeholder className="battle-season-art" label="Season artwork placeholder"/><b>Season Duration: Nov 1 – Dec 1</b><span>Remaining: 24d 16h</span></Panel>
    <div className="battle-progress-panel"><b className="battle-level-badge"><small>Lv.</small>24</b><div className="battle-xp"><b>Battle Pass XP</b><strong>2,400 / 3,000 XP</strong><Meter value={80} label="Battle Pass XP"/></div><Action onClick={() => setPremium(!premium)}>{premium ? 'Premium Pass Active' : 'Buy Premium Pass'}</Action></div>
    <section data-caze-scroll="" className="battle-track-viewport" tabIndex={0} aria-label="Battle Pass reward track" aria-describedby="battle-scroll-hint"><p className="table-scroll-hint" id="battle-scroll-hint">Scroll sideways to see later levels.</p><div className="battle-reward-track">
      <div className="track-level-head"><b>Level</b>{battleLevels.map((level, i) =><b className={level===24?'current':''} key={i}>Lv.{level}</b>)}</div>
      <div className="track-reward-row free-row"><strong>Free</strong>{battleLevels.map((level, i) =><button key={i} className={claimed.includes(level)?'claimed':''} disabled={level>24} onClick={() => setClaimed(values => values.includes(level) ? values : [...values,level])}><Placeholder label={`Free reward level ${level}`} className="reward-art"/><b>{levelRewards[i%levelRewards.length]}</b>{claimed.includes(level)&&<Check size={14}/>}</button>)}</div>
      <div className="track-reward-row premium-row"><strong>Premium</strong>{battleLevels.map((level, i) =><button key={i} onClick={() => setPremium(true)}><Placeholder label={`Premium reward level ${level}`} className="reward-art"/><b>{premiumRewards[i%premiumRewards.length]}</b></button>)}</div>
    </div></section>
    <Panel title="Season Tasks" className="battle-tasks-panel"><div className="battle-task-list">{[['Win 5 games in any mode','3 / 5','500 XP'],['Play 10 rounds of Poker','10 / 10','1,000 XP'],['Earn 50,000 Coins','32,000 / 50,000','1,500 XP']].map(([label,progress,xp],index)=><div className="battle-task-row" key={label}><span>{<IconMark icons={[Gamepad2,Dice5,Crown]} index={index} size={20}/>}{label}</span><Meter value={[60,100,64][index]} label={label}/><b>{progress}</b><strong>{xp}</strong></div>)}</div></Panel>
    <Panel title="Weekly Bonus" className="battle-weekly-panel"><div className="weekly-bonus-content"><Placeholder label="Weekly bonus image placeholder"/><b>Complete 5 season tasks to get a bonus reward!</b><Meter value={60} label="Weekly bonus progress"/><span>3 / 5</span></div></Panel>
  </div></div>
}

const eventList = [
  ['Cherry Blossom Cup','6d 12h'],['Moonlight Roulette','11d 4h'],['Login Festival','6d 12h'],['Winter Lights','Starts Dec 01'],['Lucky Screenshot Sunday','3d 8h'],['Velvet Night Carnival','24d 16h'],
]

function EventsPage({ openDetails }: { openDetails: () => void }) {
  const [tab, setTab] = useState('All Events')
  const [selected, setSelected] = useState('Velvet Night Carnival')
  const detail = useRef<HTMLHeadingElement>(null)

  function showEvent(name: string) {
    setSelected(name)
    if (detail.current?.getClientRects().length) return
    openDetails()
    requestAnimationFrame(() => detail.current?.focus())
  }
  return <div className="reference-page events-reference-page"><div className="events-layout-reference"><div className="events-main-reference"><PlaceholderBanner className="events-hero"/><Tabs items={['All Events','Active (3)','Upcoming (2)','Archive']} value={tab} onChange={setTab}/>
    <section className="featured-event-panel events-featured-cover">
      <div className="featured-event-portrait" aria-hidden="true"/>
      <div className="featured-event-copy"><h2>Velvet Night Carnival</h2><p>Remaining: 24d 16h</p></div>
      <Action onClick={() => showEvent('Velvet Night Carnival')}>Go to Event <ChevronRight size={17}/></Action>
    </section>
    <div className="events-bottom"><Panel title="Events" className="event-list-panel"><div data-caze-scroll="" className="event-list-scroll">{eventList.map(([name,time],index)=><button key={name} className={selected===name?'selected':''} aria-pressed={selected === name} onClick={() => showEvent(name)}><Placeholder label={`${name} event image placeholder`} className={`event-list-thumb tint-${index%5}`}/><span><b>{name}</b><small>{index===0?'Season 03 · ':''}{index===1?'Daily challenge · ':''}{index>1?'Event · ':''}{time}</small></span><ChevronRight size={17}/></button>)}</div></Panel>
      <Panel title="Event Gacha · Velvet Collection" className="event-gacha-panel"><div className="gacha-content"><div className="gacha-items">{[1,2,3].map(index=><Placeholder key={index} className={`gacha-item tint-${index}`} label="Event gacha item placeholder"/>)}</div><div className="gacha-actions"><Action tone="soft" aria-label="Gacha information"><Info size={20}/></Action><Action>Pull ×1 · 100</Action><Action>Pull ×10 · 900</Action></div></div></Panel></div>
  </div><aside className="events-rail-reference"><Panel title="Event Info" className="event-info-panel"><Placeholder className="event-info-art" label="Event artwork placeholder"/><h2 ref={detail} tabIndex={-1}>{selected}</h2><p>A special seasonal event with limited games, tasks and exclusive rewards!</p><b>Rewards Include:</b><div className="event-info-rewards">{[1,2,3,4].map(index=><Placeholder key={index} className={`tint-${index}`} label="Event reward image placeholder"/>)}</div></Panel><Panel title="Event Tasks" className="event-tasks-panel">{[['Play event games 5 times','3 / 5'],['Win 3 rounds in any mode','1 / 3'],['Collect 1,000 event tokens','650 / 1,000']].map(([label,progress],index)=><div className="event-task" key={label}><b>{<IconMark icons={[Gamepad2,Dice5,Star]} index={index} size={22}/>}{label}</b><span>{progress}</span><Meter value={[60,33,65][index]} label={label}/></div>)}</Panel></aside></div></div>
}

function TasksPage() {
  const [claimed, setClaimed] = useState([true,true,true,true,true,false,false])
  const [done, setDone] = useState([false,false,false,false])
  const toggleClaim = (index: number) => setClaimed(days => days.map((v,i)=>i===index?!v:v))
  return <div className="reference-page tasks-reference-page"><section className="daily-login-board"><Placeholder className="daily-login-character" label="Daily login character image placeholder"/><div className="daily-login-content"><h1>Daily Login Calendar</h1><p>Log in every day to get rewards!</p><b>Current Streak: 5 days ♡</b><div className="daily-days">{Array.from({length:7},(_,i)=><button key={i} className={`${claimed[i]?'claimed':''} ${i===4?'today':''}`} aria-pressed={claimed[i]} onClick={() => toggleClaim(i)}><b>Day {i+1}{claimed[i]&&<Check size={14}/>}</b><Placeholder label={`Day ${i+1} reward placeholder`} className={`daily-day-art tint-${i}`}/><strong>{['1,000','×3','×5','×50','×1','Reward','Reward'][i]}</strong></button>)}</div></div><Placeholder className="daily-login-gift" label="Daily gift image placeholder"/></section>
    <div className="daily-task-grid"><Panel title="Daily Spin" className="daily-spin-panel"><div className="spin-content"><Placeholder className="spin-art" label="Daily spin image placeholder"/><div><p>Spin once per day for a random reward!</p><Action>Spin Now <ChevronRight size={16}/></Action></div></div></Panel><Panel title="Daily Tasks" className="daily-tasks-panel" action={<span><Clock3 size={14}/>Refresh in: 16:24:09</span>}>{[['Play 3 games in any mode','1 / 3','500'],['Win 1 round','0 / 1','1,000'],['Send a friend request','0 / 1','200'],['Claim the Daily Spin','0 / 1','300']].map(([label,progress,reward],index)=><div className="daily-task-row" key={label}><button aria-label={`Complete ${label}`} aria-pressed={done[index]} onClick={() => setDone(items => items.map((v,i)=>i===index?!v:v))}>{done[index]?<Check size={24}/>: <IconMark icons={[Gamepad2,Dice5,Heart,Gift]} index={index} size={25}/>}</button><div><b>{label}</b><span>{progress}</span><Meter value={done[index]?100:[33,0,0,0][index]} label={label}/></div><strong><Coins size={19}/>{reward}</strong></div>)}</Panel><Panel title="Streak Rewards" className="streak-rewards-panel"><p>Log in several days in a row to get bigger rewards!</p><div className="streak-grid">{['3 Days','7 Days','14 Days','21 Days','28 Days'].map((day,index)=><article key={day}><b>{day}</b><Placeholder label={`${day} reward placeholder`} className={`tint-${index}`}/><strong>{['2,000','Gift','×300','Frame','Avatar'][index]}</strong></article>)}</div></Panel><Panel title="Weekly Tasks" className="weekly-tasks-panel" action={<span><Clock3 size={14}/>Refresh in: 6d 16h</span>}>{[['Complete 15 daily tasks','5 / 15','2,000 XP'],['Play 10 games','3 / 10','2,000 XP'],['Win 5 games','1 / 5','100 Gems']].map(([label,progress,reward],index)=><div className="weekly-task-row" key={label}><span>{<IconMark icons={[Crown,Gamepad2,Trophy]} index={index} size={24}/>}</span><b>{label}</b><strong>{progress}</strong><Meter value={[33,30,20][index]} label={label}/><em>{reward}</em></div>)}</Panel></div>
  </div>
}

const ranks = [['VelvetJack','Lv.117','2,845,300'],['RazeWolf','Lv.113','2,611,920'],['Margo.exe','Lv.110','2,509,470'],['NoirCrown','Lv.108','2,480,000'],['LuckyBunny','Lv.106','2,372,580'],['CigarBear','Lv.105','2,301,260'],['CitrusShot','Lv.104','2,284,110'],['PixelHunk','Lv.103','2,201,980'],['AstraDice','Lv.102','2,165,430'],['GoroSeracap','Lv.101','2,140,000']]

function LeaderboardPage() {
  const [tab, setTab] = useState('Overall')
  return <div className="reference-page leaderboard-reference-page"><div className="leaderboard-layout-reference"><div className="leaderboard-main-reference"><PlaceholderBanner className="leaderboard-hero"/><Tabs items={['Overall','Weekly','Monthly','Biggest Wins','Events']} value={tab} onChange={setTab}/><p className="table-scroll-hint" id="rank-scroll-hint">Scroll the table sideways if needed.</p><section data-caze-scroll="" className="rank-table" tabIndex={0} aria-label="Leaderboard rankings" aria-describedby="rank-scroll-hint">
    <table className="rank-grid">
      <thead><tr><th scope="col">#</th><th scope="col">Player</th><th scope="col">Level</th><th scope="col">Total Points</th></tr></thead>
      <tbody>{ranks.map(([name,level,points],index)=><tr className={index<3?'rank-podium':''} key={name}>
        <th scope="row">{index+1}</th>
        <td><span className="rank-player"><Placeholder className={`rank-avatar tint-${index%5}`} label={`${name} avatar`}/><b>{name}</b></span></td>
        <td>{level}</td><td><strong>{points}</strong></td>
      </tr>)}</tbody>
    </table>
  </section></div><aside className="leaderboard-rail-reference"><Panel title="Your Rank" className="your-rank-panel"><div className="your-rank-info"><Placeholder className="your-rank-avatar" label="Your avatar placeholder"/><div><b>GoroSercap</b><Meter value={42} label="Rank progress"/><strong>Total Points<br/>2,140,000</strong></div><b className="rank-number">#10</b></div></Panel><Panel title="Weekly Ranking" className="weekly-ranking-panel" action={<span><Clock3 size={14}/>Resets in: 6d 12h</span>}>{ranks.slice(0,3).map(([name,,points],index)=><article className="weekly-rank-row" key={name}><strong>{index+1}</strong><Placeholder className={`weekly-avatar tint-${index}`} label="Player avatar placeholder"/><b>{name}</b><span>{points}</span></article>)}</Panel><Panel title="Biggest Wins" className="biggest-wins-panel">{[['CigarBear','50,000,000','High Roller'],['Margo.exe','32,000,000','Poker'],['RazeWolf','28,500,000','Roulette']].map(([name,value,game],index)=><article className="biggest-win-row" key={name}><span>{<IconMark icons={[Crown,Trophy,Star]} index={index} size={30}/>}</span><Placeholder className={`win-avatar tint-${index}`} label="Winner avatar placeholder"/><b>{name}<small><Coins size={15}/>×{value}</small></b><small>{game}</small></article>)}</Panel></aside></div></div>
}

const achievementRows = [['High Roller','Win a total of 10,000,000 Coins.','6,250,000 / 10,000,000','×300'],['Collector','Obtain 50 cosmetic items.','32 / 50','×1'],['Character Master','Unlock 10 playable characters.','7 / 10','×1'],['Socialite','Add 20 friends.','12 / 20','×5,000'],['Event Veteran','Complete 10 event activities.','6 / 10','×200'],['Lucky Streak','Win 5 times in a row in any mode.','3 / 5','×5,000'],['???','A hidden achievement. Keep playing to discover it!','0 / 1','Locked']]

function AchievementsPage({ openDetails }: { openDetails: () => void }) {
  const [category, setCategory] = useState('All Achievements')
  const [selected, setSelected] = useState(0)
  const categories = [['All Achievements','268'],['Gameplay','72'],['Collection','46'],['Characters','28'],['Events','34'],['Social','24'],['Challenges','36'],['Secret','28']]
  const [claim, setClaim] = useState(false)
  const current = achievementRows[selected]
  const detail = useRef<HTMLHeadingElement>(null)

  function showAchievement(index: number) {
    setSelected(index)
    if (detail.current?.getClientRects().length) return
    openDetails()
    requestAnimationFrame(() => detail.current?.focus())
  }
  return <div className="reference-page achievements-reference-page"><div className="achievements-layout-reference"><PlaceholderBanner className="achievements-hero"/><div className="achievement-progress-bar"><b><Trophy size={21}/>Overall Progress</b><Meter value={52} label="Overall achievement progress"/><strong>142 / 268&nbsp; (52%)</strong><Action disabled={claim} onClick={() => setClaim(true)}><Gift size={18}/>{claim?'All Claimed':'Claim All Available'}</Action></div>
    <Panel title="Categories" className="achievement-categories"><div>{categories.map(([name,count],index)=><button key={name} className={category===name?'selected':''} aria-pressed={category === name} onClick={() => setCategory(name)}><span>{<IconMark icons={[Star,Dice5,Ticket,Users,CalendarDays,Users,Award,CircleHelp]} index={index} size={19}/>}</span><b>{name}</b><strong>({count})</strong></button>)}</div></Panel>
    <Panel title="All Achievements" className="achievement-list-panel" action={<label>Sort: <select><option>Progress ↓</option><option>Name A–Z</option></select></label>}><div data-caze-scroll="" className="achievement-list-scroll">{achievementRows.map(([name,desc,progress,reward],index)=><button key={name} className={`achievement-row ${selected===index?'selected':''}`} aria-pressed={selected === index} onClick={() => showAchievement(index)}><Placeholder className={`achievement-icon tint-${index%5}`} label={`${name} achievement icon placeholder`}/><span><b>{name}</b><small>{desc}</small></span><strong>{progress}</strong><Meter value={[62,64,70,60,60,60,0][index]} label={`${name} progress`}/><em>{reward}</em><ChevronRight size={18}/></button>)}</div></Panel>
    <Panel title="Achievement Details" className="achievement-details-panel"><div className="achievement-detail-top"><Placeholder label="Achievement badge placeholder"/><div><h2 ref={detail} tabIndex={-1}>{current[0]}</h2><b>★ Legendary　◇</b><p>{current[1]}</p></div></div><div className="achievement-progress-copy"><b>Progress:</b><strong>{current[2]}</strong></div><Meter value={[62,64,70,60,60,60,0][selected]} label="Achievement progress"/><Panel title="Rewards:" className="achievement-rewards"><div>{[1,2,3].map(index=><Placeholder key={index} label="Achievement reward placeholder" className={`tint-${index}`}/>)}</div><Action tone="soft" disabled={claim} onClick={() => setClaim(true)}>{claim?'Claimed':'Claim Reward'}</Action></Panel><Panel title="Related Achievements" className="related-achievements"><div className="related-achievement-list" data-caze-scroll="" tabIndex={0} aria-label="Related achievements">{['Big Winner','Jackpot!','Casino King'].map((name,index)=><article key={name}><Placeholder label="Related achievement placeholder" className={`tint-${index}`}/><b>{name}<small>{index===2?'Win a total of 50,000,000 Coins.':'Complete a related milestone.'}</small></b><span>{index<2?'✓':'🔒'}</span></article>)}</div></Panel></Panel>
  </div></div>
}

const settingTabs = ['General','Account','Privacy','Notifications','Audio','Interface','More']

function SettingsPage() {
  const [tab, setTab] = useState('General')
  const [toggles, setToggles] = useState<Record<string,boolean>>({'Launch on Startup':true,'Remember Last Page':true,'Auto-Check for Updates':true,'Show Player Animations':true,'Show Special Effects':true,'Compact Game UI':false,'Confirm High-Value Actions':true,'Auto-Ready in Rooms':false})
  const [volumes, setVolumes] = useState<Record<string,number>>({'Master Volume':100,Music:80,SFX:90,'UI Sounds':70,Voice:100})
  const flip = (label: string) => setToggles(state => ({...state,[label]:!state[label]}))
  return <div className="reference-page settings-reference-page"><div className="settings-layout-reference"><div className="settings-main-reference"><PlaceholderBanner className="settings-hero"/><Tabs items={settingTabs} value={tab} onChange={setTab}/><div className="settings-panels-grid">
    <Panel title="General" className="settings-general-panel">{[['Language','English'],['Time Zone','(UTC+3) Moscow'],['Currency Display','Coins & Gems']].map(([label,value])=><label className="setting-select-row" key={label}><span>{label}</span><select defaultValue={value}><option>{value}</option><option>System Default</option></select></label>)}{['Launch on Startup','Remember Last Page','Auto-Check for Updates'].map(label=><label className="setting-toggle-row" key={label}><span>{label}</span><button aria-label={label} aria-pressed={toggles[label]} onClick={() => flip(label)} className={toggles[label]?'on':''}>{toggles[label]?'ON':'OFF'}<i/></button></label>)}</Panel>
    <Panel title="Gameplay" className="settings-gameplay-panel">{['Show Player Animations','Show Special Effects','Compact Game UI','Confirm High-Value Actions','Auto-Ready in Rooms'].map(label=><label className="setting-toggle-row" key={label}><span>{label}</span><button aria-label={label} aria-pressed={toggles[label]} onClick={() => flip(label)} className={toggles[label]?'on':''}>{toggles[label]?'ON':'OFF'}<i/></button></label>)}</Panel>
    <Panel title="Interface" className="settings-interface-panel"><label className="setting-range-row"><span>UI Scale</span><input type="range" min="80" max="120" defaultValue="100"/><b>100%</b></label><div className="theme-picker"><b>Theme</b><div>{['Classic (Caze)','Midnight (Blue)','Mint (Cyan)','Lavender (Purple)','Retro XP'].map((theme,index)=><button className={`theme-swatch theme-${index}`} key={theme} aria-label={theme}><Placeholder label={`${theme} theme preview placeholder`}/><small>{theme}</small></button>)}</div></div><label className="setting-background-row"><b>Background</b><button aria-label="Previous background"><ChevronLeft size={17}/></button><Placeholder label="Background image placeholder"/><button aria-label="Next background"><ChevronRight size={17}/></button></label></Panel>
    <Panel title="Audio" className="settings-audio-panel">{Object.entries(volumes).map(([label,value],index)=><label className="setting-range-row" key={label}><span>{index===0?<Volume2 size={18}/>:index===1?<Music size={18}/>:<Bell size={18}/>} {label}</span><input aria-label={label} type="range" min="0" max="100" value={value} onChange={event => setVolumes(state => ({...state,[label]:Number(event.target.value)}))}/><b>{value}%</b></label>)}</Panel>
  </div></div><aside className="settings-rail-reference"><Panel title="Profile Preview" className="settings-profile-panel"><div className="settings-profile-head"><Placeholder className="settings-avatar" label="Profile avatar placeholder"/><b>GoroSercap</b><button aria-label="Edit profile"><Settings size={17}/></button></div><Placeholder className="settings-profile-banner" label="Profile banner image placeholder"/><div className="settings-cosmetic-row">{[1,2,3,4].map(index=><Placeholder key={index} label="Cosmetic image placeholder" className={`tint-${index}`}/>)}</div><Action>Customize Profile… <ChevronRight size={15}/></Action></Panel><Panel title="Other" className="settings-other-panel">{[['Open Data Folder',Store],['Clear Cache…',SlidersHorizontal],['Credits',Info],['Terms of Service',Shield],['Privacy Policy',Shield]].map(([label,Icon])=><button key={label as string} className="settings-other-row"><Icon size={20}/><b>{label as string}</b><ChevronRight size={17}/></button>)}</Panel></aside></div></div>
}

function RoomsPage() {
  const [params,setParams]=useSearchParams()
  const initialTab=params.get('tab')==='mine'?'My Rooms':params.get('tab')==='invites'?'Invites':'Public Rooms'
  const [tab,setTab]=useState(initialTab)
  useEffect(()=>setTab(initialTab),[initialTab])
  const [search,setSearch]=useState('')
  const requestedGame=params.get('game')
  const validGame=requestedGame && Object.hasOwn(gameLabels,requestedGame)?requestedGame as Game:null
  const openingCreate=params.get('create')==='1'
  const [showCreate,setShowCreate]=useState(openingCreate)
  const [name,setName]=useState((validGame?gameLabels[validGame]:'Poker')+' table')
  const [game,setGame]=useState<Game>(validGame??'poker')
  const [filter,setFilter]=useState<string>(validGame??'all')
  useEffect(()=>{
    if(!validGame)return
    setGame(validGame);setName(gameLabels[validGame]+' table');setFilter(validGame)
  },[validGame,openingCreate])
  useEffect(()=>{if(openingCreate)setShowCreate(true)},[openingCreate,validGame])
  const [rule,setRule]=useState('holdem')
  const [visibility,setVisibility]=useState<'public'|'private'>('public')
  const [seats,setSeats]=useState({poker:4,blackjack:4})
  const [roomBots,setRoomBots]=useState<Partial<Record<Game,PokerBot[]>>>({})
  const capacity=game==='poker'||game==='blackjack'?seats[game]:game==='mahjong'?4:1
  const bots=roomBots[game]??[]
  const [failure,setFailure]=useState('')
  const [busy,setBusy]=useState(false)
  const navigate=useNavigate()
  const {directory,error,refresh}=useNetworkRooms()
  const {character}=useEquippedCharacter()
  const full=useRoomEntry().full
  function openCreate(){setFailure('');setShowCreate(true)}
  function closeCreate(){
    setFailure('');setShowCreate(false)
    if(openingCreate){
      const next=new URLSearchParams(params);next.delete('create');setParams(next,{replace:true})
    }
  }
  const rows=tab==='History'?directory?.history:tab==='Invites'?directory?.invites:directory?.rooms.filter(r=>tab==='My Rooms'?r.joined:r.visibility==='public')
  const visible=(rows??[]).filter(r=>(filter==='all'||r.game===filter) && (r.name+' '+gameLabels[r.game]+' '+(r.rule??'')).toLowerCase().includes(search.toLowerCase()))
  return <div className="reference-page rooms-reference-page"><div className="rooms-layout-reference"><div className="rooms-main-reference">
    <div className="rooms-hero rooms-cover"><img src="/assets/gamepad-rooms.png" alt=""/><div><h2>Game Rooms</h2><p>Play together or watch a table.</p></div><Action onClick={openCreate}>Create Room <ChevronRight size={16}/></Action></div>
    <Tabs items={['Public Rooms','My Rooms','Invites','History']} value={tab} onChange={setTab}/>
    <div className="rooms-toolbar"><label className="search-control"><Search size={17}/><input aria-label="Search rooms" placeholder="Search room…" value={search} onChange={e=>setSearch(e.target.value)}/></label>
      <select aria-label="Filter by game" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All games</option>{Object.entries(gameLabels).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></div>
    <Panel title={tab} className="rooms-list-panel" action={<Link className="panel-link" to="/rooms/practice">Local practice</Link>}><div className="room-list-scroll" data-caze-scroll="">
      {error && <p role="alert">{error}</p>}
      {visible.map(row=>{
        const live=directory?.rooms.find(r=>r.id===row.id)
        return <article key={row.id} className="room-list-row"><img className="room-game-art" src={'/assets/desktop-art/'+(row.game==='wheel-of-fortune'?'wheel':row.game)+'.jpg'} alt=""/>
          <div><b>{row.name}</b><small>{live?.host} · {gameLabels[row.game]} {row.rule && pokerRules[row.rule].short}</small></div>
          <span><Users size={15}/>{live?isTimed(live.game)?live.players+' playing':live.players+' / '+live.capacity:'—'}</span><span className="room-public-pill">{live?(live.visibility==='private'?'Invite only · ':'')+live.phase:'Closed'}</span>
          <div className="room-entry-action">{live && <Link className="action-button gold" to={roomPath(row.id)}>{live.joined?'Open':'Visit'}</Link>}</div></article>
      })}
      {!error&&!visible.length && <p className="collection-empty" role="status">{!directory?'Connecting…':tab==='Invites'?'No invitation links opened yet.':tab==='History'?'No visits yet.':!rows?.length?'No rooms yet. Create a room to start.':'No matching rooms.'}</p>}
    </div></Panel></div><aside className="rooms-rail-reference"><Panel title="Create Room" className="rooms-create-panel">
      <div className="rooms-create-launcher"><p>Choose a game and set up your room.</p><Action onClick={openCreate}>Open room setup <ChevronRight size={16}/></Action></div>
    </Panel><Panel title="Practice" className="rooms-info-panel"><Link className="action-button soft" to="/rooms/practice">Local practice</Link></Panel></aside></div>
    {showCreate && <RoomCreationDialog game={game} busy={busy} disabled={busy||full||!directory||name.trim().length<2} onClose={closeCreate} onSubmit={async e=>{
        e.preventDefault()
        if(busy || full || !directory || name.trim().length<2)return
        setBusy(true);setFailure('')
        try{const r=await roomApi<RoomView>('',{name,rule,capacity,game,visibility,bots,character:character.id});await refresh();navigate(roomPath(r.id))}
        catch(err){setFailure(errorText(err))}finally{setBusy(false)}
      }}>
        <RoomSetupDetails game={game}/>
        <section className="poker-setup-seats create-room-fields" aria-label="Room options">
        <label>Room name<input id="room-create-name" autoFocus required minLength={2} maxLength={32} value={name} onChange={e=>setName(e.target.value)}/></label>
        <label>Game<select aria-label="Room game" value={game} onChange={e=>{const next=e.target.value as Game;setGame(next);if(name===gameLabels[game]+' table')setName(gameLabels[next]+' table')}}>{Object.entries(gameLabels).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
        <label>Visibility<select aria-label="Room visibility" value={visibility} onChange={e=>setVisibility(e.target.value==='private'?'private':'public')}>
          <option value="public">Public</option><option value="private">Invite only</option>
        </select></label>
        {visibility==='private' && <p>Hidden from Public Rooms. Share the invitation link with people you want to let in.</p>}
        {game==='poker' && <label>Poker rules<select aria-label="Poker rules" value={rule} onChange={e=>setRule(e.target.value)}>{Object.entries(pokerRules).map(([id,r])=><option key={id} value={id}>{r.short}</option>)}</select></label>}
        {(game==='poker'||game==='blackjack') && <label>Seats<select aria-label="Seats" value={capacity} onChange={e=>setSeats({...seats,[game]:Number(e.target.value)})}>{(game==='poker'?[2,3,4,5,6]:[1,2,3,4,5,6]).map(n=><option key={n} value={n} disabled={n<=bots.length}>{n}</option>)}</select></label>}
        {full && <p>Ten active sessions. Close one to create a table.</p>}{error && <p role="alert">{error}</p>}{failure && <p role="alert">{failure}</p>}
        </section>
        <RoomBotsSetup game={game} capacity={capacity} bots={bots} disabled={busy} onChange={next=>setRoomBots({...roomBots,[game]:next})}/>
      </RoomCreationDialog>}
    </div>
}

function ReferencePage({ openCatalog, openDetails }: { openCatalog: () => void; openDetails: () => void }) {
  const pathname = useLocation().pathname
  if (pathname === '/profile' || pathname === '/') return <ProfilePage/>
  if (pathname === '/casino') return <CasinoPage openCatalog={openCatalog}/>
  if (pathname === '/rooms') return <RoomsPage/>
  if (pathname.startsWith('/rooms/')) return <Navigate to="/rooms" replace/>
  if (pathname === '/friends') return <FriendsPage/>
  if (pathname === '/mailbox') return <MailboxPage openDetails={openDetails}/>
  if (pathname === '/inventory') return <InventoryPage/>
  if (pathname === '/shop') return <ShopPage openDetails={openDetails}/>
  if (pathname === '/premium') return <PremiumPage/>
  if (pathname === '/battle-pass') return <BattlePassPage/>
  if (pathname === '/events') return <EventsPage openDetails={openDetails}/>
  if (pathname === '/tasks') return <TasksPage/>
  if (pathname === '/leaderboard') return <LeaderboardPage/>
  if (pathname === '/achievements') return <AchievementsPage openDetails={openDetails}/>
  if (pathname === '/settings') return <SettingsPage/>
  if (pathname.startsWith('/games/')) return <GamePreviewPage/>
  const title = navItems.find(item => item.path === pathname)?.label ?? 'Caze.exe'
  return <div className="reference-page unknown-reference"><Panel title={title}><PlaceholderBanner/></Panel></div>
}

const compactSections: Record<string, string[]> = {
  profile: ['My Profile', 'Status & badges', 'Games & events', 'Daily & news'],
  casino: ['Games', 'Favorites & Quick Play', 'Winners & promos'],
  rooms: ['Rooms', 'Create Room', 'Practice'],
  'room-lobby': ['Lobby', 'Room details'],
  'game-preview': ['Game view', 'Game controls'],
  friends: ['Friends', 'Requests & activity'],
  mailbox: ['Messages', 'Message details'],
  shop: ['Featured', 'Item preview', 'Popular items'],
  'battle-pass': ['Reward track', 'Season & tasks'],
  premium: ['Benefits', 'Plan & rewards'],
  events: ['Events', 'Event details', 'Velvet Collection'],
  tasks: ['Login calendar', 'Daily tasks', 'Weekly tasks'],
  leaderboard: ['Leaderboard', 'Rank & wins'],
  achievements: ['Achievements', 'Details', 'Categories'],
  settings: ['General', 'Gameplay', 'Interface', 'Audio', 'Profile & other'],
}

export function ReferenceDesktop() {
  const { pathname } = useLocation()
  const section = pathname.startsWith('/rooms/') ? 'room-lobby'
    : pathname.startsWith('/games/') ? 'game-preview'
    : pathname.slice(1)
  const sections = compactSections[section]
  const [selection, setSelection] = useState({ path: '', index: 0 })
  const active = selection.path === pathname ? selection.index : 0
  return <div className={sections ? 'caze-route-viewport has-compact-sections' : 'caze-route-viewport'} data-compact-route={section} data-compact-view={active}>
    {sections && <div className="page-tabs compact-sections" role="group" aria-label="Sections for compact view">{sections.map((label, index) =>
      <button key={label} type="button" aria-pressed={active === index} className={active === index ? 'selected' : ''} onClick={() => setSelection({ path: pathname, index })}>{label}</button>
    )}</div>}
    <ReferencePage key={pathname} openCatalog={() => setSelection({ path: pathname, index: 0 })} openDetails={() => setSelection({ path: pathname, index: 1 })}/>
  </div>
}
