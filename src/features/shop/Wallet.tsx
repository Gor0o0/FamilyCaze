import {createContext,useCallback,useContext,useEffect,useRef,useState,type ReactNode} from 'react'
import {emptyWallet,findShopItem,starterCoins,type ShopAction,type Wallet} from './catalog'
import {getProfileFrame,profileFrameStorageKey} from '../profile-frames/frameCatalog'

const localKey='caze-cosmetics-shop-v1'
function readLocal():Wallet {
  const initial=emptyWallet()
  try{
    const local=localStorage.getItem(localKey)
    if(!local)return {...initial,frame:getProfileFrame(localStorage.getItem(profileFrameStorageKey))?.id??null}
    const data=JSON.parse(local) as Wallet
    const owned=Array.isArray(data.owned)?[...new Set(data.owned)].filter(id=>findShopItem(id)):[]
    const ownedKind=(id:string|null,kind:string)=>id&&owned.includes(id)&&findShopItem(id)?.kind===kind?id:null
    return {coins:starterCoins-owned.reduce((sum,id)=>sum+(findShopItem(id)?.price??0),0),owned,
      frame:getProfileFrame(data.frame)?.id??ownedKind(data.frame,'frame'),banner:ownedKind(data.banner,'banner')}
  }catch{return initial}
}
type Model={wallet:Wallet|null;mode:'loading'|'account'|'local'|'unavailable';change:(operation:ShopAction)=>Promise<void>;refresh:()=>Promise<void>}
const Context=createContext<Model|null>(null)

export function WalletProvider({children}:{children:ReactNode}){
  const [wallet,setWallet]=useState<Wallet|null>(null)
  const [mode,setMode]=useState<Model['mode']>('loading')
  const activeMode=useRef<Model['mode']>('loading')
  const pending=useRef(false),ticket=useRef(0)
  const refresh=useCallback(async()=>{
    if(pending.current)return
    if(activeMode.current==='local'){setWallet(readLocal());return}
    const request=++ticket.current
    try{
      const response=await fetch('/api/shop',{cache:'no-store',headers:{Accept:'application/json'}})
      if(request!==ticket.current)return
      if(activeMode.current==='loading'&&response.ok&&response.headers.get('content-type')?.includes('text/html')){
        activeMode.current='local';setMode('local');setWallet(readLocal());return
      }
      if(!response.ok)throw new Error('Shop cannot be loaded.')
      const data=await response.json() as Wallet
      if(request===ticket.current){activeMode.current='account';setMode('account');setWallet(data)}
    }catch{
      if(request===ticket.current&&activeMode.current==='loading')setMode('unavailable')
    }
  },[])
  useEffect(()=>{
    void refresh()
    const onStorage=(e:StorageEvent)=>{if(e.key===localKey||e.key===profileFrameStorageKey||e.key===null)void refresh()}
    const onFocus=()=>void refresh()
    window.addEventListener('focus',onFocus);window.addEventListener('storage',onStorage)
    return ()=>{window.removeEventListener('focus',onFocus);window.removeEventListener('storage',onStorage)}
  },[refresh])
  async function change(operation:ShopAction){
    if(pending.current)throw new Error('One change is already in progress.')
    if(activeMode.current!=='account'&&activeMode.current!=='local')throw new Error('Shop is still unavailable.')
    pending.current=true;const request=++ticket.current
    try{
      if(activeMode.current==='local'){
        const commit=()=>{
          const next=readLocal(),item=findShopItem(operation.id)
          if(operation.action==='buy'){
            if(!item)throw new Error('This item is unavailable.')
            if(!next.owned.includes(item.id)){
              if(next.coins<item.price)throw new Error('Not enough coins.')
              next.owned.push(item.id);next.coins-=item.price
            }
          }else{
            if(operation.id!==null&&!(operation.action==='frame'&&getProfileFrame(operation.id))&&!(item?.kind===operation.action&&next.owned.includes(item.id)))throw new Error('This item is not in your inventory.')
            next[operation.action]=operation.id
          }
          try{localStorage.setItem(localKey,JSON.stringify(next))}
          catch{throw new Error('The browser could not save your inventory.')}
          setWallet(next)
        }
        if(navigator.locks)await navigator.locks.request(localKey,commit)
        else commit()
        return
      }
      const response=await fetch('/api/shop',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(operation)})
      const data=await response.json()
      if(response.ok){if(request===ticket.current)setWallet(data as Wallet);return}
      if(data.wallet&&request===ticket.current)setWallet(data.wallet as Wallet)
      throw new Error(typeof data.error==='string'?data.error:'Could not save your change.')
    }finally{pending.current=false}
  }
  return <Context.Provider value={{wallet,mode,change,refresh}}>{children}</Context.Provider>
}
export function useWallet(){
  const model=useContext(Context)
  if(!model)throw new Error('WalletProvider is required')
  return model
}
