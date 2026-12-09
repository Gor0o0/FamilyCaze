import {useEffect,useRef,useState,type ReactNode} from 'react'
import {Check,Coins,Frame,Image as ImageIcon,Search,ShoppingBag,X} from 'lucide-react'
import {Link} from 'react-router-dom'
import {formatCoins,shopCatalog,type ShopItem} from './catalog'
import {useWallet} from './Wallet'
import {useEquippedCharacter} from '../characters/EquippedCharacter'
import './shop.css'

function ProductArt({item}:{item:ShopItem}){
  const {character}=useEquippedCharacter()
  return <div className="store-art" data-kind={item.kind}>
    {item.kind==='frame'&&<img src={character.portrait} alt=""/>}
    <img src={item.art} alt="" draggable={false}/>
  </div>
}
function ProductGrid({items,selected,choose,owned}:{
  items:readonly ShopItem[];selected:string|null;choose:(item:ShopItem)=>void;owned:string[]
}){
  return <div className="store-grid">{items.map(item=><button type="button" className="store-card" key={item.id} aria-pressed={selected===item.id}
    onClick={()=>choose(item)}>
    <ProductArt item={item}/>
    <strong>{item.name}</strong>
    <small>{item.kind==='frame'?'Avatar frame':'Profile banner'}</small>
    <b>{owned.includes(item.id)?<><Check size={14}/> Owned</>:<><Coins size={14}/> {formatCoins(item.price)}</>}</b>
  </button>)}</div>
}
function Head({children}:{children:ReactNode}){
  return <header className="page-panel-head"><span role="heading" aria-level={2}>{children}</span></header>
}

export function CosmeticsShop({openDetails}:{openDetails:()=>void}){
  const {wallet,mode,change,refresh}=useWallet()
  const [filter,setFilter]=useState('All items'),[search,setSearch]=useState('')
  const [selected,setSelected]=useState(shopCatalog[0].id as string),[purchase,setPurchase]=useState<ShopItem|null>(null)
  const [notice,setNotice]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false)
  const tray=useRef<HTMLDivElement>(null),modal=useRef<HTMLDialogElement>(null)
  const items=shopCatalog.filter(item=>(filter==='All items'||filter===(item.kind==='frame'?'Frames':'Banners')||(filter==='Owned'&&!!wallet?.owned.includes(item.id)))&&
    (item.name+' '+item.theme).toLowerCase().includes(search.trim().toLowerCase()))
  const item=items.find(product=>product.id===selected)??items[0]
  const owned=wallet?.owned.includes(item?.id)??false
  const canBuy=!!item&&!owned&&wallet!==null&&wallet.coins>=item.price
  useEffect(()=>{
    const dialog=modal.current
    if(purchase&&dialog&&!dialog.open)dialog.showModal()
  },[purchase])
  function choose(product:ShopItem){
    setSelected(product.id);setError('');setNotice('')
    if(!tray.current?.getClientRects().length){
      openDetails()
      requestAnimationFrame(()=>tray.current?.focus())
    }
  }
  async function buy(){
    if(!purchase||busy)return
    setBusy(true);setError('')
    try{
      await change({action:'buy',id:purchase.id})
      setNotice(purchase.name+' added to your inventory.')
      setPurchase(null)
    }catch(e){setError(e instanceof Error?e.message:'Could not complete the purchase.')}
    finally{setBusy(false)}
  }
  return <div className="reference-page shop-reference-page cosmetics-shop">
    <div className="store-workspace">
      <div className="store-main">
        <header className="store-cover">
          <div><small>CAZE.EXE / COSMETICS</small><h1>Shop</h1><p>Give your profile its own look.</p></div>
          <div className="store-wallet"><Coins size={19}/><span>Game coins<strong>{wallet?formatCoins(wallet.coins):'—'}</strong></span></div>
        </header>
        <div className="store-tools">
          <div className="page-tabs" role="group" aria-label="Shop categories">{['All items','Frames','Banners','Owned'].map(tab=>
            <button type="button" key={tab} aria-pressed={filter===tab} className={filter===tab?'selected':''} onClick={()=>{setFilter(tab);setNotice('')}}>{tab}</button>)}</div>
          <label className="search-control"><Search size={16}/><input type="search" aria-label="Search shop" placeholder="Search…" value={search} onChange={e=>setSearch(e.target.value)}/></label>
        </div>
        <section className="page-panel store-catalog"><Head><ShoppingBag size={16}/> Cosmetics catalog</Head>
          <div className="store-scroll" data-caze-scroll="">
            {items.length?<ProductGrid items={items} selected={item?.id??null} choose={choose} owned={wallet?.owned??[]}/>:
              <div className="store-empty"><p>{filter==='Owned'&&!search?'Your purchases will appear here.':'No cosmetics match your search.'}</p>{search?<button type="button" className="action-button soft" onClick={()=>setSearch('')}>Clear search</button>:<button type="button" className="action-button soft" onClick={()=>setFilter('All items')}>Browse cosmetics</button>}</div>}
          </div>
          <footer className="store-foot"><span>Cosmetics only · virtual coins · no real payments</span><Link to="/inventory?tab=frames">Open inventory</Link></footer>
        </section>
      </div>
      <section className="page-panel store-detail"><Head>Item preview</Head>
        <div className="store-detail-scroll" data-caze-scroll="" ref={tray} tabIndex={-1}>
          {item?<><ProductArt item={item}/><span className="store-kicker">{item.kind==='frame'?<Frame size={15}/>:<ImageIcon size={15}/>} {item.theme} · {item.kind==='frame'?'Avatar frame':'Profile banner'}</span><h2>{item.name}</h2><p>{item.description}</p></>:<p>Choose an item from the catalog.</p>}
        </div>
        <footer className="store-detail-actions">
          <div role="status">{notice}</div>
          {mode==='unavailable'?<button className="action-button soft" type="button" onClick={()=>void refresh()}>Retry wallet</button>:item&&(owned?
            <Link className="action-button soft" to={'/inventory?tab='+(item.kind==='frame'?'frames':'banners')}>View in inventory <Check size={15}/></Link>:
            <button type="button" className="action-button gold" disabled={!canBuy||busy} onClick={()=>{setError('');setPurchase(item)}}>
              <Coins size={17}/> {wallet&&wallet.coins<item.price?'Not enough coins':'Buy for '+formatCoins(item.price)}
            </button>)}
        </footer>
      </section>
    </div>
    {purchase&&<dialog ref={modal} className="store-confirm" aria-labelledby="purchase-title"
      onCancel={e=>{e.preventDefault();if(!busy)setPurchase(null)}} onClick={e=>{if(e.target===e.currentTarget&&!busy)setPurchase(null)}}>
      <div className="store-confirm-body">
        <header className="page-panel-head"><h2 id="purchase-title">Confirm purchase</h2><button className="store-close" aria-label="Close confirmation" type="button" disabled={busy} onClick={()=>setPurchase(null)}><X size={17}/></button></header>
        <div className="store-confirm-copy"><strong>{purchase.name}</strong><p>Spend {formatCoins(purchase.price)} game coins?</p>{wallet&&wallet.coins>=purchase.price&&<small>Balance after purchase: {formatCoins(wallet.coins-purchase.price)}</small>}{error&&<p role="alert">{error}</p>}</div>
        <div className="store-confirm-actions"><button type="button" className="action-button soft" autoFocus disabled={busy} onClick={()=>setPurchase(null)}>Cancel</button><button type="button" className="action-button gold" disabled={busy} onClick={()=>void buy()}>{busy?'Buying…':'Confirm purchase'}</button></div>
      </div>
    </dialog>}
  </div>
}

