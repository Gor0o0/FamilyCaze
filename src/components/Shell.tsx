import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { Bell, ChevronDown, CircleHelp, Crown, Gem, Mail, Minus, Monitor, Plus, Sparkles, X } from 'lucide-react'
import { navItems } from '../data'

const titles: Record<string, string> = {
  '/profile': 'Profile.exe', '/casino': 'Casino Lobby', '/rooms': 'Game Rooms', '/friends': 'Friends',
  '/mailbox': 'Mailbox', '/inventory': 'Inventory', '/shop': 'Shop', '/premium': 'Premium',
  '/battle-pass': 'Battle Pass', '/events': 'Events Hub', '/tasks': 'Daily Tasks',
  '/leaderboard': 'Leaderboard', '/achievements': 'Achievements', '/settings': 'Settings',
}

function WindowControls() {
  return <div className="window-controls" aria-hidden="true"><button><Minus size={12}/></button><button><span>□</span></button><button className="close"><X size={13}/></button></div>
}

export function WindowPanel({ title, children, className = '', action }: { title: string; children: React.ReactNode; className?: string; action?: React.ReactNode }) {
  return <section className={`window ${className}`}><div className="window-title"><span><Sparkles size={14} fill="currentColor"/>{title}</span><div className="window-title-right">{action}<WindowControls/></div></div>{children}</section>
}

export default function Shell() {
  const location = useLocation()
  const title = titles[location.pathname] ?? 'Caze.exe'
  return <div className="desktop-shell">
    <header className="topbar">
      <div className="brand-lockup"><img src="/assets/caze-logo.png" alt="Caze.exe"/><div className="brand-copy"><strong>Caze.exe</strong><span>Your Lucky Place on the Internet!</span></div></div>
      <img className="header-mascot" src="/assets/mascot-cat.png" alt="Caze.exe lucky cat mascot"/>
      <div className="page-heading"><strong>{location.pathname === '/profile' ? 'Welcome back to' : title}</strong><span>{location.pathname === '/profile' ? 'Caze.exe! ♥' : '♥ Your Lucky Place on the Internet! ♥'}</span></div>
      <div className="header-right">
        <button className="currency-chip"><span className="coin-icon">C</span><b>12,580</b><Plus size={15}/></button>
        {location.pathname === '/casino' && <button className="gem-chip"><Gem size={16} fill="currentColor"/><b>320</b><Plus size={14}/></button>}
        <button className="xp-chip"><span>✦</span><b>Level 42</b></button>
        <NavLink className="header-icon" to="/mailbox" aria-label="Mailbox"><Mail/><i>3</i></NavLink>
        <button className="header-icon" aria-label="Notifications"><Bell/></button>
        <button className="account-button"><span className="tiny-avatar">G</span><ChevronDown size={15}/></button>
      </div>
    </header>
    <div className="shell-body">
      <aside className="sidebar">
        <div className="sidebar-heading"><span>Navigation</span><span className="checker">▥</span></div>
        <nav>{navItems.map(({label,path,badge})=><NavLink key={path} to={path} className={({isActive})=>`nav-link ${isActive?'active':''}`}><span className={`nav-pixel-icon nav-icon-${path.slice(1).replaceAll('/','-')}`} aria-hidden="true"/><span>{label}</span>{badge&&<b className="nav-badge">{badge}</b>}</NavLink>)}</nav>
        <NavLink to="/premium" className="premium-promo"><Crown size={29} fill="currentColor"/><strong>Get Premium!</strong><span>Exclusive perks <b>›</b></span><Sparkles className="promo-sparkle" size={17}/></NavLink>
        <div className="sidebar-foot"><CircleHelp size={14}/> Help center <span>v0.9.2</span></div>
      </aside>
      <main className="main-content"><Outlet/></main>
    </div>
    <footer className="statusbar"><div className="online-status"><i/> Online: 12,847 <span className="signal">▥</span></div><div className="breadcrumbs">Caze.exe <b>›</b> Game <b>›</b> Casino <b>›</b> <strong>{title.replace('.exe','')}</strong></div><div className="server-status"><Monitor size={14}/><i/> Server: Online</div></footer>
  </div>
}
