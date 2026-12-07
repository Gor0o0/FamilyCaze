import { Link } from 'react-router-dom'

export function RoomNav({game,role}: {game:string;role:string}) {
  return <nav className="spect-nav spect-room-nav" aria-label="Навигация по комнате">
    <Link className="spect-secondary" to="/rooms">‹ Game Rooms</Link>
    <div className="spect-room-context"><span>{game}</span><b>{role}</b></div>
  </nav>
}
