import {createContext,useContext,useEffect,useState,type ReactNode} from 'react'
import {ArrowUpRight,Check,Frame,Search,X} from 'lucide-react'
import {Link} from 'react-router-dom'
import {useEquippedCharacter} from '../characters/EquippedCharacter'
import {findProfileFrames,getProfileFrame,profileFrameStorageKey,profileFrames,type ProfileFrame,type ProfileFrameId} from './frameCatalog'
import './profile-frames.css'

function loadFrame() {
  try {return getProfileFrame(window.localStorage.getItem(profileFrameStorageKey))}
  catch {return null}
}

const FrameContext=createContext<{frame:ProfileFrame|null;setFrame:(id:ProfileFrameId|null)=>void}|null>(null)

export function ProfileFrameProvider({children}:{children:ReactNode}) {
  const [frame,setCurrent]=useState(loadFrame)
  useEffect(()=>{
    function sync(event:StorageEvent) {
      if(event.key===profileFrameStorageKey || event.key===null) setCurrent(loadFrame())
    }
    window.addEventListener('storage',sync)
    return ()=>window.removeEventListener('storage',sync)
  },[])
  function setFrame(id:ProfileFrameId|null) {
    const next=getProfileFrame(id)
    setCurrent(next)
    try {
      if(next) window.localStorage.setItem(profileFrameStorageKey,next.id)
      else window.localStorage.removeItem(profileFrameStorageKey)
    } catch { /* The frame remains usable for the current visit. */ }
  }
  return <FrameContext.Provider value={{frame,setFrame}}>{children}</FrameContext.Provider>
}

function useProfileFrame() {
  const state=useContext(FrameContext)
  if(!state) throw new Error('ProfileFrameProvider is required')
  return state
}

function FramedPortrait({src,alt,frame,className='',children}:{src:string;alt:string;frame:ProfileFrame|null;className?:string;children?:ReactNode}) {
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
  const [selected,setSelected]=useState<ProfileFrameId>(frame?.id??profileFrames[0].id)
  const filtered=findProfileFrames(search)
  const preview=filtered.find(item=>item.id===selected)??filtered[0]??null
  const alreadyEquipped=preview!==null && preview.id===frame?.id
  return <div className="reference-page inventory-reference-page frame-inventory">
    {tabs}
    <div className="frames-workspace">
      <section className="page-panel frames-catalog" aria-labelledby="frames-catalog-title">
        <header className="page-panel-head"><span id="frames-catalog-title" role="heading" aria-level={2}>Avatar Frames</span><span className="frames-owned">{profileFrames.length} owned</span></header>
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
            <span className="frame-equipped-status" role="status">{frame ? `Equipped: ${frame.name}` : 'No frame equipped'}</span>
          </div>
        </div>
        <div className="frames-preview-actions">
          <button type="button" className="action-button gold" disabled={!preview || alreadyEquipped}
            onClick={()=>{if(preview)setFrame(preview.id)}}><Check size={15} aria-hidden="true"/>{alreadyEquipped?'Equipped':'Equip Frame'}</button>
          {frame && <button type="button" className="action-button soft" onClick={()=>setFrame(null)}><X size={15} aria-hidden="true"/>Remove Frame</button>}
          <Link className="action-button soft frame-view-profile" to="/profile">View Profile<ArrowUpRight size={14} aria-hidden="true"/></Link>
        </div>
      </section>
    </div>
  </div>
}
