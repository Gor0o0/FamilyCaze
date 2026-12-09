import { useDevicePreferences } from '../features/settings/DevicePreferences'
import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { ChevronDown, Gem, Mail, Menu, Minus, Monitor, Plus, Square, Star, X } from 'lucide-react'
import { SessionTaskbar } from '../features/session-alpha/DemoSessions'
import {useNetworkRooms} from '../features/network-rooms/client'
import { InviteNotifications } from '../features/spectator-alpha/RoomInvites'
import { navItems } from '../data'
import {useWallet} from '../features/shop/Wallet'
import {formatCoins} from '../features/shop/catalog'
import './DesktopReference.css'
import './DesktopReferencePages.css'
import './DesktopReferenceLayout.css'
import './DesktopReferenceArt.css'
import './DesktopResponsive.css'
import './DesktopViewport.css'
import './DesktopCollectionPages.css'
import './DesktopProgressPages.css'

const titles: Record<string, string> = {
  '/rooms/practice': 'Local Practice',
  '/profile': 'Your Lucky Place on the Internet!', '/casino': 'Casino Lobby', '/rooms': 'Game Rooms', '/friends': 'Friends',
  '/mailbox': 'Mailbox', '/inventory': 'Inventory', '/shop': 'Shop', '/premium': 'Premium',
  '/battle-pass': 'Battle Pass', '/events': 'Events', '/tasks': 'Daily Rewards & Tasks',
  '/leaderboard': 'Leaderboard', '/achievements': 'Achievements', '/settings': 'Settings',
}

const headerCopy: Record<string, string> = {
  '/casino': 'Choose a game and try your luck! ♡',
  '/rooms': 'Find a room and play together! ♡',
  '/friends': 'Play together, share rewards and keep in touch! ♡',
  '/mailbox': 'Messages, rewards and important notices! ♡',
  '/inventory': 'Your items, cosmetics and rewards — all in one place! ♡',
  '/shop': 'Try on avatar frames and profile banners. ♡',
  '/premium': 'More rewards, exclusive content and special perks! ♡',
  '/battle-pass': 'Complete tasks, level up and claim rewards! ♡',
  '/events': 'Limited-time events, unique rewards and special games! ♡',
  '/tasks': 'Log in, complete tasks and get more rewards! ♡',
  '/leaderboard': 'Compete, climb the ranks and prove your luck! ♡',
  '/achievements': 'Complete challenges, collect unique badges and earn rewards! ♡',
  '/settings': 'Adjust Caze.exe to your own style and play comfortably! ♡',
}
const navigationArt: Record<string, string> = {
  '/profile': 'home', '/casino': 'casino', '/rooms': 'gamepad-rooms',
  '/friends': 'friends', '/mailbox': 'mailbox', '/inventory': 'inventory',
  '/shop': 'shop', '/premium': 'premium', '/battle-pass': 'battle-pass',
  '/events': 'events', '/tasks': 'tasks', '/leaderboard': 'leaderboard',
  '/achievements': 'achievements', '/settings': 'settings',
}
const accountPaths = new Set(['/settings', '/achievements', '/premium'])
const mainNavGroups = [
  { id: 'play', title: 'Play', paths: ['/casino', '/rooms'] },
  { id: 'my-caze', title: 'My Caze', paths: ['/profile', '/inventory', '/shop', '/battle-pass', '/tasks'] },
  { id: 'community', title: 'Community', paths: ['/friends', '/mailbox', '/events', '/leaderboard'] },
].map(({ paths, ...group }) => ({
  ...group,
  items: paths.flatMap(path => navItems.filter(item => item.path === path)),
}))
const accountNavItems = navItems.filter(item => accountPaths.has(item.path))

function NavigationIcon({ path, icon: Icon }: { path: string; icon: (typeof navItems)[number]['icon'] }) {
  const art = navigationArt[path]
  return art ? <img alt="" src={`/assets/${art}-icon${path === '/rooms' ? '' : '-300'}.png`}/> : <Icon size={24} strokeWidth={2.2}/>
}

function WindowControls() {
  return <div className="desktop-window-controls" aria-hidden="true"><span><Minus size={13}/></span><span><Square size={12}/></span><span className="close"><X size={14}/></span></div>
}

export function WindowPanel({ title, children, className = '', action }: { title: string; children: React.ReactNode; className?: string; action?: React.ReactNode }) {
  return <section className={`desktop-panel ${className}`}><header className="desktop-panel-title"><span><Star size={16} fill="currentColor"/>{title}</span><div className="desktop-panel-actions">{action}<WindowControls/></div></header>{children}</section>
}

