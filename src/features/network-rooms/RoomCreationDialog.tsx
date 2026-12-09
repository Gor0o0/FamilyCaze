import {useEffect,useRef,type FormEvent,type ReactNode} from 'react'
import {createPortal} from 'react-dom'
import {Gamepad2,Plus,X} from 'lucide-react'
import {gameLabels,type Game} from './games'
import '../spectator-alpha/poker-room-settings.css'
import './room-creation-dialog.css'

export function RoomCreationDialog({game,busy,disabled,children,onClose,onSubmit}:{
  game:Game;busy:boolean;disabled:boolean;children:ReactNode;onClose:()=>void;onSubmit:(event:FormEvent<HTMLFormElement>)=>void
}){
  const dialog=useRef<HTMLDialogElement>(null)
  const outside=useRef(false)
  useEffect(()=>{
    const node=dialog.current
    if(!node)return
    const previouslyFocused=document.activeElement instanceof HTMLElement ? document.activeElement : null
    if(!node.open)node.showModal()
    return ()=>{
      if(node.open)node.close()
      if(previouslyFocused && previouslyFocused!==document.body && previouslyFocused.isConnected)previouslyFocused.focus({preventScroll:true})
    }
  },[])
  return createPortal(<dialog ref={dialog} className="poker-setup-dialog network-room-creation"
    aria-labelledby="create-room-title" data-popup-tier="highest" data-create-game={game}
    onCancel={e=>{e.preventDefault();if(!busy)onClose()}}
    onPointerDown={e=>{outside.current=e.target===e.currentTarget}}
    onPointerUp={e=>{const dismiss=outside.current&&e.target===e.currentTarget;outside.current=false;if(dismiss&&!busy)onClose()}}>
    <header className="poker-setup-title">
      <div><span className="poker-setup-emblem"><Gamepad2 size={20} aria-hidden="true"/></span>
        <div><h2 id="create-room-title">Create {gameLabels[game]} room</h2><p>Game Rooms · Set up a shared session</p></div></div>
      <button type="button" aria-label="Close room setup" disabled={busy} onClick={onClose}><X size={17} aria-hidden="true"/></button>
    </header>
    <form className="poker-setup-form" aria-label="Create game room" onSubmit={onSubmit}>
      <div className="poker-setup-body" data-caze-scroll="">{children}</div>
      <footer className="poker-setup-footer">
        <p>Only virtual chips</p>
        <div><button type="button" className="spect-secondary" disabled={busy} onClick={onClose}>Cancel</button>
          <button type="submit" className="spect-primary" disabled={disabled}>{busy?'Creating…':'Create '+gameLabels[game]+' room'}<Plus size={15} aria-hidden="true"/></button></div>
      </footer>
    </form>
  </dialog>,document.body)
}
