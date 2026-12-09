import { GameSpecial, gameSpecialArt, useGameSpecial } from './GameSpecial'
import { timedSpecial } from './gameSpecialEvents'
import { useEffect, useState } from 'react'
import { CircleDot, Clock3, Eye, Rocket } from 'lucide-react'
import {RoomReadout} from './RoomReadout'
import { CrashBoard, RouletteBoard } from './TimedPracticeBoard'
import { useRoomHistoryVisit } from './RoomHistory'
import {crashAfter,flightMultiplier,rouletteColor,rouletteLabels,roundSample,type RoulettePick} from './practiceRules'

const config = {
  roulette: { name:'Roulette Lounge', game:'Roulette', Icon:CircleDot, activeMs:12_000, resultMs:6_000, running:'Колесо вращается' },
  crash: { name:'Crash Hangar', game:'Crash', Icon:Rocket, activeMs:9_000, resultMs:5_000, running:'Полёт продолжается' },
} as const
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
  return {number,phase,seconds,offset}
}

export function useTimedRounds() {
  const [epoch] = useState(()=>performance.now())
  const [seed] = useState(()=>Math.floor(Math.random()*4294967296))
  const [picks,setPicks]=useState<Record<number,RoulettePick>>({})
  const [landings,setLandings]=useState<Record<number,number>>({})
  const [registrations,set] = useState<Record<TimedId,number[]>>({roulette:[],crash:[]})
  const getRound=(id:TimedId)=>{
    const round=roundAt(id,epoch,performance.now())
    const sample=roundSample(id==='roulette'?seed:seed^0x491a2c91,round.number)
    const limit=crashAfter(sample)
    return {...round,crashed:id==='crash' && round.offset>=limit,
      multiplier:flightMultiplier(Math.min(round.offset,limit)),rouletteNumber:Math.floor(sample*37)}
  }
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
    pastRounds(id:TimedId,number:number){
      return Array.from({length:Math.min(5,number-1)},(_,i)=>{
        const round=number-1-i
        const sample=roundSample(id==='roulette'?seed:seed^0x491a2c91,round)
        if(id==='roulette'){
          const slot=Math.floor(sample*37),kind=rouletteColor(slot)
          return {round,summary:rouletteLabels[kind],value:String(slot),kind}
        }
        const stopped=landings[round]
        return {round,summary:stopped===undefined?'Полёт завершён':`Ты вышел на ×${stopped.toFixed(2)}`,
          value:`×${flightMultiplier(crashAfter(sample)).toFixed(2)}`,kind:stopped===undefined?undefined:'good'}
      })
    },
    registrations,picks,landings,
    leave(id:TimedId) {set(prev=>({...prev,[id]:[]}))},
    land(expected:number) {
      const current=getRound('crash')
      if(current.number!==expected || current.phase!=='active' || current.crashed || !registrations.crash.includes(expected)) return
      setLandings(prev=>prev[expected]===undefined ? Object.fromEntries([...Object.entries(prev).slice(-9),[expected,current.multiplier]]) : prev)
    },
    hasCurrentOrUpcoming(id:TimedId) {
      const {number}=getRound(id)
      return registrations[id].some(n=>n===number || n===number+1)
    },
    setNext(id:TimedId, expected:number, join:boolean, pick:RoulettePick='red') {
      const {number} = getRound(id)
      // A stale click at the boundary must not enroll a different round.
      if (expected!==number+1) return
      if(id==='roulette') setPicks(prev=>Object.fromEntries([...Object.entries(prev).filter(([n])=>Number(n)!==expected).slice(-9),...(join?[[expected,pick]]:[])]))
      set(previous=>{
        const remaining = previous[id].filter(n=>n>=number && n!==expected)
        return {...previous,[id]:join ? [...remaining,expected] : remaining}
      })
    },
  }
}

