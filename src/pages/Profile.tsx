import { useState } from 'react'
import { ArrowUpRight, Check, ChevronDown, ChevronLeft, ChevronRight, Coins, Crown, Edit3, Gamepad2, Heart, Image, Mail, Music2, Moon, Plus, Smile, Sparkles, Star, WandSparkles } from 'lucide-react'
import { achievements, favoriteGames, profileStats } from '../data'
import { WindowPanel } from '../components/Shell'
import { ProgressBar } from '../components/ui'

function ProfileOverview() {
  return <WindowPanel title="My Profile" className="overview-window">
    <div className="overview-body">
      <div className="avatar-column"><div className="profile-avatar"><div className="avatar-halo">✦</div><div className="avatar-person">🦊</div><span className="avatar-heart"><Heart fill="currentColor" size={19}/></span><span className="avatar-crown">♛</span></div><button className="soft-button"><Image size={15}/> Change Avatar <Edit3 size={13}/></button></div>
      <div className="identity-column"><div className="username-row"><h1>OGoroSercap0</h1><button className="edit-icon" aria-label="Edit name"><Edit3 size={17}/></button><Sparkles className="identity-sparkle" size={17}/></div>
        <p className="tagline">Just a regular player trying to get lucky. <Heart size={13}/></p>
        <div className="level-line"><Star size={21} fill="currentColor"/><b>Level 42</b><div className="xp-wrap"><ProgressBar value={26480} max={30000} label="Account experience" className="xp-track"/><small>26,480 / 30,000 XP</small></div></div>
        <div className="balance-line"><span>Balance:</span><Coins className="coin-svg" size={21} fill="currentColor"/><b>12,580</b><button className="add-button" aria-label="Add coins"><Plus size={15}/></button></div>
        <div className="membership-line"><span>Membership:</span><span className="member-pill"><Crown size={18} fill="currentColor"/> Premium <b>(29 days)</b><ChevronRight size={15}/></span></div>
        <div className="mock-caption">Demo profile data</div>
      </div>
      <div className="status-card"><div className="mini-title">Status <span>•••</span></div><button className="status-select"><i/> Online <ChevronDown size={16}/></button><button className="status-message"><Gamepad2 size={16}/> Playing Slots <Heart size={12} fill="currentColor"/><ChevronDown size={15}/></button><div className="quick-statuses">{[Gamepad2,Music2,Smile,Moon,WandSparkles,Heart].map((Icon,i)=><button key={i} title="Set status"><Icon size={16}/></button>)}</div><button className="custom-status">“Spin, win, repeat!” <Edit3 size={13}/></button></div>
    </div>
  </WindowPanel>
}

function ProfileDecor() {
  const [theme, setTheme] = useState(0)
  const themes = ['Midnight City', 'Cherry Arcade', 'Lucky Garden']
  return <WindowPanel title="Profile Decor" className="decor-window"><div className={`decor-preview decor-${theme}`}><div className="curtain">✦　☾　✦</div><div className="city-silhouette"><i/><i/><i/><i/><i/></div><span className="decor-star star-one">✦</span><span className="decor-star star-two">✧</span></div><div className="decor-controls"><button onClick={()=>setTheme((theme+2)%3)} aria-label="Previous theme"><ChevronLeft/></button><span>{themes[theme]}</span><button onClick={()=>setTheme((theme+1)%3)} aria-label="Next theme"><ChevronRight/></button></div><button className="soft-button edit-theme"><WandSparkles size={16}/> Edit Profile Theme</button></WindowPanel>
}

function Statistics() {
  return <WindowPanel title="Statistics" className="stats-window"><div className="stats-list">{profileStats.map(({label,value,icon:Icon})=><div className="stat-row" key={label}><Icon size={17}/><span>{label}</span><b>{value}</b></div>)}</div><div className="mock-caption">Illustrative stats</div></WindowPanel>
}

function Achievements() {
  return <WindowPanel title="Achievements" className="achievements-window" action={<button className="text-action">68 / 120 &nbsp; View all <ArrowUpRight size={13}/></button>}><div className="achievement-list">{achievements.map(item=><div className={`achievement-tile ${item.color}`} key={item.label} title={item.label}><span>{item.icon}</span><Check size={11}/></div>)}</div></WindowPanel>
}

