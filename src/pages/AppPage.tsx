import { useLocation } from 'react-router-dom'
import CasinoLobby from './CasinoLobby'
import GameExperience from './GameExperience'
import { PortalPages, RoomLobby } from './PortalPages'

export function AppPage() {
  const path = useLocation().pathname
  if (path === '/casino') return <CasinoLobby/>
  if (path.startsWith('/games/')) return <GameExperience/>
  if (path.startsWith('/rooms/')) return <RoomLobby/>
  return <PortalPages/>
}
