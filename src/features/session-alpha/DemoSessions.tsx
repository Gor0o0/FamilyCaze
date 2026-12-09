import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate } from 'react-router-dom'
import { Gamepad2, Layers, Spade, Square } from 'lucide-react'
import {usePlayableSessions} from './PlayableSessions'
import {gameLabels} from '../network-rooms/games'
import { usePokerSessions, pokerSessionPath } from '../spectator-alpha/PokerSessions'
import { pokerRules } from '../spectator-alpha/pokerRoom'
import { communityCount, displayPokerCard, pokerStreets } from '../spectator-alpha/pokerDemo'

import { frameScatter, scatterCards } from './scatter'
import './demo-sessions.css'
import './session-chrome.css'
import './session-grid.css'
import './session-mobile-stack.css'
import './session-global-alpha.css'

function frameMobileStack(overview: HTMLDialogElement) {
  const compact = window.matchMedia('(max-width:900px) and (pointer:coarse)').matches
  if (compact) overview.dataset.mobileStack = 'true'
  else delete overview.dataset.mobileStack
  return compact
}

const focusableControl = 'a[href],button,input,textarea,select,summary,[contenteditable]:not([contenteditable=false]),[tabindex]:not([tabindex="-1"]),[role=button],[role=combobox],[role=textbox],[role=slider],[role=tab],[role=menuitem]'
const playableSessionRoute = /^\/rooms\/(?:host\/(?:poker\/\d+|[^/]+)|practice\/(?:roulette|crash)|live\/[^/]+)\/?$/
const sessionOpenEvent = 'caze:open-sessions'

export function RoomSessionKey({labelled=false}:{labelled?:boolean}) {
  const {rooms}=usePokerSessions()
  const playable=usePlayableSessions()
  if(!rooms.length && !playable.length) return null
  return <button type="button" className="spa-room-session-key" aria-label="Открыть активные сессии"
    aria-haspopup="dialog" aria-controls="spa-overview" onClick={()=>window.dispatchEvent(new Event(sessionOpenEvent))}>
    {labelled && <><Layers size={14} aria-hidden="true"/><span>Sessions</span></>}
    <kbd aria-hidden="true">Tab</kbd>
  </button>
}

