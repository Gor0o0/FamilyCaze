import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Check, ChevronDown, ChevronRight, Coins, Crown, Edit3, Gamepad2, Gift,
  Heart, Minus, Plus, Sparkles, Star, X,
} from 'lucide-react'
import { characterImageStyle, gameCharacters } from '../data/characters'
import { profileAvatars, profileFrames, profileInventoryEvent, readProfileInventory, selectProfileCosmetic, type ProfileAvatar, type ProfileCosmeticKind } from '../data/profileInventory'
import './Profile.css'

type ProfileDialog = { kind: 'profile' | 'about' | 'status' | 'achievements' | 'tasks' | 'news' | 'games' | 'game' | 'replace' | 'coming'; game?: string; widget?: string }
type TaskItem = { label: string; goal: number; reward: number; done: boolean }
type NewsItem = { icon: string; title: string; date: string }

function avatarArtStyle(avatar: ProfileAvatar): CSSProperties {
  if (avatar.art) return { backgroundImage: `url("${avatar.art}")`, backgroundSize: 'cover', backgroundPosition: 'center' }
  if (avatar.gameId) return { ...characterImageStyle(gameCharacters[avatar.gameId]), backgroundSize: '305% auto', backgroundPosition: 'left bottom' }
  return {}
}

const gameChoices = [
  { label: 'Slots', id: 'slots', icon: '🎰' },
  { label: 'Blackjack', id: 'blackjack', icon: '🂡' },
  { label: 'Roulette', id: 'roulette', icon: '🎡' },
  { label: 'Crash', id: 'crash', icon: '🚀' },
  { label: 'Mines', id: 'mines', icon: '💣' },
]
const initialTasks: TaskItem[] = [
  { label: 'Play any game', goal: 1, reward: 100, done: false },
  { label: 'Win 3 rounds', goal: 3, reward: 250, done: false },
  { label: 'Spin the Daily Wheel', goal: 1, reward: 50, done: false },
  { label: 'Visit the Casino Lobby', goal: 1, reward: 75, done: false },
  { label: 'Play with a friend', goal: 1, reward: 125, done: false },
  { label: 'Open your mailbox', goal: 1, reward: 25, done: false },
]
const newsItems: NewsItem[] = [
  { icon: '❄️', title: 'Winter Event is now live!', date: 'Dec 1' },
  { icon: '🎁', title: 'New avatar frames in the Shop!', date: 'Nov 28' },
  { icon: '🎮', title: 'Esports Betting — Coming Soon!', date: 'Nov 25' },
  { icon: '✦', title: 'Daily rewards have been refreshed.', date: 'Nov 22' },
  { icon: '♛', title: 'Premium member gifts are on the way.', date: 'Nov 18' },
]

function ProfilePanel({ title, children, action, className = '' }: { title: ReactNode; children: ReactNode; action?: ReactNode; className?: string }) {
  return <section className={`ref-panel ${className}`}>
    <header className="ref-panel-title"><span><Sparkles size={14} fill="currentColor"/>{title}</span>{action}</header>
    {children}
  </section>
}