export default function Shell() {
  const {directory,error}=useNetworkRooms()
  const {wallet}=useWallet()
  const { settings } = useDevicePreferences()
  const location = useLocation()
  const [openDisclosure, setOpenDisclosure] = useState<{ kind: 'navigation' | 'account' | 'notifications'; key: string } | null>(null)
  const active = openDisclosure?.key === location.key ? openDisclosure.kind : null
  const navigationOpen = active === 'navigation'
  const accountOpen = active === 'account'
  const navigationToggle = useRef<HTMLButtonElement>(null)
  const accountToggle = useRef<HTMLButtonElement>(null)
  const notificationsToggle = useRef<HTMLButtonElement>(null)
  const notifications = useRef<HTMLDivElement>(null)
  const sidebar = useRef<HTMLElement>(null)
  const account = useRef<HTMLDivElement>(null)
  const main = useRef<HTMLElement>(null)
  const title = titles[location.pathname] ?? (location.pathname.startsWith('/games/') ? location.pathname.split('/').pop()?.replaceAll('-', ' ') ?? 'Game' : 'Game Room')

  useEffect(() => {
    if (!active) return
    const disclosure = active === 'navigation' ? sidebar : active === 'notifications' ? notifications : account
    const trigger = active === 'navigation' ? navigationToggle : active === 'notifications' ? notificationsToggle : accountToggle
    function onOutside(event: Event) {
      if (event.target instanceof Node && !disclosure.current?.contains(event.target)) setOpenDisclosure(null)
    }
    function onEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      event.preventDefault()
      setOpenDisclosure(null)
      trigger.current?.focus()
    }
    document.addEventListener('pointerdown', onOutside)
    document.addEventListener('focusin', onOutside)
    document.addEventListener('keydown', onEscape)
    return () => {
      document.removeEventListener('pointerdown', onOutside)
      document.removeEventListener('focusin', onOutside)
      document.removeEventListener('keydown', onEscape)
    }
  }, [active])

  function toggle(kind: 'navigation' | 'account' | 'notifications') {
    setOpenDisclosure(active === kind ? null : { kind, key: location.key })
  }

  function followLink(event: React.MouseEvent<HTMLAnchorElement>) {
    if (!active || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    setOpenDisclosure(null)
    requestAnimationFrame(() => main.current?.focus())
  }

  return <div className="desktop-shell" data-header-art={settings.headerArt ? 'on' : 'off'} data-interface-motion={settings.motion}>
    <a className="skip-content" href="#main-content">Skip to content</a>
    <div className="desktop-chrome"><span><Star size={15} fill="currentColor"/> Caze.exe&nbsp; v0.9.2&nbsp; —&nbsp; {title}</span><WindowControls/></div>
    <header className="masthead">
      <div className="masthead-city-placeholder" aria-hidden="true"/>
      <div className="masthead-brand art-placeholder" role="img" aria-label="Caze.exe"/>
      <div className="masthead-mascot art-placeholder" aria-hidden="true"/>
      <div className="masthead-callout"><strong>{location.pathname === '/profile' ? 'Welcome back to Caze.exe! ♡' : location.pathname === '/tasks' ? 'Daily Rewards' : title}</strong><span>{headerCopy[location.pathname]}</span></div>
      <div className="header-right">
        <NavLink to="/shop" className="currency-chip" aria-label="Game coins · Open shop" title="Game coins · Open shop" onClick={followLink}><span className="coin-icon" aria-hidden="true">C</span><b>{wallet?formatCoins(wallet.coins):'—'}</b></NavLink>
        <button className="gem-chip"><Gem size={17} fill="currentColor"/><b>320</b><Plus size={14}/></button>
        <NavLink className="header-icon" to="/mailbox" aria-label="Mailbox"><Mail/><i>3</i></NavLink>
        <InviteNotifications open={active==='notifications'} toggle={()=>toggle('notifications')} container={notifications} trigger={notificationsToggle} followLink={followLink}/>
        <div className="account-disclosure" ref={account}>
          <button ref={accountToggle} type="button" className="account-button" aria-label="Account menu" aria-expanded={accountOpen} aria-controls="account-navigation" onClick={() => toggle('account')}><span>{directory?.account?.[0]?.toUpperCase()??'G'}</span><ChevronDown size={15}/></button>
          <nav className="account-links" id="account-navigation" aria-label="Account navigation" hidden={!accountOpen}>
            {directory?.account&&<a href="/account" className="nav-link" onClick={followLink}><Star size={20}/><span>Account · {directory.account}</span></a>}
            {accountNavItems.map(({label,path,icon}) => <NavLink key={path} to={path} className="nav-link" onClick={followLink}><NavigationIcon path={path} icon={icon}/><span>{label}</span></NavLink>)}
          </nav>
        </div>
      </div>
    </header>
    <div className="shell-body">
      <aside className="sidebar" ref={sidebar}>
        <button ref={navigationToggle} type="button" className="navigation-toggle" aria-expanded={navigationOpen} aria-controls="main-navigation" onClick={() => toggle('navigation')}><Menu size={20}/> Navigation <ChevronDown size={16}/></button>
        <div className="sidebar-heading"><span>Navigation</span><span className="checker">▥</span></div>
        <nav id="main-navigation" aria-label="Main navigation" data-expanded={navigationOpen}>
          {mainNavGroups.map(({id,title,items}) => <section key={id} className="nav-group" aria-labelledby={'nav-group-' + id}>
            <h2 className="nav-group-heading" id={'nav-group-' + id}>{title}</h2>
            <ul>{items.map(({label,path,icon,badge}) => <li key={path}>
              <NavLink to={path} className="nav-link" onClick={followLink}><NavigationIcon path={path} icon={icon}/><span>{label}</span>{badge && <b className="nav-badge">{badge}</b>}</NavLink>
            </li>)}</ul>
          </section>)}
        </nav>
      </aside>
      <main id="main-content" ref={main} tabIndex={-1} className="main-content"><Outlet/></main>
    </div>
    <SessionTaskbar fallback={<footer className="statusbar"><div className="online-status"><i/> Game Rooms · {directory?.rooms.length??'…'} <span className="signal">▥</span></div><div className="breadcrumbs">Caze.exe <b>›</b> Game <b>›</b> Casino <b>›</b> <strong>{title}</strong></div><div className="server-status"><Monitor size={14}/><i/> {error?'Server unavailable':directory?'Room server connected':'Connecting…'}</div></footer>}/>
  </div>
}