export function TimedRoom({id,model,pinned,onClose}: {id:TimedId; model:ReturnType<typeof useTimedRounds>;pinned:boolean;onClose:()=>void}) {
  const [,redraw] = useState(0)
  const [pick,setPick]=useState<RoulettePick>('red')
  useEffect(()=>{
    const tick = ()=>redraw(n=>n+1)
    const timer = window.setInterval(tick,200)
    document.addEventListener('visibilitychange',tick)
    return ()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',tick)}
  },[])
  const room = config[id]
  const {number,phase,seconds,crashed,multiplier,rouletteNumber} = model.getRound(id)
  const result = phase==='result'
  const inThisRound = model.registrations[id].includes(number)
  const next = number+1
  const queued = model.registrations[id].includes(next)
  useRoomHistoryVisit({id,key:'public:'+id,name:room.name,game:room.game,role:inThisRound?'Player':'Spectator'})
  const color=rouletteColor(rouletteNumber)
  const prediction=model.picks[number]
  const landing=model.landings[number]
  const special=useGameSpecial(`${id}:${number}`,timedSpecial(id,number,result,rouletteNumber,inThisRound?landing:undefined),gameSpecialArt(id))
  const resultText=id==='roulette' ? `Выпало ${rouletteNumber} · ${rouletteLabels[color]}` : `Полёт прерван · ×${multiplier.toFixed(2)}`
  const myResult=id==='roulette'
    ? inThisRound && result && prediction ? (prediction===color?'Прогноз верный.':'Прогноз не сбылся.') : null
    : landing!==undefined ? `Ты вышел на ×${landing.toFixed(2)}.` : inThisRound && crashed ? 'Не успел выйти.' : null
  return <>
    <section className={`spect-stage timed-shared-stage timed-shared-${id}`} aria-label="Общий демораунд">
      <div className="spect-stage-top">
        <h2 className="spect-tag"><room.Icon size={14}/> Раунд {number}</h2>
        <span className="spect-tag"><Clock3 size={14}/><span role="timer" aria-label={result?'До нового раунда':crashed?'До конца этапа':'До итога'}>{seconds} с</span></span>
      </div>
      <div className="spect-timed-board timed-practice-board">
        {id==='roulette' ? <RouletteBoard number={result?rouletteNumber:undefined} round={number}/> : <CrashBoard multiplier={multiplier} crashed={crashed}/>}
        <strong className="spect-stage-label timed-live-status" data-phase={result||crashed?'result':'running'} data-color={id==='roulette' && result ? color : undefined} role={id==='roulette' || crashed ? 'status' : undefined}>
          {result || crashed ? resultText : id==='crash' ? `×${multiplier.toFixed(2)}` : room.running}
        </strong>
      </div>
      {special && <GameSpecial event={special}/>}
    </section>
    <div className="spect-side">
      <section className="spect-panel"><h2><Eye size={15}/> Твоё участие</h2><div className="spect-panel-body">
        <p className="shared-role"><b>{inThisRound?'Игрок':'Зритель'}</b><span>{queued?'Следующий раунд подтверждён':'Общий раунд'}</span></p>
        <div className="spect-queue-state" role="status">{inThisRound ? `Ты участвуешь в раунде ${number}.` : `Ты наблюдаешь раунд ${number}.`}</div>
        {myResult && <p className="timed-personal-result" role="status">{myResult}</p>}
        {id==='crash' && inThisRound && !crashed && landing===undefined && <button type="button" className="spect-primary" onClick={()=>model.land(number)}>Выйти из полёта</button>}
        {id==='roulette' && inThisRound && prediction && <small>Твой прогноз: {rouletteLabels[prediction]}</small>}
        {id==='roulette' && !queued && <div className="dice-predictions" role="group" aria-label="Прогноз на следующий раунд">
          {(Object.keys(rouletteLabels) as RoulettePick[]).map(option=><button key={option} type="button" className="spect-secondary" aria-pressed={pick===option} onClick={()=>setPick(option)}>{rouletteLabels[option]}</button>)}
        </div>}
        <p>{queued ? `Раунд ${next}: ${id==='roulette' ? rouletteLabels[model.picks[next]??pick] : 'ты записан'}. Отсчёт идёт и вне комнаты.` : id==='crash' ? 'Запишись на следующий полёт и выйди до сбоя.' : 'Выбери цвет и подтверди прогноз на следующий раунд.'}</p>
        <button type="button" className={queued?'spect-secondary':'spect-primary'} disabled={!pinned && !queued} onClick={()=>model.setNext(id,next,!queued,pick)}>
          {queued ? 'Отменить запись' : id==='roulette' ? 'Подтвердить прогноз' : 'Участвовать в следующем раунде'}
        </button>
        <small>{pinned ? 'Тренировка без ставок и наград.' : 'Лимит сессий заполнен. Освободи место, чтобы участвовать.'}</small>
        {pinned && <button type="button" className="spect-secondary" onClick={onClose}>Убрать из активных сессий</button>}
      </div></section>
      <RoomReadout title={id==='roulette'?'Последние выпадения':'Последние полёты'}
        rows={model.pastRounds(id,number)} empty="История появится после первого раунда."/>
    </div>
  </>
}
