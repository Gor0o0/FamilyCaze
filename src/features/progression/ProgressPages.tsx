import {useState,type ReactNode} from 'react'
import {Link} from 'react-router-dom'
import {Check,ChevronRight,Gift,LockKeyhole,Star} from 'lucide-react'
import {rewards,tasks,xpTotal,type ProgressAction} from './model'
import {useProgress} from './ProgressProvider'
import './progress.css'

function Panel({title,children}:{title:string;children:ReactNode}){
  return <section className="page-panel progress-panel"><header className="page-panel-head"><h2>{title}</h2></header>{children}</section>
}
function usePageProgress(){
  const {state,change}=useProgress()
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  async function apply(action:ProgressAction){
    setError('');setBusy(true)
    try{await change(action)}catch(err){setError(err instanceof Error?err.message:'Could not save your progress.')}
    finally{setBusy(false)}
  }
  return {state,progress:state.progress,busy,error,apply,xp:xpTotal(state.progress)}
}
function Status({mode,error}:{mode:string;error:string}){
  return error?<p className="progress-error" role="alert">{error}</p>:mode==='loading'?<p role="status">Loading progress…</p>:mode==='unavailable'?<p className="progress-error" role="alert">Progress is unavailable. Reload to try again.</p>:null
}
export function TasksPage(){
  const {state,progress,busy,error,apply,xp}=usePageProgress()
  const disabled=busy||state.mode==='loading'||state.mode==='unavailable'
  return <div className="reference-page progress-page"><div className="progress-inner" data-caze-scroll="">
    <header className="progress-hero"><div><p>VELVET GAMBLE · TEST SEASON</p><h1>City Check-in</h1><span>Five one-time tasks. No matches, wagers or purchases needed.</span></div><Link className="action-button soft" to="/battle-pass">Battle Pass <ChevronRight size={16}/></Link></header>
    <Status mode={state.mode} error={error}/>
    <Panel title="Starter Tasks">
      <ol className="progress-tasks">{tasks.map(({id,name,description,path,xp},i)=>{
        const completed=progress.completed.includes(id), visited=progress.visited.includes(id)
        return <li key={id}><span className="progress-task-icon" aria-hidden="true">{completed?<Check size={18}/>:String(i+1).padStart(2,'0')}</span><div><b>{name}</b><p>{description}</p></div><strong>+{xp} XP</strong>
          {completed?<span className="progress-done"><Check size={15}/> Done</span>:visited?<button type="button" className="action-button gold" disabled={disabled} onClick={()=>void apply({action:'complete',id})}>{id==='welcome'?'Check in':'Complete'}</button>:path!=='/tasks'?<Link className="action-button soft" to={path}>Open <ChevronRight size={15}/></Link>:<span>Pending</span>}
        </li>
      })}</ol>
    </Panel>
    <p className="progress-summary" aria-live="polite"><Star size={16}/>{progress.completed.length} / {tasks.length} completed · {xp} Battle Pass XP earned</p>
  </div></div>
}
export function BattlePassPage(){
  const {state,progress,busy,error,apply,xp}=usePageProgress()
  const disabled=busy||state.mode==='loading'||state.mode==='unavailable'
  const level=rewards.filter(reward=>xp>=reward.xp).length
  const next=rewards[level], previous=rewards[level-1]?.xp??0
  return <div className="reference-page progress-page"><div className="progress-inner" data-caze-scroll="">
    <header className="progress-hero"><div><p>TEST SEASON · FREE TRACK</p><h1>Velvet Gamble</h1><span>Earn XP on Tasks and collect five season badges.</span></div><Link className="action-button soft" to="/tasks">Open Tasks <ChevronRight size={16}/></Link></header>
    <Status mode={state.mode} error={error}/>
    <Panel title="Battle Pass Progress"><div className="progress-meter"><strong className="battle-level-badge"><small>Lv.</small>{level}</strong><div><b>{next?`${next.xp-xp} XP to level ${next.level}`:'All levels unlocked'}</b><progress aria-label="XP to next level" max={next?next.xp-previous:1} value={next?xp-previous:1}/><span aria-live="polite">{xp} XP total</span></div></div></Panel>
    <Panel title="Season Badges"><ol className="progress-rewards">{rewards.map(reward=>{
      const unlocked=xp>=reward.xp, claimed=progress.claimed.includes(reward.level)
      return <li key={reward.level} data-claimed={claimed}><small>LEVEL {reward.level} · {reward.xp} XP</small><span className="reward-medal" aria-hidden="true">{reward.icon}</span><b>{reward.label}</b>
      {claimed?<span className="progress-done"><Check size={15}/> Collected</span>:unlocked?<button className="action-button gold" type="button" disabled={disabled} onClick={()=>void apply({action:'claim',id:reward.level})}><Gift size={15}/> Claim</button>:<span className="progress-locked"><LockKeyhole size={13}/> Locked</span>}</li>
    })}</ol></Panel>
    <p className="progress-summary" aria-live="polite"><Gift size={16}/>{progress.claimed.length} / {rewards.length} badges collected</p>
  </div></div>
}
