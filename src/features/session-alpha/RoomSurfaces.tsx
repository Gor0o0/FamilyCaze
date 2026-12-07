import './room-surfaces.css'

type SurfaceId = 'slots' | 'blackjack' | 'roulette' | 'dice' | 'wheel-of-fortune' | 'crash' | 'mines'

const titles: Record<SurfaceId, string> = {
  slots: 'Slots: three reels',
  blackjack: 'Blackjack: dealer and player cards',
  roulette: 'Roulette: wheel and number grid',
  dice: 'Dice: two dice on a velvet tray',
  'wheel-of-fortune': 'Wheel of Fortune: eight colored segments',
  crash: 'Crash: sample flight path',
  mines: 'Mines: sample tile grid',
}

function Slots() {
  return <>
    <path d="M43 40Q43 24 61 24h198q18 0 18 16v77H43Z" className="rs-trim"/>
    <path d="M51 40h218v66H51Z" className="rs-panel"/>
    <text className="rs-display" x="160" y="21">LUCKY REELS</text>
    {[['★', 88], ['7', 160], ['♥', 232]].map(([symbol, x]) => <g key={symbol} transform={'translate(' + x + ' 0)'}>
      <rect x="-29" y="49" width="58" height="48" rx="5" className="rs-paper"/>
      <path d="M-25 73h50" className="rs-dash"/>
      <text x="0" y="85" className="rs-symbol">{symbol}</text>
    </g>)}
    <path d="M279 87h14V52" className="rs-line"/><circle cx="293" cy="48" r="7" className="rs-accent"/>
    <path d="M54 111h212" className="rs-dash"/>
    <text className="rs-caption" x="160" y="133">THREE REELS · ROOM DEMO</text>
  </>
}

function Blackjack() {
  const opening = [['A♠', 130], ['◆', 166]] as const
  const hand = [['K♣', 130], ['8♥', 166]] as const
  return <>
    <ellipse cx="160" cy="73" rx="145" ry="62" className="rs-trim"/>
    <ellipse cx="160" cy="73" rx="133" ry="52" className="rs-panel"/>
    <path d="M47 75h226" className="rs-dash"/>
    <text className="rs-caption" x="75" y="51">DEALER</text>
    <text className="rs-caption" x="75" y="102">YOUR HAND</text>
    {opening.map(([value, x], i) => <g key={value} transform={'translate(' + x + ' 28)'}>
      <rect width="29" height="35" rx="4" className={i ? 'rs-accent' : 'rs-paper'}/>
      <text x="14.5" y="23" className="rs-card">{value}</text>
    </g>)}
    {hand.map(([value, x], i) => <g key={value} transform={'translate(' + x + ' 84)'}>
      <rect width="29" height="35" rx="4" className="rs-paper"/>
      <text x="14.5" y="23" className={i ? 'rs-card rs-red' : 'rs-card'}>{value}</text>
    </g>)}
    <rect x="219" y="85" width="38" height="31" rx="12" className="rs-trim"/>
    <text className="rs-small-paper" x="238" y="105">18</text>
  </>
}

const sectorColors = ['rs-slice-gold', 'rs-slice-purple', 'rs-slice-rose', 'rs-slice-teal'] as const
function Segments({cx, cy, r, count, labels, selected}: {cx:number; cy:number; r:number; count:number; labels?:readonly string[]; selected?:number}) {
  const p = (angle:number, distance:number) => [cx + Math.cos(angle) * distance, cy + Math.sin(angle) * distance] as const
  return Array.from({length: count}, (_, i) => {
    const start = (i / count) * 2 * Math.PI - Math.PI / 2
    const end = ((i + 1) / count) * 2 * Math.PI - Math.PI / 2
    const [x0, y0] = p(start, r)
    const [x1, y1] = p(end, r)
    const [tx, ty] = p((start + end) / 2, r * .71)
    return <g key={i} data-selected={selected === i || undefined}>
      <path d={`M${cx} ${cy}L${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}Z`} className={sectorColors[i % sectorColors.length]}/>
      {labels && <text x={tx} y={ty+3} className="rs-wheel-label">{labels[i]}</text>}
    </g>
  })
}

function Roulette() {
  return <>
    <circle cx="76" cy="71" r="57" className="rs-trim"/>
    <Segments cx={76} cy={71} r={50} count={16}/>
    <circle cx="76" cy="71" r="25" className="rs-panel"/><circle cx="76" cy="71" r="8" className="rs-accent"/>
    <circle cx="95" cy="36" r="4" className="rs-paper"/>
    <text className="rs-display" x="220" y="29">ROULETTE</text>
    <rect x="145" y="38" width="153" height="77" rx="5" className="rs-trim"/>
    <rect x="151" y="45" width="22" height="63" rx="4" className="rs-slice-teal"/>
    <text className="rs-small-paper" x="162" y="81">0</text>
    {[3, 6, 9, 12, 2, 5, 8, 11, 1, 4, 7, 10].map((n, i) => {
      const x = 176 + (i % 4) * 29, y = 45 + Math.floor(i / 4) * 21
      return <g key={n}>
        <rect x={x} y={y} width="27" height="19" rx="2" className={i % 2 !== Math.floor(i/4) % 2 ? 'rs-slice-rose' : 'rs-slice-purple'}/>
        <text className="rs-small-paper" x={x + 13.5} y={y + 13}>{n}</text>
      </g>
    })}
  </>
}

