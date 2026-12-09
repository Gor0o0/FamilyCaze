import {type MouseEvent,type RefObject} from 'react'
import {Link} from 'react-router-dom'
import {Bell,ChevronRight,Mail} from 'lucide-react'
import {useNetworkRooms} from '../network-rooms/client'

export function InviteNotifications({open,toggle,container,trigger,followLink}: {
  open:boolean
  toggle:()=>void
  container:RefObject<HTMLDivElement|null>
  trigger:RefObject<HTMLButtonElement|null>
  followLink:(event:MouseEvent<HTMLAnchorElement>)=>void
}) {
  const {directory}=useNetworkRooms()
  const archive=directory?.invites??[]
  const pending=archive.length
  return <div className="invite-notification-disclosure" ref={container}>
    <button ref={trigger} type="button" className="header-icon invite-notification-toggle" aria-label="Notifications"
      aria-description={pending ? `${pending} pending ${pending===1 ? 'invitation' : 'invitations'}` : undefined}
      aria-expanded={open} aria-controls="invite-notification-messages" onClick={toggle}>
      <Bell/>{pending>0 && <i aria-hidden="true">{pending}</i>}
    </button>
    <section className="invite-notification-menu" id="invite-notification-messages" aria-label="Notification messages" hidden={!open}>
      <div className="invite-toast-heading"><span><Bell size={14}/> Notifications</span></div>
      <div className="invite-notification-list">
        {archive.length===0 ? <p>No invitation messages yet.</p> : archive.map(invite=>
          <Link className="invite-notification-message" to={'/rooms/invite/'+invite.id} key={invite.id} onClick={followLink}>
            <Mail size={17}/><span><b>{invite.name}</b><small>Invitation link</small></span><ChevronRight size={14}/>
          </Link>
        )}
      </div>
      <Link to="/rooms?tab=invites" className="invite-notification-more" onClick={followLink}>All invitations <ChevronRight size={13}/></Link>
    </section>
  </div>
}