function Collections() {
  const collections = [{icon:'🧑🏻‍🎤',label:'Avatars',amount:'24 / 86'},{icon:'🖼️',label:'Frames',amount:'18 / 64'},{icon:'🎭',label:'Banners',amount:'9 / 52'},{icon:'🐱',label:'Decor',amount:'37 / 101'}]
  return <WindowPanel title="Collections" className="collections-window" action={<button className="text-action">View <ArrowUpRight size={13}/></button>}><div className="collection-list">{collections.map(item=><div key={item.label}><span>{item.icon}</span><b>{item.label}</b><small>{item.amount}</small></div>)}</div></WindowPanel>
}

function Favorites() {
  return <WindowPanel title="Favorite Games" className="favorites-window" action={<button className="text-action">Manage <ArrowUpRight size={13}/></button>}><div className="favorite-list">{favoriteGames.map(game=><button className={`game-tile ${game.color}`} key={game.label}><span>{game.icon}</span><b>{game.label}</b></button>)}<button className="game-tile add-game"><Plus size={23}/><b>Add</b></button></div></WindowPanel>
}

function Activity() {
  const rows = [{icon:'🎮',label:'Played Slots',amount:'+2,400',time:'2 min ago',win:true},{icon:'🎲',label:'Played Mines',amount:'−500',time:'9 min ago'},{icon:'🏆',label:'Completed daily task',amount:'+100 XP',time:'15 min ago',win:true},{icon:'🎁',label:'Received a reward',amount:'+1,200',time:'1 h ago',win:true}]
  return <WindowPanel title="Recent Activity" className="activity-window"><div className="activity-list">{rows.map((row,i)=><div className="activity-row" key={i}><span>{row.icon}</span><b>{row.label}</b><strong className={row.win?'win':''}>{row.amount}</strong><small>{row.time}</small></div>)}</div><div className="mock-caption">Recent activity · demo</div></WindowPanel>
}

function DailyLogin() {
  return <WindowPanel title="Daily Login" className="daily-login-window"><div className="login-days">{['✓','🎁','🎁','🎁','🎁','🎁','🎁'].map((gift,i)=><div className={i===0?'claimed':''} key={i}><span>{gift}</span><small>Day {i+1}</small></div>)}</div></WindowPanel>
}

function DailyTasks() {
  return <WindowPanel title="Daily Tasks" className="daily-tasks-window" action={<a className="text-action" href="/tasks">View all ›</a>}><div className="daily-task-list">{[['Play any game (0/1)','+100'],['Win 3 rounds (0/3)','+250'],['Spin the Daily Wheel (0/1)','+50']].map(([task,reward])=><div key={task}><span className="task-check"/><b>{task}</b><strong>🪙 {reward}</strong></div>)}</div></WindowPanel>
}

function NewsPanel() {
  return <WindowPanel title="News & Updates" className="news-window" action={<a className="text-action" href="/events">View all ›</a>}><div className="news-items"><div><span>❄️</span><b>Winter Event is now live!</b><small>Today</small></div><div><span>🎁</span><b>New avatar frames in the Shop</b><small>Yesterday</small></div><div><span>🎮</span><b>Mahjong Solitaire added</b><small>Nov 25</small></div></div></WindowPanel>
}

function SeasonBanner() {
  return <div className="season-banner"><div className="banner-cat">🐱</div><div><small>SEASON 03 · CASINO NIGHTS</small><strong>LUCK LOOKS GOOD ON YOU</strong><span>Collect your next lucky moment</span></div><button>Explore event <ChevronRight size={16}/></button><div className="banner-orbit">✦　♛　✧</div></div>
}

export default function Profile() {
  return <div className="profile-page"><div className="profile-grid">
    <div className="main-column"><ProfileOverview/><div className="middle-grid"><Statistics/><div className="middle-stack"><Achievements/><Favorites/></div></div><SeasonBanner/></div>
    <div className="side-column"><DailyLogin/><DailyTasks/><div className="profile-promo"><span className="sprite-art sprite-slot"/><div><small>LUCKY MOMENT</small><b>Try your luck in Slots!</b></div></div><div className="profile-promo winter"><span className="sprite-art sprite-rocket"/><div><small>SEASONAL EVENT</small><b>Winter Event · Now Live!</b></div></div><NewsPanel/><ProfileDecor/><Collections/><Activity/><button className="message-card"><Mail size={16}/><span><b>Mailbox</b><small>3 unread messages</small></span><span className="mail-unread">3</span></button></div>
  </div><div className="profile-note"><Sparkles size={13}/> Profile preview · all balances and statistics shown are demo values.</div></div>
}
