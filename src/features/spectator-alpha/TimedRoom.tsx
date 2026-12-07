import { useEffect, useState } from 'react'
import { CircleDot, Clock3, Eye, Rocket } from 'lucide-react'
import { RoomSurface } from '../session-alpha/RoomSurfaces'
import { useRoomHistoryVisit } from './RoomHistory'

const config = {
  roulette: { name:'Roulette Lounge', game:'Roulette', Icon:CircleDot, activeMs:12_000, resultMs:6_000, running:'Колесо вращается' },
  crash: { name:'Crash Hangar', game:'Crash', Icon:Rocket, activeMs:9_000, resultMs:5_000, running:'Полёт продолжается' },
} as const
const rouletteDemo = [17, 0, 28, 12, 32] as const
const crashDemo = ['Полёт завершён','Сигнал потерян','Полёт завершён'] as const
export const timedRoomInfo = config
export type TimedId = keyof typeof config
export function isTimedRoom(id:string): id is TimedId { return id==='roulette' || id==='crash' }

function roundAt(id:TimedId, epoch:number, now:number) {
  const {activeMs,resultMs} = config[id]
  const cycleMs = activeMs+resultMs
  const elapsed = Math.max(0,now-epoch)
  const offset = elapsed%cycleMs
  const number = Math.floor(elapsed/cycleMs)+1
  const phase = offset < activeMs ? 'active' : 'result'
  const seconds = Math.ceil(((phase==='active' ? activeMs : cycleMs)-offset)/1_000)
  return {number,phase,seconds}
}

export function useTimedRounds() {
  const [epoch] = useState(()=>performance.now())
  const [registrations,set] = useState<Record<TimedId,number[]>>({roulette:[],crash:[]})
  const getRound = (id:TimedId)=>roundAt(id,epoch,performance.now())
  useEffect(()=>{
    // Only the room's mounted view ticks for display. At expiration, update directory
    // and My Rooms even when the timed room itself is not mounted.
    let deadline = Infinity
    for (const id of ['roulette','crash'] as const) {
      const cycle = config[id].activeMs+config[id].resultMs
      for (const number of registrations[id]) deadline = Math.min(deadline,epoch+number*cycle)
    }
    if (!Number.isFinite(deadline)) return
    const handle = window.setTimeout(()=>{
      const now = performance.now()
      set(current=>({
        roulette:current.roulette.filter(n=>now<epoch+n*(config.roulette.activeMs+config.roulette.resultMs)),
        crash:current.crash.filter(n=>now<epoch+n*(config.crash.activeMs+config.crash.resultMs)),
      }))
    },Math.max(1,Math.ceil(deadline-performance.now())))
    return ()=>window.clearTimeout(handle)
  },[epoch,registrations])

  return {
    getRound,
    registrations,
    hasCurrentOrUpcoming(id:TimedId) {
      const {number}=getRound(id)
      return registrations[id].some(n=>n===number || n===number+1)
    },
    setNext(id:TimedId, expected:number, join:boolean) {
      const {number} = getRound(id)
      // A stale click at the boundary must not enroll a different round.
      if (expected!==number+1) return
      set(previous=>{
        const remaining = previous[id].filter(n=>n>=number && n!==expected)
        return {...previous,[id]:join ? [...remaining,expected] : remaining}
      })
    },
  }
}

export function TimedRoom({id,model}: {id:TimedId; model:ReturnType<typeof useTimedRounds>}) {
  const [,redraw] = useState(0)
  useEffect(()=>{
    const tick = ()=>redraw(n=>n+1)
    const timer = window.setInterval(tick,200)
    document.addEventListener('visibilitychange',tick)
    return ()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',tick)}
  },[])
  const room = config[id]
  const {number,phase,seconds} = model.getRound(id)
  const result = phase==='result'
  const inThisRound = model.registrations[id].includes(number)
  const next = number+1
  const queued = model.registrations[id].includes(next)
  useRoomHistoryVisit({id,key:'public:'+id,name:room.name,game:room.game,role:inThisRound?'Player':'Spectator'})
  const resultText = id==='roulette' ? `Выпало ${rouletteDemo[(number-1)%rouletteDemo.length]}` : crashDemo[(number-1)%crashDemo.length]
  return <>
    <section className="spect-stage" aria-label="Общий демораунд">
      <div className="spect-stage-top">
        <h2 className="spect-tag"><room.Icon size={14}/> Раунд {number}</h2>
        <span className="spect-tag"><Clock3 size={14}/><span role="timer" aria-label={result?'До нового раунда':'До итога'}>{seconds} с</span></span>
      </div>
      <div className="spect-timed-board">
        <RoomSurface id={id}/>
        <strong className="spect-stage-label" role="status">{result ? resultText : room.running}</strong>
      </div>
    </section>
    <div className="spect-side">
      <section className="spect-panel"><h2><Eye size={15}/> Твоё участие</h2><div className="spect-panel-body">
        <div className="spect-queue-state" role="status">{inThisRound ? `Ты участвуешь в раунде ${number}.` : `Ты наблюдаешь раунд ${number}.`}</div>
        <p>{queued ? `Ты записан на раунд ${next}. Можно уйти со страницы: отсчёт продолжится.` : 'Присоединиться можно только к следующему раунду.'}</p>
        <button type="button" className={queued?'spect-secondary':'spect-primary'} onClick={()=>model.setNext(id,next,!queued)}>
          {queued ? 'Отменить запись' : 'Участвовать в следующем раунде'}
        </button>
        <small>Локальное демо. Без ставок и наград.</small>
      </div></section>
    </div>
  </>
}
