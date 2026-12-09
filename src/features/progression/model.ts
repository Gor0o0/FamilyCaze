export const tasks = [
  {id:'welcome', name:'Check in', description:'Check in from this Tasks page.', path:'/tasks', xp:100},
  {id:'profile', name:'Find your profile', description:'Open your profile, then come back to Tasks.', path:'/profile', xp:150},
  {id:'inventory', name:'Explore your collection', description:'Open Inventory, then come back to Tasks.', path:'/inventory', xp:200},
  {id:'mail', name:'Find your mailbox', description:'Open Mailbox, then come back to Tasks.', path:'/mailbox', xp:250},
  {id:'shop', name:'Browse the shop', description:'Visit the shop. No purchase needed.', path:'/shop', xp:300},
] as const
export const rewards = [
  {level:1, xp:100, label:'First Step', icon:'✦'},
  {level:2, xp:250, label:'City Scout', icon:'⌖'},
  {level:3, xp:450, label:'Curator', icon:'◇'},
  {level:4, xp:700, label:'City Regular', icon:'♜'},
  {level:5, xp:1000, label:'Founding Explorer', icon:'♛'},
] as const
export type Progress = {visited:string[]; completed:string[]; claimed:number[]}
export type ProgressAction = {action:'visit'|'complete'; id:string} | {action:'claim'; id:number}
export const emptyProgress=():Progress=>({visited:[],completed:[],claimed:[]})
export const xpTotal=(progress:Progress)=>tasks.reduce((total,task)=>total+(progress.completed.includes(task.id)?task.xp:0),0)
export function transition(progress:Progress, input:unknown):Progress {
  if(!input||typeof input!=='object')throw new Error('Invalid progress action.')
  const {action,id}=input as {action?:unknown;id?:unknown}
  if(action==='claim'){
    const reward=rewards.find(row=>row.level===id)
    if(!reward)throw new Error('Unknown reward.')
    if(xpTotal(progress)<reward.xp)throw new Error('This reward is locked.')
    return progress.claimed.includes(reward.level)?progress:{...progress,claimed:[...progress.claimed,reward.level]}
  }
  const task=tasks.find(row=>row.id===id)
  if(!task)throw new Error('Unknown task.')
  if(action==='visit')return progress.visited.includes(task.id)?progress:{...progress,visited:[...progress.visited,task.id]}
  if(action!=='complete')throw new Error('Unknown progress action.')
  if(!progress.visited.includes(task.id))throw new Error('Visit the page first.')
  return progress.completed.includes(task.id)?progress:{...progress,completed:[...progress.completed,task.id]}
}
