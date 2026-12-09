import {useState,type ReactNode} from 'react'
import {ArrowUpRight,Check,Frame,Search,X} from 'lucide-react'
import {Link} from 'react-router-dom'
import {useEquippedCharacter} from '../characters/EquippedCharacter'
import {getProfileFrame,profileFrames,type ProfileFrame} from './frameCatalog'
import {findShopItem,shopCatalog} from '../shop/catalog'
import {useWallet} from '../shop/Wallet'
import './profile-frames.css'

type FrameItem=ProfileFrame|Extract<(typeof shopCatalog)[number],{kind:'frame'}>
export function ownedFrames(owned:string[]=[]){
  return [...profileFrames,...shopCatalog.filter((item):item is Extract<(typeof shopCatalog)[number],{kind:'frame'}>=>item.kind==='frame'&&owned.includes(item.id))]
}
function useProfileFrame(){
  const {wallet,change}=useWallet()
  const item=findShopItem(wallet?.frame)
  const frame=getProfileFrame(wallet?.frame)??(item?.kind==='frame'&&wallet?.owned.includes(item.id)?item:null)
  return {frame,setFrame:(id:string|null)=>change({action:'frame',id})}
}

function FramedPortrait({src,alt,frame,className='',children}:{src:string;alt:string;frame:FrameItem|null;className?:string;children?:ReactNode}) {
  return <span className={`framed-portrait ${className}`} data-frame={frame?.id}>
    <img className="framed-portrait-base" src={src} alt={alt}/>
    {frame && <img className="framed-portrait-trim" src={frame.art} alt="" draggable={false}/>}
    {children}
  </span>
}

export function ProfilePortrait({src,name}:{src:string;name:string}) {
  const {frame}=useProfileFrame()
  return <FramedPortrait className="art-placeholder profile-avatar" src={src} frame={frame} alt={`${name} profile avatar`}>
    <Link className="profile-frame-shortcut" to="/inventory?tab=frames" aria-label="Change avatar frame" title={frame ? `Change avatar frame: ${frame.name}` : 'Change avatar frame'}>
      <Frame size={16} aria-hidden="true"/>
    </Link>
  </FramedPortrait>
}

export function FrameInventory({tabs}:{tabs:ReactNode}) {
  const {character}=useEquippedCharacter()
  const {frame,setFrame}=useProfileFrame()
  const [search,setSearch]=useState('')
  const {wallet}=useWallet()
  const [selected,setSelected]=useState<string|null>(null)
  const [error,setError]=useState(''),[busy,setBusy]=useState(false)
  const collection=ownedFrames(wallet?.owned)
  const terms=search.toLowerCase().trim().split(/\s+/).filter(Boolean)
  const filtered=collection.filter(item=>terms.every(term=>(item.name+' '+item.theme).toLowerCase().includes(term)))
  async function wear(id:string|null){setBusy(true);setError('');try{await setFrame(id)}catch(e){setError(e instanceof Error?e.message:'Could not equip frame.')}finally{setBusy(false)}}
  const preview=filtered.find(item=>item.id===(selected??frame?.id))??filtered[0]??null
  const alreadyEquipped=preview!==null && preview.id===frame?.id
  return <div className="reference-page inventory-reference-page frame-inventory">
    {tabs}
    <div className="frames-workspace">
      <section className="page-panel frames-catalog" aria-labelledby="frames-catalog-title">
        <header className="page-panel-head"><span id="frames-catalog-title" role="heading" aria-level={2}>Avatar Frames</span><span className="frames-owned">{collection.length} owned</span></header>
        <div className="frames-toolbar">
          <label className="search-control"><Search size={16} aria-hidden="true"/><input type="search" value={search} onChange={event=>setSearch(event.target.value)} aria-label="Search avatar frames" placeholder="Search frames…"/></label>
          <span className="frames-results" aria-live="polite">{filtered.length} {filtered.length===1?'frame':'frames'}</span>
        </div>
        <div className="frames-card-scroll" data-caze-scroll="">
          {filtered.length ? <div className="frames-card-list" role="group" aria-label="Available avatar frames">
            {filtered.map(item=><button type="button" className="frame-card" key={item.id} aria-pressed={preview?.id===item.id}
              onClick={()=>setSelected(item.id)}>
              <FramedPortrait className="frame-card-art" src={character.portrait} alt="" frame={item}/>
              <strong>{item.name}</strong>
              <small>{frame?.id===item.id?<><Check size={12} aria-hidden="true"/> Equipped</>:item.theme}</small>
            </button>)}
          </div> : <div className="frames-empty"><strong>No matching frames</strong><p>Try a different name or style.</p><button type="button" className="action-button soft" onClick={()=>setSearch('')}>Clear search</button></div>}
        </div>
        <footer className="frames-gallery-footer">
          <Frame size={14} aria-hidden="true"/>
          <span>Pick a frame to preview it. Equip it to show it on your profile.</span>
        </footer>
      </section>
      <section className="page-panel frames-preview" aria-labelledby="frames-preview-title">
        <header className="page-panel-head"><span id="frames-preview-title" role="heading" aria-level={2}>Profile Preview</span></header>
        <div className="frames-preview-body">
          <FramedPortrait className="frame-preview-art" src={character.portrait} alt={`${character.name} avatar preview`} frame={preview}/>
          <div className="frames-preview-copy">
            <h3>{preview?.name??'No frame selected'}</h3>
            <p>{preview?.description??'Choose a frame to try it on.'}</p>
            {error&&<p role="alert">{error}</p>}
            <span className="frame-equipped-status" role="status">{frame ? `Equipped: ${frame.name}` : 'No frame equipped'}</span>
          </div>
        </div>
        <div className="frames-preview-actions">
          <button type="button" className="action-button gold" disabled={!wallet || busy || !preview || alreadyEquipped}
            onClick={()=>{if(preview)void wear(preview.id)}}><Check size={15} aria-hidden="true"/>{alreadyEquipped?'Equipped':'Equip Frame'}</button>
          {frame && <button type="button" className="action-button soft" disabled={busy} onClick={()=>void wear(null)}><X size={15} aria-hidden="true"/>Remove Frame</button>}
          <Link className="action-button soft frame-view-profile" to="/profile">View Profile<ArrowUpRight size={14} aria-hidden="true"/></Link>
        </div>
      </section>
    </div>
  </div>
}