function DialogWindow({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const popupRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{ x: number; y: number } | null>(null)
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null)
  const startDrag = (event: PointerEvent<HTMLElement>) => {
    if ((event.target as HTMLElement).closest('button')) return
    const box = popupRef.current?.getBoundingClientRect()
    if (!box) return
    dragRef.current = { x: event.clientX - box.left, y: event.clientY - box.top }
    setPosition({ left: box.left, top: box.top })
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const moveDrag = (event: PointerEvent<HTMLElement>) => {
    if (!dragRef.current || !popupRef.current) return
    const box = popupRef.current.getBoundingClientRect()
    setPosition({
      left: Math.max(0, Math.min(window.innerWidth - box.width, event.clientX - dragRef.current.x)),
      top: Math.max(0, Math.min(window.innerHeight - box.height, event.clientY - dragRef.current.y)),
    })
  }
  const style: CSSProperties = position
    ? { left: position.left, top: position.top, transform: 'none' }
    : { left: '50%', top: '50%', transform: 'translate(-50%, -50%)' }
  return <div className="ref-dialog-backdrop" onPointerDown={event => { if (event.target === event.currentTarget) close() }}>
    <section className="ref-dialog" role="dialog" aria-modal="true" aria-label={title} ref={popupRef} style={style}>
      <header className="ref-dialog-title" onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={() => { dragRef.current = null }} onPointerCancel={() => { dragRef.current = null }}>
        <strong><Sparkles size={14}/> {title}</strong>
        <span><button type="button" aria-label="Minimize and close" onClick={close}><Minus size={13}/></button><button type="button" className="dialog-close" aria-label="Close" onClick={close}><X size={14}/></button></span>
      </header>
      <div className="ref-dialog-body">{children}</div>
    </section>
  </div>
}

export default function Profile() {
  const navigate = useNavigate()
  const [dialog, setDialog] = useState<ProfileDialog | null>(null)
  const [displayName, setDisplayName] = useState('0GoroSercap0')
  const [nameDraft, setNameDraft] = useState(displayName)
  const [profileInventory, setProfileInventory] = useState(readProfileInventory)
  const [editorTab, setEditorTab] = useState<ProfileCosmeticKind>('avatar')
  const [about, setAbout] = useState('Just a regular player trying to get lucky. ♡')
  const [aboutDraft, setAboutDraft] = useState(about)
  const [presence, setPresence] = useState('Online')
  const [activity, setActivity] = useState('Playing Slots')
  const [presenceDraft, setPresenceDraft] = useState(presence)
  const [activityDraft, setActivityDraft] = useState(activity)
  const [achievementCount, setAchievementCount] = useState(68)
  const [achievementDraft, setAchievementDraft] = useState('68')
  const [loginDays, setLoginDays] = useState([true, false, false, false, false, false, false])
  const [tasks, setTasks] = useState(initialTasks)
  const [decor, setDecor] = useState(0)

  useEffect(() => {
    if (!dialog) return
    const onEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setDialog(null) }
    document.addEventListener('keydown', onEscape)
    return () => document.removeEventListener('keydown', onEscape)
  }, [dialog])

  useEffect(() => {
    const syncProfileInventory = () => setProfileInventory(readProfileInventory())
    window.addEventListener(profileInventoryEvent, syncProfileInventory)
    window.addEventListener('storage', syncProfileInventory)
    return () => {
      window.removeEventListener(profileInventoryEvent, syncProfileInventory)
      window.removeEventListener('storage', syncProfileInventory)
    }
  }, [])

  const selectedAvatar = profileAvatars.find(avatar => avatar.id === profileInventory.selectedAvatarId) ?? profileAvatars[0]
  const selectedFrame = profileFrames.find(frame => frame.id === profileInventory.selectedFrameId) ?? profileFrames[0]
  const ownedAvatars = profileAvatars.filter(avatar => profileInventory.avatarIds.includes(avatar.id))
  const ownedFrames = profileFrames.filter(frame => profileInventory.frameIds.includes(frame.id))
  const selectCosmetic = (kind: ProfileCosmeticKind, id: string) => setProfileInventory(selectProfileCosmetic(kind, id))
  const openProfile = () => { setNameDraft(displayName); setEditorTab('avatar'); setDialog({ kind: 'profile' }) }
  const openWidget = (kind: 'about' | 'status' | 'achievements') => {
    if (kind === 'about') setAboutDraft(about)
    if (kind === 'status') { setPresenceDraft(presence); setActivityDraft(activity) }
    if (kind === 'achievements') setAchievementDraft(String(achievementCount))
    setDialog({ kind })
  }
  const openGame = (game: string) => {
    const picked = gameChoices.find(item => item.label === game)
    if (picked) navigate(`/games/${picked.id}`, { state: { playerAvatar: { name: displayName, character: selectedAvatar.name, frameColor: selectedFrame.color, avatarId: selectedAvatar.id, frameId: selectedFrame.id } } })
    else setDialog({ kind: 'game', game })
  }
  const toggleTask = (index: number) => setTasks(current => current.map((task, i) => i === index ? { ...task, done: !task.done } : task))

  const renderTask = (task: TaskItem, index: number, popup = false) => {
    const progress = task.done ? task.goal : 0
    return <button type="button" className={`${popup ? 'ref-task-detail' : 'ref-task-row'} ${task.done ? 'is-done' : ''}`} key={task.label} onClick={() => toggleTask(index)} aria-pressed={task.done}>
      <span className="ref-checkbox">{task.done && <Check size={13}/>}</span>
      <span className="ref-task-copy"><b>{task.label} ({progress}/{task.goal})</b>{popup && <small>{task.done ? 'Completed' : 'In progress'}</small>}</span>
      <strong>🪙 +{task.reward}</strong>
    </button>
  }

  const panelEdit = (widget: 'about' | 'status' | 'achievements') => <button className="ref-edit-button" type="button" aria-label={`Edit ${widget}`} onClick={() => openWidget(widget)}><Edit3 size={15}/></button>
  const popupTitle = dialog?.kind === 'profile' ? 'Choose your profile'
    : dialog?.kind === 'about' ? 'Edit About Me widget'
      : dialog?.kind === 'status' ? 'Edit Status widget'
        : dialog?.kind === 'achievements' ? 'Edit Achievements widget'
          : dialog?.kind === 'tasks' ? 'Daily Tasks'
            : dialog?.kind === 'news' ? 'News & Updates'
              : dialog?.kind === 'games' ? 'Favorite Games'
                : dialog?.kind === 'game' ? `${dialog.game} — Game Preview`
                  : dialog?.kind === 'replace' ? `Replace ${dialog.widget} widget`
                    : dialog?.kind === 'coming' ? (dialog.game ?? 'Coming soon') : ''

  return <div className="profile-page profile-reference">
    <div className="ref-profile-grid">
      <main className="ref-center-column">
        <ProfilePanel title="My Profile" className="ref-overview-panel">
          <div className="ref-overview-body">
            <div className="ref-avatar-column">
              <div className="ref-avatar-frame" style={{ borderColor: selectedFrame.color }}><div className="ref-avatar" style={avatarArtStyle(selectedAvatar)} aria-label={`${selectedAvatar.name} avatar`}>{!selectedAvatar.art && !selectedAvatar.gameId && <span>{selectedAvatar.name.slice(0, 1)}</span>}<i>✦</i><b>♡</b></div></div>
              <button type="button" className="ref-choose-button" onClick={openProfile}>Choose</button>
            </div>
            <div className="ref-account-details">
              <div className="ref-username-row"><strong>{displayName}</strong><button type="button" aria-label="Edit profile" onClick={openProfile}><Edit3 size={17}/></button><span>✦　✧　✦</span></div>
              <p className="ref-tagline">{about}</p>
              <div className="ref-detail-row ref-level-row"><Star size={20} fill="currentColor"/><strong>Level 42</strong><div><span className="ref-xp-track"><i/></span><small>26,480 / 30,000 XP</small></div></div>
              <div className="ref-detail-row"><strong>Balance:</strong><Coins size={19}/><b>12,580</b><button type="button" aria-label="Add coins" onClick={() => setDialog({ kind: 'coming', game: 'Coin Wallet' })}><Plus size={14}/></button></div>
              <div className="ref-detail-row"><strong>Tickets:</strong><span>🎟</span><b>320</b><button type="button" aria-label="Add tickets" onClick={() => setDialog({ kind: 'coming', game: 'Ticket Wallet' })}><Plus size={14}/></button></div>
              <div className="ref-detail-row ref-membership"><strong>Premium:</strong><Crown size={18}/><b>Active (29 days)</b></div>
            </div>
            <div className="ref-premium-card"><h2><Crown size={20} fill="currentColor"/> Premium</h2><ul><li>XP &amp; Coin Boost</li><li>Exclusive Cosmetics</li><li>Special Events</li><li>And More!</li></ul><div className="ref-premium-art">♛ ✦ ♛</div><button type="button" onClick={() => navigate('/premium')}>Manage Subscription <ChevronRight size={14}/></button></div>
          </div>
        </ProfilePanel>

        <div className="ref-info-row">
          <ProfilePanel title="About Me" action={panelEdit('about')} className="ref-about-panel"><p>{about}</p><span className="ref-about-doodle">♡　✦</span></ProfilePanel>
          <ProfilePanel title="Status" action={panelEdit('status')} className="ref-status-panel"><div className="ref-status-pill"><i/>{presence}<ChevronDown size={14}/></div><div className="ref-status-pill"><Gamepad2 size={15}/>{activity}<Heart size={13} fill="currentColor"/></div></ProfilePanel>
          <ProfilePanel title={< >Achievements <small>({achievementCount} / 120)</small></>} action={panelEdit('achievements')} className="ref-achievements-panel"><div className="ref-achievement-list">{['🎰','🎲','👑','☘️'].map((item, index) => <span className={`ref-achievement ref-achievement-${index}`} key={item}>{item}</span>)}<button type="button" onClick={() => setDialog({ kind: 'coming', game: 'Achievements' })}>•••</button></div></ProfilePanel>
        </div>

        <ProfilePanel title="Favorite Games" action={<button className="ref-title-link" type="button" onClick={() => setDialog({ kind: 'games' })}>View All Games&nbsp; ▸</button>} className="ref-favorites-panel">
          <div className="ref-game-list">{gameChoices.map(game => <button type="button" className="ref-game-card" key={game.id} onClick={() => openGame(game.label)}><b>{game.label}</b></button>)}<button type="button" className="ref-add-game" onClick={() => setDialog({ kind: 'games' })}><Plus size={22}/><b>Add Game</b></button></div>
        </ProfilePanel>

        <button type="button" className={`ref-event-carousel ref-event-${decor}`} onClick={() => setDecor((value) => (value + 1) % 3)} aria-label="Switch event banner gradient" />
      </main>

      <aside className="ref-side-column">
        <ProfilePanel title="Daily Login" className="ref-daily-login-panel"><div className="ref-login-days">{loginDays.map((claimed, index) => <button type="button" key={index} className={`ref-login-day ${claimed ? 'claimed' : ''} ${index === 6 ? 'last' : ''}`} aria-pressed={claimed} onClick={() => setLoginDays(days => days.map((value, i) => i === index ? !value : value))}><span>{claimed ? <Check size={18}/> : <Gift size={18}/>}</span><small>Day {index + 1}</small></button>)}</div></ProfilePanel>
        <ProfilePanel title="Daily Tasks" action={<button className="ref-title-link" type="button" onClick={() => setDialog({ kind: 'tasks' })}>View All&nbsp; ▸</button>} className="ref-daily-tasks-panel"><div className="ref-task-list">{tasks.slice(0, 3).map((task, index) => renderTask(task, index))}</div></ProfilePanel>
        <button type="button" className="ref-promo-banner ref-slot-banner" onClick={() => navigate('/games/slots')} aria-label="Open Slots" />
        <button type="button" className="ref-promo-banner ref-winter-banner" onClick={() => navigate('/events')} aria-label="Open Events" />
        <ProfilePanel title="News & Updates" action={<button className="ref-title-link" type="button" onClick={() => setDialog({ kind: 'news' })}>View All&nbsp; ▸</button>} className="ref-news-panel"><div className="ref-news-list">{newsItems.slice(0, 3).map(item => <div className="ref-news-row" key={item.title}><span>{item.icon}</span><b>{item.title}</b><time>{item.date}</time></div>)}</div></ProfilePanel>
      </aside>
    </div>

    {dialog && <DialogWindow title={popupTitle} close={() => setDialog(null)}>
      {dialog.kind === 'profile' && <div className="ref-profile-editor">
        <div className="ref-editor-preview"><span className="ref-editor-avatar-art" style={{ ...avatarArtStyle(selectedAvatar), borderColor: selectedFrame.color }}>{!selectedAvatar.art && !selectedAvatar.gameId && selectedAvatar.mark}</span><div><b>{selectedAvatar.name}</b><small>Selected avatar is used on your profile and in games.</small></div></div>
        <label className="ref-popup-label" htmlFor="profile-name">Display name</label><div className="ref-name-edit"><input id="profile-name" value={nameDraft} maxLength={20} onChange={event => setNameDraft(event.target.value)}/><button type="button" className="ref-popup-secondary" onClick={() => setDisplayName(nameDraft.trim() || displayName)}>Change name</button></div>
        <div className="ref-editor-tabs" role="tablist" aria-label="Profile cosmetics"><button type="button" role="tab" aria-selected={editorTab === 'avatar'} className={editorTab === 'avatar' ? 'selected' : ''} onClick={() => setEditorTab('avatar')}>Avatar</button><button type="button" role="tab" aria-selected={editorTab === 'frame'} className={editorTab === 'frame' ? 'selected' : ''} onClick={() => setEditorTab('frame')}>Frame</button></div>
        {editorTab === 'avatar' ? <><h3>Your avatars</h3><div className="ref-owned-grid">{ownedAvatars.map(item => <button type="button" role="tab" aria-selected={selectedAvatar.id === item.id} className={selectedAvatar.id === item.id ? 'selected' : ''} key={item.id} onClick={() => selectCosmetic('avatar', item.id)}><span className="ref-owned-art" style={avatarArtStyle(item)}>{!item.art && !item.gameId && item.mark}</span><b>{item.name}</b></button>)}</div><p className="ref-popup-hint">Only owned avatars appear here. Buy more in the Shop.</p></> : <><h3>Your frames</h3><div className="ref-owned-grid ref-owned-frame-grid">{ownedFrames.map(item => <button type="button" role="tab" aria-selected={selectedFrame.id === item.id} className={selectedFrame.id === item.id ? 'selected' : ''} key={item.id} onClick={() => selectCosmetic('frame', item.id)}><span className="ref-owned-frame-art" style={{ borderColor: item.color, color: item.color }}>{item.mark}</span><b>{item.name}</b></button>)}</div><p className="ref-popup-hint">Only owned frames appear here. Buy more in the Shop.</p></>}
      </div>}
      {dialog.kind === 'about' && <div><label className="ref-popup-label" htmlFor="about-text">Description</label><textarea id="about-text" value={aboutDraft} maxLength={120} onChange={event => setAboutDraft(event.target.value)}/><div className="ref-popup-actions"><button type="button" className="ref-popup-primary" onClick={() => { setAbout(aboutDraft.trim()); setDialog(null) }}>Save changes</button><button type="button" className="ref-popup-secondary" onClick={() => setDialog({ kind: 'replace', widget: 'About Me' })}>Replace this widget</button></div></div>}
      {dialog.kind === 'status' && <div><label className="ref-popup-label" htmlFor="presence">Presence</label><select id="presence" value={presenceDraft} onChange={event => setPresenceDraft(event.target.value)}><option>Online</option><option>Away</option><option>Do not disturb</option></select><label className="ref-popup-label" htmlFor="activity">Current activity</label><select id="activity" value={activityDraft} onChange={event => setActivityDraft(event.target.value)}><option>Playing Slots</option><option>In the Casino</option><option>Taking a break</option></select><div className="ref-popup-actions"><button type="button" className="ref-popup-primary" onClick={() => { setPresence(presenceDraft); setActivity(activityDraft); setDialog(null) }}>Save changes</button><button type="button" className="ref-popup-secondary" onClick={() => setDialog({ kind: 'replace', widget: 'Status' })}>Replace this widget</button></div></div>}
      {dialog.kind === 'achievements' && <div><label className="ref-popup-label" htmlFor="achievement-count">Achievements completed</label><input id="achievement-count" type="number" min="0" max="120" value={achievementDraft} onChange={event => setAchievementDraft(event.target.value)}/><p className="ref-popup-hint">Preview count only; progress resets when you reload.</p><div className="ref-popup-actions"><button type="button" className="ref-popup-primary" onClick={() => { setAchievementCount(Math.max(0, Math.min(120, Number(achievementDraft) || 0))); setDialog(null) }}>Save changes</button><button type="button" className="ref-popup-secondary" onClick={() => setDialog({ kind: 'replace', widget: 'Achievements' })}>Replace this widget</button></div></div>}
      {dialog.kind === 'replace' && <div className="ref-coming-soon"><Sparkles size={30}/><strong>Coming soon</strong><small>More widgets will be available here.</small></div>}
      {dialog.kind === 'tasks' && <div><p className="ref-popup-intro">Complete a task to mark it done. Progress resets when you reload.</p><div className="ref-popup-task-list">{tasks.map((task, index) => renderTask(task, index, true))}</div></div>}
      {dialog.kind === 'news' && <div><p className="ref-popup-intro">Latest notes from the Caze.exe community.</p><div className="ref-popup-news-list">{newsItems.map(item => <article key={item.title}><span>{item.icon}</span><b>{item.title}</b><small>Community update</small><time>{item.date}</time></article>)}</div></div>}
      {dialog.kind === 'games' && <div><p className="ref-popup-intro">Choose a game to open its local preview.</p><div className="ref-popup-game-list">{gameChoices.map(game => <button type="button" key={game.id} onClick={() => openGame(game.label)}><span>{game.icon}</span><b>{game.label}</b><ChevronRight size={15}/></button>)}</div></div>}
      {dialog.kind === 'game' && <div className="ref-game-preview"><div className="ref-editor-preview"><span className="ref-editor-avatar-art" style={{ ...avatarArtStyle(selectedAvatar), borderColor: selectedFrame.color }}>{!selectedAvatar.art && !selectedAvatar.gameId && selectedAvatar.mark}</span><div><b>{displayName}</b><small>{selectedAvatar.name} · Player avatar</small></div></div><div className="ref-game-placeholder"><Gamepad2 size={34}/><h2>{dialog.game}</h2><p>Temporary local game page</p><button type="button" className="ref-popup-primary" onClick={() => setDialog({ kind: 'coming', game: `${dialog.game} Room` })}>Open game room</button></div></div>}
      {dialog.kind === 'coming' && <div className="ref-coming-soon"><Sparkles size={30}/><strong>Coming soon</strong><small>{dialog.game} is a preview-only control.</small></div>}
    </DialogWindow>}
  </div>
}
