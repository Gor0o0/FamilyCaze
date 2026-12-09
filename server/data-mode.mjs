import {accessSync,constants,mkdirSync,readFileSync,realpathSync} from 'node:fs'
import {isAbsolute,join,relative,sep} from 'node:path'
import {roomStateDirectory} from './store.mjs'

const unescapeMountField=value=>value.replace(/\\([0-7]{3})/g,(_,n)=>String.fromCharCode(parseInt(n,8)))
export function mountedStorage(path,mountinfo){
  return mountinfo.split('\n').some(line=>{
    const i=line.indexOf(' - ')
    if(i<0)return false
    const fields=line.slice(0,i).split(' ')
    const type=line.slice(i+3).split(' ')[0]
    return !!fields[4]&&unescapeMountField(fields[4])===path
      &&fields[5]?.split(',').includes('rw')
      &&!['overlay','tmpfs','ramfs','rootfs'].includes(type)
  })
}
function isInside(parent,path){
  const remainder=relative(parent,path)
  return remainder!=='' && remainder!=='..'&&!remainder.startsWith('..'+sep)&&!isAbsolute(remainder)
}

export function resolveDataStorage({env=process.env,hosted=env.RENDER==='true'}={}){
  const mode=env.CAZE_DATA_MODE??(hosted?'':'local')
  if(!(hosted?['temporary','persistent']:['local','temporary','persistent']).includes(mode))
    throw new Error('Set CAZE_DATA_MODE=temporary for disposable testing or persistent for mounted storage')
  if(mode==='local')return {mode,path:roomStateDirectory(env.ROOM_STATE_DIR)}
  if(mode==='temporary')return {mode,path:roomStateDirectory(env.ROOM_STATE_DIR??'/tmp/caze-alpha')}
  const path=env.ROOM_STATE_DIR??'/var/data/caze'
  const requested=env.CAZE_DATA_MOUNT??'/var/data'
  let mount
  try{
    if(!isAbsolute(requested)||!isAbsolute(path))throw new Error()
    mount=realpathSync(requested)
    if(mount==='/'||!isInside(mount,path)||!mountedStorage(mount,readFileSync('/proc/self/mountinfo','utf8')))throw new Error()
    accessSync(mount,constants.W_OK)
  }catch{throw new Error('Persistent storage is not mounted or writable; refusing to create temporary accounts')}
  mkdirSync(path,{recursive:true,mode:0o700})
  if(!isInside(mount,realpathSync(path)))throw new Error('ROOM_STATE_DIR must stay inside the mounted disk')
  accessSync(path,constants.W_OK)
  return {mode,path}
}
