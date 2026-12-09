import {useEffect,useState,type CSSProperties} from 'react'
import {createPortal} from 'react-dom'
import {useLocation,useNavigate} from 'react-router-dom'
import {Armchair,ChevronRight} from 'lucide-react'
import {errorText,roomApi,roomPath,useNetworkRooms,type SeatOffer} from './client'
import './rooms.css'

export function SeatOffers(){
  const {directory,error,refresh}=useNetworkRooms()
  const navigate=useNavigate()
  const location=useLocation()
  const [now,setNow]=useState(Date.now)
  const [taking,setTaking]=useState<string|null>(null)
  const [notice,setNotice]=useState('')
  const offers=directory?.offers??[]
  const offset=directory?.clockOffset??0
  useEffect(()=>{
    if(!offers.length)return
    setNow(Date.now())
    const timer=window.setInterval(()=>setNow(Date.now()),200)
    return ()=>window.clearInterval(timer)
  },[offers.length])
  useEffect(()=>{
    if(!notice)return
    const timer=window.setTimeout(()=>setNotice(''),3500)
    return ()=>window.clearTimeout(timer)
  },[notice])
  const visible=(error?[]:offers).filter(item=>item.until>Math.max(now,Date.now())+offset&&location.pathname!==roomPath(item.id)&&!location.pathname.startsWith('/rooms/invite/'+item.id+'/')&&location.pathname!=='/rooms/invite/'+item.id).slice(0,2)
  async function accept(item:SeatOffer){
    if(taking)return
    setTaking(item.id)
    try{
      await roomApi('/'+item.id,{action:'acceptOffer',until:item.until})
      setNotice('')
      navigate(roomPath(item.id))
      void refresh()
    }catch(e){setNotice(errorText(e));void refresh()}
    finally{setTaking(null)}
  }
  return createPortal(<>
    <p className="invite-toast-announcer" role="status">{visible.map(item=>'Seat available at '+item.name).join(' · ')}</p>
    <div className="invite-toast-rack seat-offer-rack" aria-label="Seat offers">
      {visible.map((item,index)=>{
        const shift=Array.from(item.id).reduce((sum,c)=>sum+c.charCodeAt(0),0)%12
        return <section className="invite-toast" aria-label={'Seat offer for '+item.name} key={item.id+':'+item.until}
          style={{'--invite-x':shift+'px','--invite-y':shift%5+'px','--invite-layer':index} as CSSProperties}>
          <div className="invite-toast-heading"><span><Armchair size={14}/> Seat available</span></div>
          <div className="invite-toast-body"><Armchair size={25} aria-hidden="true"/><span className="invite-toast-copy"><b>{item.name}</b>
            <small>{Math.max(1,Math.ceil((item.until-now-offset)/1000))} s to accept</small></span>
            <button type="button" className="invite-toast-join" disabled={taking!==null} onClick={()=>void accept(item)}>Take seat <ChevronRight size={13}/></button>
          </div>
        </section>
      })}
    </div>
    {notice && <div className="seat-offer-note" role="status">{notice}</div>}
  </>,document.body)
}
