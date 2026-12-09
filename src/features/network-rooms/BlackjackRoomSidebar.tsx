import {useEffect,useRef,useState,type ReactNode} from 'react'
import {MessageCircle, Send, Settings, UserRound} from 'lucide-react'
import {playableCharacters} from '../characters/EquippedCharacter'
import type {RoomView} from './client'
import './blackjack-room-sidebar.css'

export function BlackjackRoomSidebar({room,settings,tableTools,confirming,paused,send}:{
  room:RoomView;settings:ReactNode;tableTools:ReactNode;confirming:boolean;paused:boolean;send:(text:string)=>Promise<boolean>
}){
  const [draft,setDraft]=useState('')
  const [sending,setSending]=useState(false)
  const feed=useRef<HTMLOListElement>(null)
  const stick=useRef(true)
  const lastId=room.messages.at(-1)?.id
  const showLatest=()=>{if(stick.current&&feed.current)feed.current.scrollTop=feed.current.scrollHeight}
  useEffect(showLatest,[lastId])
  useEffect(()=>{
    const observer=new ResizeObserver(showLatest)
    if(feed.current)observer.observe(feed.current)
    return ()=>observer.disconnect()
  },[])
  return <aside className="spect-side bj-room-side">
    <section className="spect-panel bj-room-settings" data-confirming={confirming} aria-label="Настройки комнаты">
      <h2><Settings size={14} aria-hidden="true"/> Настройки</h2>
      <div className="bj-room-settings-actions">{!confirming&&tableTools}<div className="bj-room-actions">{settings}</div></div>
    </section>
    <section className="spect-panel bj-room-chat" aria-label="Чат комнаты">
      <h2><MessageCircle size={15} aria-hidden="true"/> Чат комнаты</h2>
      <ol className="bj-chat-feed" ref={feed} role="log" aria-label="Сообщения комнаты" tabIndex={0} onScroll={e=>{
        const el=e.currentTarget
        stick.current=el.scrollHeight-el.scrollTop-el.clientHeight<24
      }}>
        {!room.messages.length&&<li className="bj-chat-empty"><MessageCircle size={24} aria-hidden="true"/> Здесь пока тихо.</li>}
        {room.messages.map(m=>{
          const character=m.character??room.seats.find(p=>p?.id===m.sender)?.character
          const avatar=playableCharacters.find(c=>c.id===character)?.portrait
          return <li className="bj-chat-entry" data-mine={m.mine??false} key={m.id}>
            <span className="bj-chat-avatar">{avatar?<img src={avatar} alt=""/>:<UserRound size={15} aria-hidden="true"/>}</span>
            <div className="bj-chat-bubble"><b>{m.name}</b><p>{m.text}</p></div>
          </li>
        })}
      </ol>
      <form className="bj-chat-compose" onSubmit={async e=>{
        e.preventDefault()
        if(!draft.trim()||paused||sending)return
        const current=draft
        stick.current=true
        setSending(true)
        try{if(await send(current.trim()))setDraft(value=>value===current?'':value)}
        finally{setSending(false)}
      }}>
        <input aria-label="Сообщение" placeholder="Написать сообщение…" value={draft} maxLength={200} onChange={e=>setDraft(e.target.value)}/>
        <button type="submit" className="spect-primary bj-chat-send" title="Отправить" aria-label="Отправить" disabled={paused||sending||!draft.trim()}><Send size={15} aria-hidden="true"/></button>
      </form>
    </section>
  </aside>
}
