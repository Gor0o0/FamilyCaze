import {Rocket} from 'lucide-react'
import {rouletteColor} from './practiceRules'

const wheel=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26]
const wheelColors={green:'#438576',red:'#a54a65',black:'#2b2940'}
function point(angle:number,r:number) {
  return `${110+Math.sin(angle)*r},${68-Math.cos(angle)*r}`
}
export function RouletteBoard({number,round}:{number?:number;round:number}) {
  const size=2*Math.PI/wheel.length
  const stop=number===undefined?undefined:wheel.indexOf(number)
  return <svg className="timed-roulette-art" viewBox="0 0 220 140" aria-hidden="true">
    <circle cx="110" cy="68" r="63" fill="#53364d" stroke="#f0be82" strokeWidth="2"/>
    <g key={round} className={stop===undefined?'timed-roulette-spin':undefined}
      transform={stop===undefined?undefined:`rotate(${-(stop+.5)*360/wheel.length} 110 68)`}>
      {wheel.map((slot,i)=>{
        const start=i*size,end=(i+1)*size
        return <path key={slot} fill={wheelColors[rouletteColor(slot)]} stroke="#e8ad77" strokeWidth=".55"
          d={`M110 68L${point(start,60)}A60 60 0 0 1 ${point(end,60)}Z`}/>
      })}
      <circle cx="110" cy="68" r="45" fill="#38243d" stroke="#e1ae80" strokeWidth="1.5"/>
      <circle cx="110" cy="68" r="36" fill="#53364d" stroke="#c6788e"/>
    </g>
    <path d="M104 3h12l-6 10Z" fill="#ffe4a0"/>
    <text x="110" y="77" textAnchor="middle" fill="#fff1cd" fontSize="25" fontWeight="bold">{number ?? '◇'}</text>
  </svg>
}

export function CrashBoard({multiplier,crashed}:{multiplier:number;crashed:boolean}) {
  const progress=Math.min(1,Math.log(multiplier)/Math.log(6.1))
  const points=Array.from({length:25},(_,i)=>{
    const t=i/24*progress
    return [21+t*202,107-6*t-77*t*t] as const
  })
  const last=points.at(-1)!
  return <svg className="timed-crash-art" viewBox="0 0 244 124" aria-hidden="true">
    <rect x="1" y="1" width="242" height="122" rx="8" fill="#281d39" stroke="#ad729a"/>
    <path d="M21 25v82h202M21 86h202M21 65h202M21 44h202M62 25v82M102 25v82M142 25v82M182 25v82M223 25v82" stroke="#c78bb445" fill="none"/>
    <polygon points={`${points.map(p=>p.join(',')).join(' ')} ${last[0]},107 21,107`} fill={crashed?'#ad536a33':'#e7b6662e'}/>
    <polyline points={points.map(p=>p.join(',')).join(' ')} fill="none" stroke={crashed?'#ef869f':'#ffd691'} strokeWidth="2.5"/>
    {crashed?<circle cx={last[0]} cy={last[1]} r="4" fill="#ffb6bd"/>:<g transform={`translate(${last[0]-6} ${last[1]-10})`}><Rocket size={13} color="#ffe7bc"/></g>}
  </svg>
}