const positions = [[8,8],[41,8],[8,41],[41,41],[24.5,24.5]] as const
function Dice() {
  return <>
    <rect x="30" y="14" width="260" height="112" rx="25" className="rs-trim"/>
    <rect x="40" y="24" width="240" height="92" rx="20" className="rs-panel"/>
    <path d="M63 70h194" className="rs-dash"/>
    <text className="rs-caption" x="65" y="43">DICE</text>
    <text className="rs-caption" x="250" y="103">DEMO ROLL</text>
    {[[96, -12, 4], [177, 14, 5]].map(([x, rotate, dots]) => <g key={dots} transform={`translate(${x} 44) rotate(${rotate} 24 24)`}>
      <rect x="1" y="4" width="49" height="49" rx="9" className="rs-accent"/>
      <rect width="49" height="49" rx="9" className="rs-paper"/>
      {positions.slice(0,dots).map(([px,py]) => <circle key={px + ',' + py} cx={px} cy={py} r="3.3" className="rs-pip"/>)}
    </g>)}
  </>
}

export const wheelMarks = ['★','7','◆','3','♥','5','♦','2'] as const

function Wheel({selected, turns=0}: {selected?:number;turns?:number}) {
  const angle = selected === undefined ? 0 : turns * 360 - (selected + .5) * 360 / wheelMarks.length
  return <>
    <path d="M56 96Q27 70 56 43M264 96Q293 70 264 43" className="rs-line"/>
    <text className="rs-caption" x="65" y="73">FORTUNE</text>
    <text className="rs-caption" x="254" y="73">WHEEL</text>
    <circle cx="160" cy="73" r="61" className="rs-trim"/>
    <g className="rs-wheel-disc" style={{transform:`rotate(${angle}deg)`}}>
      <Segments cx={160} cy={73} r={55} count={wheelMarks.length} labels={wheelMarks} selected={selected}/>
    </g>
    <circle cx="160" cy="73" r="15" className="rs-panel"/>
    <text className="rs-wheel-label" x="160" y="77">★</text>
    <path d="M152 9h16l-8 15Z" className="rs-paper"/>
  </>
}

function Crash() {
  return <>
    <rect x="24" y="17" width="272" height="107" rx="9" className="rs-trim"/>
    <path d="M37 99h247M37 79h247M37 59h247M37 39h247M72 30v79m42-79v79m42-79v79m42-79v79m42-79v79" className="rs-dash"/>
    <path d="M37 109C85 108 121 103 154 94C185 85 213 68 247 37L247 109Z" className="rs-crash-fill"/>
    <path d="M37 109C85 108 121 103 154 94C185 85 213 68 247 37" className="rs-line"/>
    <path d="m248 39-2-9 12-9-3 15-7 3Zm-1 0-5 5 1-7Z" className="rs-accent"/>
    <text className="rs-display" x="97" y="48">FLIGHT CHECK</text>
    <text className="rs-caption" x="99" y="65">SAMPLE TRAJECTORY</text>
  </>
}

function Mines() {
  return <>
    <text className="rs-display" x="77" y="61">MINES</text>
    <text className="rs-caption" x="77" y="82">TILE PREVIEW</text>
    <rect x="128" y="13" width="154" height="115" rx="9" className="rs-trim"/>
    {Array.from({length: 20}, (_, i) => {
      const x = 134 + i % 5 * 29, y = 18 + Math.floor(i / 5) * 27
      const uncovered = [2,6,9,13,16].includes(i), mine = i === 9
      return <g key={i}>
        <rect width="25" height="23" x={x} y={y} rx="4" className={uncovered ? 'rs-paper' : 'rs-panel'}/>
        <text x={x + 12.5} y={y + 16} className={uncovered ? (mine ? 'rs-card rs-red' : 'rs-card') : 'rs-wheel-label'}>
          {uncovered ? (mine ? '✸' : '◆') : '·'}
        </text>
      </g>
    })}
  </>
}

const artwork = {slots: Slots, blackjack: Blackjack, roulette: Roulette, dice: Dice, 'wheel-of-fortune': Wheel, crash: Crash, mines: Mines}

export function RoomSurface({id, mini=false, selected, turns}: {id: SurfaceId; mini?: boolean; selected?:number; turns?:number}) {
  const Art = artwork[id]
  return <svg className="room-surface" data-surface={id} data-mini={mini} viewBox="0 0 320 140" preserveAspectRatio="xMidYMid meet"
    role={mini ? undefined : 'img'} aria-label={mini ? undefined : titles[id]} aria-hidden={mini || undefined} focusable="false">
    <Art selected={selected} turns={turns}/>
  </svg>
}
