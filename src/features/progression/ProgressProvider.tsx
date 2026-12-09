import {createContext,useCallback,useContext,useEffect,useRef,useState,type ReactNode} from 'react'
import {useLocation} from 'react-router-dom'
import {emptyProgress,tasks,transition,type Progress,type ProgressAction} from './model'

const storageKey='caze-progress-v1'
type Mode='loading'|'account'|'local'|'unavailable'
type State={mode:Mode;progress:Progress}
const initial:State={mode:'loading',progress:emptyProgress()}
const Context=createContext<{state:State;change:(action:ProgressAction)=>Promise<void>}|null>(null)
function localRead():Progress{
  try {
    const data=JSON.parse(localStorage.getItem(storageKey)??'null')
    let progress=emptyProgress()
    for(const task of tasks){
      if(Array.isArray(data?.visited)&&data.visited.includes(task.id))progress=transition(progress,{action:'visit',id:task.id})
      if(progress.visited.includes(task.id)&&Array.isArray(data?.completed)&&data.completed.includes(task.id))progress=transition(progress,{action:'complete',id:task.id})
    }
    for(const id of Array.isArray(data?.claimed)?data.claimed:[])try{progress=transition(progress,{action:'claim',id})}catch{ /* Ignore invalid local rewards. */ }
    return progress
  }catch{return emptyProgress()}
}
async function request(action?:ProgressAction){
  const res=await fetch('/api/progression',action?{method:'POST',headers:{Accept:'application/json','Content-Type':'application/json'},body:JSON.stringify(action)}:{cache:'no-store',headers:{Accept:'application/json'}})
  if(!action&&res.ok&&res.headers.get('content-type')?.includes('text/html'))return {mode:'local' as const,progress:localRead()}
  if(!res.headers.get('content-type')?.includes('application/json'))throw new Error('Progress could not be loaded.')
  const data=await res.json()
  if(!res.ok)throw new Error(data.error??'Progress could not be saved.')
  return {mode:'account' as const,progress:data as Progress}
}
export function ProgressProvider({children}:{children:ReactNode}){
  const {pathname}=useLocation()
  const [state,setState]=useState<State>(initial)
  const latest=useRef(initial)
  const queue=useRef<Promise<void>>(Promise.resolve())
  const save=useCallback((next:State)=>{latest.current=next;setState(next)},[])
  const enqueue=useCallback((job:()=>Promise<void>)=>{
    const action=queue.current.then(job)
    queue.current=action.catch(()=>{})
    return action
  },[])
  const refresh=useCallback(()=>enqueue(async()=>{
    try{save(latest.current.mode==='local'?{mode:'local',progress:localRead()}:await request())}
    catch{if(latest.current.mode==='loading')save({mode:'unavailable',progress:emptyProgress()})}
  }),[enqueue,save])
  const change=useCallback((action:ProgressAction)=>enqueue(async()=>{
    if(latest.current.mode==='local'){
      const write=()=>{
        const updated=transition(localRead(),action)
        localStorage.setItem(storageKey,JSON.stringify(updated))
        save({mode:'local',progress:updated})
      }
      if(navigator.locks)await navigator.locks.request(storageKey,write)
      else write()
      return
    }
    if(latest.current.mode!=='account')throw new Error('Progress is unavailable. Try reloading this page.')
    save(await request(action))
  }),[enqueue,save])
  useEffect(()=>{
    void refresh()
    const focus=()=>void refresh()
    const storage=(event:StorageEvent)=>{if(event.key===storageKey)void refresh()}
    window.addEventListener('focus',focus)
    window.addEventListener('storage',storage)
    return()=>{window.removeEventListener('focus',focus);window.removeEventListener('storage',storage)}
  },[refresh])
  useEffect(()=>{
    const task=tasks.find(task=>task.path===pathname)
    if(task&&(state.mode==='account'||state.mode==='local')&&!state.progress.visited.includes(task.id))void change({action:'visit',id:task.id}).catch(()=>{})
  },[pathname,state.mode,state.progress.visited,change])
  return <Context.Provider value={{state,change}}>{children}</Context.Provider>
}
export function useProgress(){
  const value=useContext(Context)
  if(!value)throw new Error('Progress provider is required.')
  return value
}
