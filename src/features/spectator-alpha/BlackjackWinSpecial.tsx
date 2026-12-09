import {useEffect,useLayoutEffect,useRef,useState,type CSSProperties} from 'react'
import {isNatural,type BlackjackHand} from './blackjack'
import './blackjack-win-special.css'

const step=47
const maxDelay=188
const prelude=90
const displayTime=1540
const restoreAt=1240
const restoreTime=440
const resultReadTime=360


const winnerDelay=(winners:number)=>Math.min(maxDelay,Math.max(0,winners-1)*step)
export function useBlackjackSettlement(round:number|undefined,done:boolean){
  // Opening a finished table is not a new result. A new deal can settle
  // immediately, so it needn't have appeared as "in play" on this client.
  const seen=useRef(done?round:undefined)
  const [shown,setShown]=useState<number>()
  useEffect(()=>{
    if(!done||round===undefined){setShown(undefined);return}
    if(seen.current===round)return
    seen.current=round
    if(document.hidden)return
    const start=window.setTimeout(()=>{
      if(!document.hidden)setShown(round)
    },resultReadTime)
    const stop=window.setTimeout(()=>setShown(undefined),resultReadTime+prelude+maxDelay+restoreAt+restoreTime)
    return ()=>{window.clearTimeout(start);window.clearTimeout(stop)}
  },[round,done])
  return done&&shown!==undefined&&shown===round
}

const testLooks:Record<string,{name:string;mark:string}>={
  'goro-rey':{name:'Goro Rey',mark:'♠'},
  velvet:{name:'Velvet',mark:'♦'},
  milo:{name:'Milo',mark:'✦'},
}

type Lane={id:string;portrait?:string;blackjack:boolean;character?:string}

export function BlackjackWinLayer({lanes}:{lanes:(Lane|null)[]}){
  const node=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    const layer=node.current
    const stage=layer?.parentElement
    const dock=stage?.querySelector('.bj-live-dock,.bj-practice-dock')
    if(!stage||!layer||!dock)return
    const fit=()=>{
      const bottom=stage.getBoundingClientRect().bottom
      layer.style.setProperty('--bj-win-clearance',`${Math.max(0,bottom-dock.getBoundingClientRect().top)}px`)
    }
    fit()
    const observer=new ResizeObserver(fit)
    observer.observe(stage)
    observer.observe(dock)
    return ()=>observer.disconnect()
  },[])
  const winners=lanes.filter(Boolean).length
  if(!winners)return null
  const lastDelay=winnerDelay(winners)
  let order=0
  return <div ref={node} className="bj-win-layer" aria-hidden="true" style={{
    '--bj-win-lanes':lanes.length,'--bj-win-time':`${displayTime}ms`,
    '--bj-restore-delay':`${prelude+lastDelay+restoreAt}ms`,
    '--bj-restore-time':`${restoreTime}ms`
  } as CSSProperties}>
    <LightWave phase="intro"/>
    <LightWave phase="restore"/>
    <div className="bj-win-track" data-lanes={lanes.length}>
      {lanes.map((win,index)=>{
        if(!win)return null
        const look=win.character?testLooks[win.character]:undefined
        return <div className="bj-win-special" key={win.id} data-character={win.character} data-styled={!!look} style={{
        gridColumn:index+1,
        '--bj-win-lean':lanes.length===1?0:2*index/(lanes.length-1)-1,
        '--bj-win-delay':`${prelude+Math.min(maxDelay,order++*step)}ms`,
      } as CSSProperties}>
        <div className="bj-win-art">
          {win.portrait?<><img className="bj-win-wash" alt="" src={win.portrait}/><img className="bj-win-portrait" alt="" src={win.portrait}/></>:<span className="bj-win-symbol">♠</span>}
          {look&&<div className="bj-win-crest"><span>{look.mark}</span><small>{look.name}</small></div>}
          <div className="bj-win-type"><b>{win.blackjack?'21!':'РАЗДАЧА'}</b><small>{win.blackjack?'БЛЭКДЖЕК':'ВЫИГРАНА'}</small></div>
        </div>
        <span className="bj-win-rail bj-win-rail-left"/><span className="bj-win-rail bj-win-rail-right"/>
        <RailSparkSide side="left" lane={index}/><RailSparkSide side="right" lane={index}/>
      </div>})}
    </div>
  </div>
}


