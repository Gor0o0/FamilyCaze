import {useState,type ReactNode} from 'react'
import {playableCharacters} from '../characters/roster'
import {RouletteBoard} from '../spectator-alpha/TimedPracticeBoard'
import {rouletteColor} from '../spectator-alpha/practiceRules'
import {displayPrediction,roulettePredictions,roulettePredictionPoints} from './sessionScoring'
import type {RoomView} from './client'
import './roulette-table.css'

type State = Extract<NonNullable<RoomView['state']>, {kind:'roulette'|'crash'}>
const groups = [
  ['first-dozen','second-dozen','third-dozen'],
  ['red','black','odd','even'],
] as const
const numbers = Array.from({length:36}, (_,i)=>i+1)

export function RouletteTable({state:s,owner,member,busy,play,start,voice,speech}:{
  state:State;owner:boolean;member:boolean;busy:boolean;play:(body:object)=>void;start?:()=>void;voice?:ReactNode;speech?:RoomView['messages'][number];
}){
  const next = s.round+1
  const [draft,setDraft] = useState<{round:number;pick:string}>()
  const pick = draft?.round===next ? draft.pick : s.nextPick
  const spinning = s.round>0&&!s.done
  const settled = s.round>0&&s.done&&s.slot!==null
  const choose=(value:string)=>setDraft({round:next,pick:value})
  const locked = !member||busy
  const cell=(value:string,label:string,tone?:string)=>(
    <button key={value} type="button" className="roulette-cell" data-tone={tone}
      disabled={locked} aria-label={displayPrediction(value)} aria-pressed={pick===value}
      onClick={()=>choose(value)}>{label}</button>
  )
  const players=s.roulettePlayers??[]
  return <div className="roulette-room-table" data-phase={spinning?'spin':settled?'result':'lobby'}>
    {!!players.length&&<section className="roulette-roster" aria-label="Players at the table">
      <small>AT THE TABLE · {players.length}</small>
      <ul className="roulette-seats" data-caze-scroll="" tabIndex={0} aria-label="Player seats">
        {players.map(player=>{
          const character=playableCharacters.find(c=>c.id===player.character)
          const spoken=speech?.sender===player.id?speech.text:undefined
          const status=player.points!==undefined?'+'+player.points+' pts':player.active?'In this round':player.queued?'Ready for next':'At the table'
          return <li key={player.id} data-mine={player.mine} data-active={player.active} data-won={(player.points??0)>0}>
            <span className="roulette-seat-portrait">{character?<img src={character.portrait} alt=""/>:player.name.slice(0,1).toUpperCase()}</span>
            <span className="roulette-seat-info"><b title={player.name}>{player.name}</b><span title={spoken} data-speaking={!!spoken}>{spoken??status}</span></span>
            {player.host&&<span className="roulette-seat-label">Host</span>}
            {player.mine&&<span className="roulette-seat-label">You</span>}
          </li>
        })}
      </ul>
    </section>}
    <section className="roulette-wheel-side" aria-label="Wheel and result">
      <div className="roulette-phase">
        <small>{s.round>0?'ROUND '+s.round:'EUROPEAN WHEEL'}</small>
        <strong role="status">{spinning?'Wheel spinning':settled?'Result: '+s.slot+' · '+rouletteColor(s.slot!):'Waiting for first spin'}</strong>
        <span>{spinning?s.seconds+' s remaining':settled?'Round settled':'Choose a prediction to play'}</span>
      </div>
      {(spinning||settled)?<RouletteBoard number={s.slot??undefined} round={s.round}/>:<div className="roulette-idle-wheel"><RouletteBoard number={0} round={0}/></div>}
      {s.current && <p className="roulette-ticket">Round {s.round} · {displayPrediction(s.pick)}{settled?' · +'+(s.points??0)+' pts':' · Locked'}</p>}
      {owner&&member&&start&&<button type="button" className="spect-primary roulette-spin-button" disabled={busy||spinning} onClick={start}>{spinning?'Spin in progress':s.round===0?'Start round':'Start next round'}</button>}
      <div className="roulette-history">
        <small>RECENT RESULTS</small>
        {!(settled||s.history.length)?<span>No results yet</span>:<ol aria-label="Roulette results">
          {settled&&<li data-tone={rouletteColor(s.slot!)} title={'Round '+s.round}>{s.slot}</li>}
          {s.history.slice(0,4).map(r=>{const n=Number(r.result.split(' · ')[0]);return <li key={r.round} data-tone={rouletteColor(n)} title={'Round '+r.round}>{n}</li>})}
        </ol>}
      </div>
    </section>
    <section className="roulette-felt" aria-label="Roulette prediction table">
      <header><div><small>PREDICTION TABLE</small><h2>Round {next}</h2></div><b>{s.next?'Entry saved':member?'Entry open':'Watch mode'}</b></header>
      <p>{!member?'Join the room to take part.':spinning?'The current spin is locked. Choices here are for the next round.':'Choose one prediction and confirm it before the spin.'}</p>
      <div className="roulette-number-mat" role="group" aria-label="Exact number">
        {cell('n:0','0','green')}
        {numbers.map(n=>cell('n:'+n,String(n),rouletteColor(n)))}
      </div>
      {groups.map((group,i)=><div key={i} className={'roulette-outside roulette-outside-'+i} role="group" aria-label={i===0?'Dozens':'Color and parity'}>
        {group.map(value=>cell(value,roulettePredictions[value],value==='red'||value==='black'?value:undefined))}
      </div>)}
      <footer>
        <span>{pick?<>Selected: <b>{displayPrediction(pick)}</b>{pick.startsWith('n:')&&<> · {roulettePredictionPoints(pick,Number(pick.slice(2)))} pts if correct</>}</>:<>No prediction selected</>}</span>
        {s.next&&<span className="roulette-saved" role="status">Saved: <b>{displayPrediction(s.nextPick)}</b></span>}
        {member&&<div className="roulette-entry-actions">
          <button type="button" className="spect-primary" disabled={locked||!pick||pick===s.nextPick} onClick={()=>play({kind:'register',round:next,pick})}>{s.next?'Update prediction':'Confirm prediction'}</button>
          {s.next&&<button type="button" className="spect-secondary" disabled={busy} onClick={()=>play({kind:'cancel',round:next})}>Cancel entry</button>}
        </div>}
      </footer>
    </section>
    {voice&&<div className="roulette-voice">{voice}</div>}
  </div>
}
