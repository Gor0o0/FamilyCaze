import { ChevronRight, Clock3, Crown, Eye, Gamepad2 } from 'lucide-react'
import { useRoomHistory } from './RoomHistory'
import { isWatchRoom, useRoomEntry } from './SpectatorAlpha'

const formatter = new Intl.DateTimeFormat(undefined,{hour:'2-digit',minute:'2-digit'})
export function RoomHistoryList({filter,search}: {filter:string;search:string}) {
  const {entries} = useRoomHistory()
  const watchRooms = useRoomEntry()
  const list = entries.filter(entry=>(filter==='All games' || filter===entry.game) &&
    `${entry.name} ${entry.game}`.toLowerCase().includes(search.trim().toLowerCase()))
  if (!list.length) return <p className="collection-empty" role="status">{entries.length ? 'No matching rooms in your history.' : 'Rooms you join or host will appear here.'}</p>
  return list.map(entry=>{
    const owned = entry.role==='Host'
    const poker = owned && watchRooms.pokerRooms.find(room=>entry.key===`host:poker:${room.instance}`)
    const hosted = owned && watchRooms.hosted.find(room=>entry.key===`host:${room.instance}`)
    const canResume = owned && (poker || hosted)
    const access = owned ? null : watchRooms.entry(entry.id)
    const closed = owned ? !canResume : access?.status==='Ended'
    function open() {
      if (poker) watchRooms.resumePoker(poker.instance)
      else if (hosted) watchRooms.resumeHost(hosted)
      else if (!owned && !closed && isWatchRoom(entry.id)) watchRooms.enter(entry.id)
    }
    const Role = entry.role==='Host' ? Crown : entry.role==='Spectator' ? Eye : Gamepad2
    const roomArt = entry.id === 'wheel-of-fortune' ? 'wheel' : entry.game.toLowerCase()
    return <article className="room-list-row" key={entry.key}>
      <div className="room-game-art invite-guest-art"><img alt="" src={'/assets/desktop-art/'+roomArt+'.jpg'}/></div>
      <div><b>{entry.name}</b><small>{entry.game}</small></div>
      <span className="room-history-time"><Clock3 size={14}/><time dateTime={new Date(entry.visitedAt).toISOString()}>{formatter.format(entry.visitedAt)}</time></span>
      <span className="room-public-pill"><Role size={12}/>{entry.role}</span>
      <span className="invite-row-spacer" aria-hidden="true"/>
      <div className="room-entry-action"><button type="button" className="action-button gold"
        aria-description={!closed && access?.action==='Watch' ? 'Enter as a spectator.' : undefined}
        disabled={closed} onClick={open}>{closed ? 'Closed' : 'Open'} <ChevronRight size={15}/></button></div>
    </article>
  })
}