// Keep each side's scatter irregular, but stable across room updates.
function sparkRandom(seed:number){
  return ()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
}
function RailSparkSide({side,lane}:{side:'left'|'right';lane:number}){
  const random=sparkRandom((lane+1)*11719+(side==='left'?3841:9323))
  const between=(lo:number,hi:number)=>lo+random()*(hi-lo)
  return <span className={`bj-rail-sparks bj-rail-sparks--${side}`}>
    {Array.from({length:9},(_,i)=>{
      const height=i<6?'top':i<8?'middle':'bottom'
      const top=height==='top'?between(3,19):height==='middle'?between(35,62):between(72,88)
      const spread=height==='top'?(i===0?between(84,94):between(34,83)):height==='middle'?between(18,34):between(10,22)
      const fall=height==='top'?between(-13,31):height==='middle'?between(9,24):between(9,18)
      const time=height==='top'?between(265,505):between(415,680)
      const length=height==='top'?between(3,6.8):between(2,5.1)
      const angle=Math.atan2(fall,spread*.46)*180/Math.PI+between(-16,16)
      const bend=height==='top'?between(-6,7):between(-2,3)
      return <i key={i} className="bj-rail-particle" data-height={height} style={{
        top:`${top}%`,
        '--bj-particle-spread':`${spread}%`,'--bj-particle-fall':`${fall}px`,
        '--bj-particle-bend':`${bend}px`,
        '--bj-particle-angle':`${angle}deg`,'--bj-particle-length':`${length}px`,
        '--bj-particle-time':`${time}ms`,'--bj-particle-phase':`-${between(0,time)}ms`,
      } as CSSProperties}/>
    })}
  </span>
}

// A few uneven glints per whole wave, never a burst per winning seat.
const glints=[
  [115,199,-12,28,2.1], [292,156,-8,40,1.7], [476,143,3,33,2.5],
  [667,164,9,47,1.6], [856,197,17,34,2.1],
]

function LightWave({phase}:{phase:'intro'|'restore'}){
  return <svg className={`bj-win-pulse bj-win-pulse--${phase}`} viewBox="0 0 1000 260" preserveAspectRatio="none" focusable="false">
    <path d="M-50 237 Q500 10 1050 237" className="bj-win-pulse-glow" vectorEffect="non-scaling-stroke"/>
    <path d="M-50 237 Q500 10 1050 237" className="bj-win-pulse-edge" vectorEffect="non-scaling-stroke"/>
    {glints.map(([x,y,drift,lag,size])=><g key={x} transform={`translate(${x} ${y})`}>
      <path className="bj-win-glint" style={{
        '--bj-glint-x':`${drift}px`,'--bj-glint-lag':`${lag}px`,'--bj-glint-size':`${size}px`,
      } as CSSProperties} d="M0 -7L2 -1.5L5 0L2 1.5L0 7L-2 1.5L-5 0L-2 -1.5Z"
        vectorEffect="non-scaling-stroke"/>
    </g>)}
  </svg>
}


export function BlackjackPracticeSpecial({hand,round,name,character,portrait}:{
  hand?:BlackjackHand;round:number;name:string;character?:string;portrait:string
}){
  const show=useBlackjackSettlement(round,!!hand?.outcome)
  return show&&hand?.outcome==='player'
    ?<BlackjackWinLayer lanes={[{id:name,portrait,character,blackjack:isNatural(hand.player)}]}/>
    :null
}