export function BannerInventory({tabs}:{tabs:ReactNode}){
  const {wallet,change}=useWallet()
  const items=shopCatalog.filter(item=>item.kind==='banner'&&wallet?.owned.includes(item.id))
  const [selected,setSelected]=useState<string|null>(null)
  const [busy,setBusy]=useState(false),[error,setError]=useState('')
  const item=items.find(i=>i.id===(selected??wallet?.banner))??items[0]
  const equipped=item?.id===wallet?.banner
  async function wear(id:string|null){
    setBusy(true);setError('')
    try{await change({action:'banner',id})}catch(e){setError(e instanceof Error?e.message:'Could not equip banner.')}finally{setBusy(false)}
  }
  return <div className="reference-page inventory-reference-page banner-inventory">
    {tabs}
    <section className="page-panel store-catalog"><Head><ImageIcon size={17}/> Profile Banners</Head>
      <div className="store-scroll" data-caze-scroll="">
        {items.length?<ProductGrid items={items} selected={item.id} choose={i=>setSelected(i.id)} owned={wallet?.owned??[]}/>:
          <div className="store-empty"><p>{wallet?'No banners yet.':'Loading your inventory…'}</p><Link className="action-button gold" to="/shop">Visit shop</Link></div>}
      </div>
      {item&&<footer className="store-foot banner-actions">
        <div role="status">{error|| (wallet?.banner===item.id?item.name+' equipped':'Preview: '+item.name)}</div>
        <button type="button" className="action-button gold" disabled={equipped||busy} onClick={()=>void wear(item.id)}>{equipped?'Equipped':'Equip banner'}</button>
        {wallet?.banner&&<button type="button" className="action-button soft" disabled={busy} onClick={()=>void wear(null)}>Remove banner</button>}
        <Link className="action-button soft" to="/profile">View profile</Link>
      </footer>}
    </section>
  </div>
}