export function SessionTaskbar({ fallback }: { fallback: ReactNode }) {
  const {rooms}=usePokerSessions()
  const playable=usePlayableSessions()
  const count=rooms.length+playable.length
  const pokerDue=rooms.filter(room=>room.phase==='round' && room.poker?.turn===0)
  const flightSource='#main-content > .spa-room, #main-content > [data-hosted-poker], #main-content > [data-playable-room]'
  const location = useLocation()
  const navigate = useNavigate()
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef<HTMLElement|null>(null)
  const pointerStart = useRef<{x:number;y:number;blank:boolean}|null>(null)
  const zoom = useRef<Animation | null>(null)
  const zoomCopy = useRef<HTMLElement | null>(null)
  const flightLayer = useRef<HTMLDivElement>(null)
  const flightCleanup = useRef<(() => void) | null>(null)
  const dueNames=[...pokerDue.map(r=>r.name),...playable.filter(r=>r.urgent).map(r=>r.name)]
  useEffect(() => {
    function resizeCity() {
      const overview = dialog.current
      if (!overview?.open) return
      frameMobileStack(overview)
      const wasFree = overview.dataset.freeScatter === 'true'
      if (frameScatter(overview)) scatterCards(overview)
      else if (wasFree) overview.querySelectorAll<HTMLElement>('.spa-switch-deck .spa-window').forEach(card => {
        card.style.setProperty('--spa-x', card.style.getPropertyValue('--spa-fallback-x'))
        card.style.setProperty('--spa-y', card.style.getPropertyValue('--spa-fallback-y'))
      })
    }
    window.addEventListener('resize', resizeCity)
    return () => {
      window.removeEventListener('resize', resizeCity)
      zoom.current?.cancel()
      zoom.current = null
      zoomCopy.current?.remove()
      flightCleanup.current?.()
    }
  }, [])
  useEffect(()=>{
    // Close when history/back, external navigation or route-level overlays change.
    if(dialog.current?.open) close()
  },[location.key])
  useEffect(()=>{
    if(!count) return
    const handleTab=(event:globalThis.KeyboardEvent)=>{
      if(event.key!=='Tab' || event.defaultPrevented || event.repeat || event.isComposing ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || dialog.current?.open) return
      const focused=document.activeElement
      if(document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]') ||
        focused?.closest(focusableControl)) return
      if(open()) event.preventDefault()
    }
    const show=()=>{open()}
    window.addEventListener('keydown',handleTab)
    window.addEventListener(sessionOpenEvent,show)
    return ()=>{
      window.removeEventListener('keydown',handleTab)
      window.removeEventListener(sessionOpenEvent,show)
    }
  },[count,location.pathname])
  if (!count) return fallback

  function open() {
    const overview = dialog.current
    if (!overview || overview.open || document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]')) return false
    returnFocus.current=document.activeElement instanceof HTMLElement ? document.activeElement : null
    const compact = window.matchMedia('(max-width: 680px)').matches
    const dense = count > 2
    const magnitude = dense ? 1.4 : compact ? 3 : 10
    overview.querySelectorAll<HTMLElement>('.spa-window').forEach((item, index, cards) => {
      const side = cards.length === 1 ? 0 : (index % 2 === 0 ? -1 : 1)
      const offX = side * (dense ? Math.random() * 1.6 : compact ? Math.random() * 2 : 3 + Math.random() * 6)
      const offY = side * (magnitude + Math.random() * magnitude * .55)
      item.style.setProperty('--spa-x', offX.toFixed(2) + 'px')
      item.style.setProperty('--spa-y', offY.toFixed(2) + 'px')
      item.style.setProperty('--spa-fallback-x', (compact || dense ? offX : side * 1.5).toFixed(2) + 'px')
      item.style.setProperty('--spa-fallback-y', (compact || dense ? offY : side * 3).toFixed(2) + 'px')
      item.style.setProperty('--spa-enter-x', (side * (dense ? 6 + Math.random() * 5 : compact ? 12 + Math.random() * 5 : 28 + Math.random() * 22)).toFixed(2) + 'px')
      item.style.setProperty('--spa-enter-y', ((Math.random() - .5) * (dense ? 8 : compact ? 13 : 34) + (dense ? 4 : 10)).toFixed(2) + 'px')
      item.style.setProperty('--spa-tilt', (side * Math.random() * (dense ? .45 : compact ? 1 : 2.5)).toFixed(2) + 'deg')
      item.style.setProperty('--spa-stagger', ((dense ? index % 4 * 23 : index * 36) + Math.floor(Math.random() * 22)) + 'ms')
    })
    const current = overview.querySelector<HTMLButtonElement>('.spa-window[data-current=true]')
    const room = current && playableSessionRoute.test(location.pathname) ? document.querySelector<HTMLElement>(flightSource) : null
    const origin = room?.getBoundingClientRect()
    if (room && origin?.width && origin.height) {
      overview.dataset.roomFlight = 'true'
    }
    const stack = frameMobileStack(overview)
    const free = frameScatter(overview)
    overview.showModal()
    if (free) scatterCards(overview)
    if (stack) {
      const list = overview.querySelector('.spa-switch-deck')
      if (list) list.scrollTop = 0
    }
    if ((dense || stack) && current) current.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    if (current && room && origin && overview.dataset.roomFlight === 'true'
      && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      flyIntoCard(room, origin, current)
    }
    const focus = current ?? overview.querySelector<HTMLButtonElement>('.spa-window')
    focus?.focus({ preventScroll: true })
    return true
  }
  function flyIntoCard(room: HTMLElement, from: DOMRect, card: HTMLButtonElement) {
    const layer = flightLayer.current
    const to = card.querySelector('.spa-mini')?.getBoundingClientRect()
    if (!layer || !to?.width || !to.height || typeof card.animate !== 'function') return
    const ghost = room.cloneNode(true) as HTMLElement
    ghost.classList.add('spa-flight-copy')
    ghost.inert = true
    ghost.removeAttribute('id')
    ghost.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'))
    Object.assign(ghost.style, {
      left: from.left + 'px', top: from.top + 'px', width: from.width + 'px', height: from.height + 'px',
    })
    layer.append(ghost)

    const x = to.left + (to.width - from.width) / 2 - from.left
    const y = to.top + (to.height - from.height) / 2 - from.top
    const scale = Math.min(to.width / from.width, to.height / from.height) * .98
    const cityLead = 96
    const motionTime = 420
    const duration = cityLead + motionTime
    const lead = cityLead / duration
    const travel = ghost.animate([
      { transform: 'translate(0,0) scale(1)', offset: 0 },
      { transform: 'translate(0,0) scale(1)', offset: lead, easing: 'cubic-bezier(.36,.03,.24,1)' },
      { transform: `translate(${x}px,${y}px) scale(${scale})`, offset: 1 },
    ], { duration, fill: 'both' })
    // Briefly let the skyline read through the still full-size room before it moves.
    const blend = ghost.animate([
      { opacity: .84 }, { opacity: .84, offset: lead },
      { opacity: 1, offset: (cityLead + 95) / duration },
      { opacity: 1, offset: (cityLead + motionTime * .62) / duration },
      { opacity: 0 },
    ], { duration, fill: 'both' })
    const reveal = card.animate(
      [{ opacity: 0 }, { opacity: 0, offset: (cityLead + motionTime * .60) / duration }, { opacity: 1 }],
      { duration, easing: 'linear', fill: 'both' },
    )
    function clean() {
      if (flightCleanup.current !== clean) return
      flightCleanup.current = null
      window.removeEventListener('resize', clean)
      ghost.remove()
      travel.cancel()
      blend.cancel()
      reveal.cancel()
    }
    flightCleanup.current?.()
    flightCleanup.current = clean
    window.addEventListener('resize', clean, { once: true })
    void travel.finished.then(clean, clean)
  }
  function close() {
    flightCleanup.current?.()
    const anim = zoom.current
    zoom.current = null
    anim?.cancel()
    zoomCopy.current?.remove()
    zoomCopy.current = null
    if (dialog.current) {
      delete dialog.current.dataset.roomFlight
      delete dialog.current.dataset.freeScatter
      delete dialog.current.dataset.mobileStack
      delete dialog.current.dataset.zooming
      delete dialog.current.dataset.zoomOverlay
      dialog.current.querySelector<HTMLElement>('[data-zoom-target]')?.removeAttribute('data-zoom-target')
      if (dialog.current.open) dialog.current.close()
    }
  }
  function focusOnClose() {
    const source=returnFocus.current
    returnFocus.current=null
    if(source?.isConnected && source!==document.body) source.focus({preventScroll:true})
    else trigger.current?.focus({preventScroll:true})
  }
  function moveFocus(e: KeyboardEvent<HTMLDialogElement>) {
    if (!['Tab','ArrowLeft','ArrowUp','ArrowRight','ArrowDown'].includes(e.key) || e.altKey || e.ctrlKey || e.metaKey) return
    const windows = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('.spa-window'))
    if (!windows.length || zoom.current) return
    const index = windows.indexOf(document.activeElement as HTMLButtonElement)
    e.preventDefault()
    const deck = e.currentTarget.querySelector('.spa-switch-deck')
    const columns = deck ? Number(getComputedStyle(deck).getPropertyValue('--spa-cols').trim()) || 2 : 2
    const amount = e.key === 'ArrowUp' || e.key === 'ArrowDown' ? columns : 1
    const backwards = e.key === 'ArrowLeft' || e.key === 'ArrowUp' || (e.key==='Tab' && e.shiftKey)
    const next=windows[index < 0 ? 0 : (index + (backwards ? -amount : amount) + windows.length * 2) % windows.length]
    next?.focus({preventScroll:true})
    next?.scrollIntoView({block:'nearest',inline:'nearest'})
  }
  async function select(target: string, card: HTMLButtonElement) {
    if (zoom.current || !dialog.current?.open) return
    flightCleanup.current?.()
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const main = document.querySelector<HTMLElement>('#main-content')
    if (!reduced && main && typeof card.animate === 'function') {
      const area = main.parentElement?.getBoundingClientRect() ?? main.getBoundingClientRect()
      const box = card.getBoundingClientRect()
      const cx = area.left + area.width / 2 - (box.left + box.width / 2)
      const cy = area.top + area.height / 2 - (box.top + box.height / 2)
      const scale = Math.max(1.17, Math.min(3.2, Math.min(area.width / box.width, area.height / box.height) * 0.94))
      dialog.current.dataset.zooming = 'true'
      card.dataset.zoomTarget = 'true'
      let actor: HTMLElement = card
      if ((count > 2 || dialog.current.dataset.mobileStack === 'true') && flightLayer.current) {
        const ghost = card.cloneNode(true) as HTMLElement
        ghost.inert = true
        ghost.classList.add('spa-zoom-copy')
        Object.assign(ghost.style, {
          left: box.left + 'px', top: box.top + 'px', width: box.width + 'px', height: box.height + 'px',
        })
        flightLayer.current.append(ghost)
        zoomCopy.current = ghost
        dialog.current.dataset.zoomOverlay = 'true'
        actor = ghost
      }
      const effect = actor.animate(
        [{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: 'translate(' + cx + 'px,' + cy + 'px) scale(' + scale + ')', opacity: .7 }],
        { duration: 300, easing: 'cubic-bezier(.22,.75,.22,1)', fill: 'forwards' },
      )
      zoom.current = effect
      try { await effect.finished } catch { return }
      if (zoom.current !== effect) return
    }
    close()
    navigate(target)
    requestAnimationFrame(() => main?.focus({ preventScroll: true }))
  }
  return <><div className="spa-taskbar">
    <span className="spa-announcer" role="status">{dueNames.length?'Your turn · '+dueNames.join(', '):''}</span>
    <button className="spa-overview-trigger" type="button" ref={trigger} aria-haspopup="dialog" aria-controls="spa-overview" onClick={open}
      title="Tab с пустой области экрана">
      <Layers size={16}/> <b>Sessions ({count})</b>
      {!!dueNames.length && <span className="spa-toggle-due">Твой ход · {dueNames.length}</span>}
    </button>
  </div>
    {createPortal(<dialog id="spa-overview" className="spa-switch-dialog spa-global-switch" data-count={count} data-dense={count > 2 ? true : undefined}
      ref={dialog} aria-label="Session Switcher" onCancel={e=>{e.preventDefault();close()}} onClose={focusOnClose} onKeyDown={moveFocus}
      onPointerDown={e=>{pointerStart.current={x:e.clientX,y:e.clientY,blank:!(e.target as Element).closest('.spa-window')}}}
      onClick={e=>{
        const start=pointerStart.current
        pointerStart.current=null
        if(start?.blank && !(e.target as Element).closest('.spa-window') && Math.hypot(e.clientX-start.x,e.clientY-start.y)<12) close()
      }}>
      <div className="spa-skyline" aria-hidden="true"/>
      <div className="spa-flight-layer" aria-hidden="true" ref={flightLayer}/>
      <section className="spa-switch-frame">
        <div className="spa-switch-deck" data-count={count} style={{ '--spa-count': count } as CSSProperties}>
          {rooms.map(room=>{
            const target=pokerSessionPath(room.instance)
            const rule=pokerRules[room.pokerSetup?.rule ?? 'holdem']
            const current=location.pathname===target
            const hand=room.poker
            const yourTurn=room.phase==='round' && hand?.turn===0
            const board=hand?.board.slice(0,communityCount[hand.street]) ?? []
            const note=yourTurn ? 'Твой ход' : room.phase==='result' ? 'Итоги раздачи' : room.phase==='round' && hand ? pokerStreets[hand.street]+' · ход соперника' : 'Лобби'
            return <button key={target} type="button" className="spa-window spa-window-hosted" title={room.name+' · '+rule.label}
              aria-label={room.name+' · '+rule.short+' · '+note} data-session-id={`host-poker-${room.instance}`} data-current={current} data-urgent={yourTurn}
              onClick={event=>void select(target,event.currentTarget)}>
              <span className="spa-window-title"><Spade size={15}/><b className="spa-card-game">{room.name}</b><b className="spa-stack-room">{room.name}</b><Square size={11}/></span>
              <span className="spa-mini spa-mini-hosted" data-rule={room.pokerSetup?.rule ?? 'holdem'} aria-hidden="true">
                <strong>{rule.short}</strong>
                <span className="spa-mini-table">{Array.from({length:5},(_,i)=><i key={i} data-red={/[♥♦]/.test(board[i]??'')} data-empty={!board[i]}>{board[i] ? displayPokerCard(board[i]) : '◇'}</i>)}</span>
              </span>
              <span className="spa-window-footer"><span>{rule.short} · {note}</span>{current && <small>Current</small>}</span>
            </button>
          })}
          {playable.map(room=>{
            const current=location.pathname===room.target
            const label=gameLabels[room.id]
            return <button key={room.target} type="button" className="spa-window spa-window-practice" title={room.name+' · '+label}
              aria-label={room.name+' · '+label+' · '+room.note} data-session-id={room.target} data-urgent={room.urgent} data-current={current}
              onClick={event=>void select(room.target,event.currentTarget)}>
              <span className="spa-window-title"><Gamepad2 size={15}/><b className="spa-card-game">{label}</b><b className="spa-stack-room">{room.name}</b><Square size={11}/></span>
              <span className="spa-mini spa-mini-hosted"><img src={'/assets/desktop-art/'+(room.id==='wheel-of-fortune'?'wheel':room.id)+'.jpg'} alt=""/><strong>{room.name}</strong></span>
              <span className="spa-window-footer"><span>{room.note}</span>{current && <small>Current</small>}</span>
            </button>
          })}
        </div>
      </section>
    </dialog>,document.body)}
  </>
}
