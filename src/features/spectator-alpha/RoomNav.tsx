import { ChevronLeft, Gamepad2, Spade } from 'lucide-react'
import { Link } from 'react-router-dom'
import { RoomSessionKey } from '../session-alpha/DemoSessions'
import './room-navigation.css'

export function RoomNav({game,role,rule}: {game:string;role:string;rule?:{short:string;limitLabel:string}}) {
  const Mark = game==='Poker' ? Spade : Gamepad2
  return <nav className="spect-room-nav room-console" aria-label="Навигация по комнате">
    <Link className="room-console-back" to="/rooms"><ChevronLeft size={16} aria-hidden="true"/><span>Game Rooms</span></Link>
    <div className="room-console-mode">
      <Mark size={13} aria-hidden="true"/>
      <b title={rule ? `${game} · ${rule.short}` : game}>{rule?.short ?? game}</b>
      <small>{rule?.limitLabel ?? role}</small>
    </div>
    <div className="room-console-end"><RoomSessionKey labelled/></div>
  </nav>
}
