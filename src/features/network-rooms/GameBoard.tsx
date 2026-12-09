import {useState} from 'react'
import {pokerBotCharacters,pokerBotLevels} from '../spectator-alpha/pokerRoom'
import {RoomSurface,wheelMarks} from '../session-alpha/RoomSurfaces'
import {RouletteBoard,CrashBoard} from '../spectator-alpha/TimedPracticeBoard'
import {diceLabels,rouletteColor,wheelPoints} from '../spectator-alpha/practiceRules'
import {mahjongReady,tileFace} from '../spectator-alpha/mahjongRules'
import {gameLabels,isTable} from './games'
import type {RoomView} from './client'
import {ReactionFlights} from './ReactionFlights'
import {displayPrediction,roulettePredictions,wheelPredictions} from './sessionScoring'

import {GameSpecial,gameSpecialArt,useGameSpecial} from '../spectator-alpha/GameSpecial'
import {soloSpecial,mahjongSpecial,timedSpecial} from '../spectator-alpha/gameSpecialEvents'

export function GameBoard({room,play,busy}:{room:RoomView;play:(body:object)=>void;busy:boolean}){
  const [dice,setDice]=useState('over'),[color,setColor]=useState('red')
  const [number,setNumber]=useState(7),[target,setTarget]=useState('manual')
  const [wheel,setWheel]=useState('high'),[hold,setHold]=useState<number[]>([])
  const chooseHold=(i:number)=>setHold(previous=>previous.includes(i)?previous.filter(n=>n!==i):previous.length<2?[...previous,i]:previous)
  const s=room.state, game=room.game, owner=room.role==='owner', member=room.role!=='visitor'
  const act=(name:string,body:object,disabled=false)=><button type="button" className="spect-primary" disabled={busy||disabled} onClick={()=>play(body)}>{name}</button>
  const cards=(values:string[],name:string)=><div className="spect-cards" aria-label={name}>{values.map((c,i)=><span key={i} data-red={/[♥♦]/.test(c)}>{c}</span>)}</div>
  const cue=s && 'score' in s ? !s.pending&&s.round>0?soloSpecial({...s,id:s.kind,dicePick:s.pick,safeCells:22}):null :
    s && 'seconds' in s && s.round>0 ? timedSpecial(s.kind,s.round,s.done,s.slot??-1,s.landing) :
    s?.kind==='mahjong' ? mahjongSpecial(s.round,!s.done && mahjongReady(s.ownTiles,s.ownMelds)) :
    s?.kind==='blackjack' && s.done && s.ownCards.length===2 && s.ownCards.some(c=>c.startsWith('A')) &&
    s.ownCards.some(c=>/^(10|J|Q|K)/.test(c)) && s.outcomes.some(r=>r.name===room.seats[room.seat]?.name && r.outcome==='player')
      ? {key:String(s.round),title:'БЛЭКДЖЕК!',detail:'21 с первых двух карт'} : null
  const special=useGameSpecial(room.id,cue,gameSpecialArt(game==='poker'?'blackjack':game),member)
  const myTurn=s && 'turn' in s && s.turn===room.seat
  const participants=room.seats.map((p,i)=><span className="spect-tag" key={i}>{p?.botLevel&&<img className="network-bot-avatar" src={pokerBotCharacters.find(c=>c.id===p.character)?.portrait} alt=""/>}{p?.name??'Open seat'}{p?.botLevel?' · '+pokerBotLevels.find(l=>l.id===p.botLevel)?.label:p?.ready?' ✓':''}</span>)
  return <section className={'spect-stage spect-'+game+' network-game-board'} aria-label={gameLabels[game]+' board'}>
    <div className="spect-stage-top"><strong className="spect-tag">{gameLabels[game]}{s?' · '+s.round:''}</strong><span className="spect-tag">{room.watchers} watching</span></div>
    {isTable(game) && <div className="network-roster">{participants}</div>}
    {!s && <p>Waiting for players.</p>}
    {s?.kind==='blackjack' && <div className="network-board-body"><strong>Dealer</strong>{cards(s.dealer,'Dealer cards')}
      {!!s.ownCards.length && <><strong>Your hand</strong>{cards(s.ownCards,'Your blackjack hand')}</>}
      {myTurn && <div className="network-game-decisions">{act('Hit',{kind:'hit'})} {act('Stand',{kind:'stand'})}{s.canDouble&&act('Double',{kind:'double'})}</div>}
      {s.done && s.outcomes.map(r=><p key={r.name}>{r.name} · {r.outcome==='draw'?'Draw':r.outcome==='player'?'Won':'Dealer wins'}</p>)}
    </div>}
    {s?.kind==='mahjong' && <div className="mj-table"><div className="mj-discards">{s.discards.map((pile,seat)=><section key={seat}><h3>{room.seats[seat]?.name??'Seat '+(seat+1)}</h3><div>{pile.slice(-6).map((tile,i)=><span className="mj-tile" key={i}>{tileFace(tile).rank}{tileFace(tile).mark}</span>)}</div></section>)}</div>
      <small>Wall · {s.wallCount}</small><div className="mj-rack"><div>{s.ownTiles.map((tile,index)=><button className="mj-tile" key={index} aria-label={'Discard tile '+(index+1)} disabled={busy||!myTurn||s.claiming} onClick={()=>play({kind:'discard',index})}>{tileFace(tile).rank}{tileFace(tile).mark}</button>)}</div></div>
      {s.melds.some(groups=>groups.length>0)&&<div className="network-mahjong-melds" aria-label="Open melds">{s.melds.map((groups,i)=>groups.length>0&&<div key={i}><b>{room.seats[i]?.name??'Seat '+(i+1)}</b>{groups.map((group,j)=><span key={j}>{group.map(t=>tileFace(t).rank+tileFace(t).mark).join(' · ')}</span>)}</div>)}</div>}
      <div className="network-game-decisions">{s.canWin && act('Declare win',{kind:'win'})}{s.claimPon&&act('Pon',{kind:'pon'})}
        {s.chiPairs.map((pair,i)=><span key={i}>{act('Chi · '+pair.map(t=>tileFace(t).rank+tileFace(t).mark).join(' + '),{kind:'chi',choice:i})}</span>)}
        {s.claiming && act('Pass',{kind:'pass'})}</div>
      {s.done && <strong>{s.winner?'Winner · '+s.winner:'Draw'}</strong>}</div>}
    {s && 'score' in s && <div className="network-board-body">
      {s.kind==='dice' && <><div className="spect-cubes">{(s.dice??[]).map((d,i)=><span key={i}>{'⚀⚁⚂⚃⚄⚅'[d-1]}</span>)}</div>
        {s.pending&&<small>Prediction · {diceLabels[s.pick as keyof typeof diceLabels]}</small>}
        {owner && (s.pending?<div className="network-game-decisions">{act('Keep dice',{kind:'bank'})}{act('Reroll left die',{kind:'reroll',die:0})}{act('Reroll right die',{kind:'reroll',die:1})}</div>:<><label>Prediction<select aria-label="Dice prediction" value={dice} onChange={e=>setDice(e.target.value)}>{Object.entries(diceLabels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>{act('Roll dice',{kind:'begin',pick:dice})}</>)}</>}
      {s.kind==='slots' && <><div className="spect-reels">{(s.symbols??['·','·','·']).map((v,i)=><span key={i} data-held={owner&&s.pending&&hold.includes(i)}>{v}</span>)}</div>
        {owner && (s.pending?<><div className="network-game-decisions" aria-label="Reels to hold">{[0,1,2].map(i=><button type="button" className="spect-secondary" disabled={busy||hold.length===2&&!hold.includes(i)} aria-pressed={hold.includes(i)} key={i} onClick={()=>chooseHold(i)}>Hold reel {i+1}</button>)}</div><div className="network-game-decisions">{act('Collect reels',{kind:'bank'})}{act('Respin unheld reels',{kind:'respin',hold})}</div></>:<button type="button" className="spect-primary" disabled={busy} onClick={()=>{setHold([]);play({kind:'begin'})}}>Spin reels</button>)}</>}
      {s.kind==='wheel-of-fortune' && <><div className="spect-wheel-board"><RoomSurface id={s.kind} selected={s.sector} turns={s.spinCount}/></div>
        {s.sector!==undefined && <strong>{wheelMarks[s.sector]} · base {wheelPoints[s.sector]} pts</strong>}
        {owner && (s.pending?<div className="network-game-decisions">{act('Keep sector',{kind:'bank'})}{act('Spin again',{kind:'respin'})}</div>:<><label>Prediction<select aria-label="Wheel prediction" value={wheel} onChange={e=>setWheel(e.target.value)}>{Object.entries(wheelPredictions).map(([k,v])=><option value={k} key={k}>{v}</option>)}</select></label>{act('Spin wheel',{kind:'begin',pick:wheel})}</>)}</>}
      {s.kind==='mines' && <><div className="spect-mines-grid">{Array.from({length:25},(_,n)=><button key={n} aria-label={'Cell '+(n+1)} data-open={s.opened.includes(n)} data-hit={s.hit===n} disabled={!owner||busy||s.opened.includes(n)||s.finished} onClick={()=>play({tile:n})}>{s.hit===n?'✹':s.opened.includes(n)?'◆':''}</button>)}</div>
        <small>{s.opened.length} / 22 safe tiles{s.banked?' · points secured':''}</small>
        {owner&&(s.finished?act('New field',{reset:true}):act('Lock in points',{kind:'bank'},s.opened.length===0))}</>}
      <strong>Session score · {s.score} pts</strong>
    </div>}
    {s && 'seconds' in s && <div className="network-board-body">
      {s.round===0?<strong>Room ready · no round started</strong>:s.kind==='roulette'? <RouletteBoard number={s.slot??undefined} round={s.round}/>:<CrashBoard multiplier={s.multiplier} crashed={s.crashed}/>}
      {s.round>0 && <strong>{s.done?'Round finished':s.seconds+' s'} · {s.kind==='roulette'?(s.slot===null?'Spinning':s.slot+' · '+rouletteColor(s.slot)):(s.crashed?'Crashed · ':'Flight · ')+'×'+s.multiplier.toFixed(2)}</strong>}
      {s.current && <small>{s.kind==='roulette'?'Your prediction · '+displayPrediction(s.pick):s.landing?'Landed at ×'+s.landing.toFixed(2):s.crashed?'Flight ended':s.target?'Auto-land at ×'+s.target:'Manual landing'}{s.done&&s.points!==undefined?' · +'+s.points+' pts':''}</small>}
      {s.kind==='crash'&&s.current&&!s.crashed&&s.landing===undefined&&act('Land',{kind:'land',round:s.round})}
      {member && <>{s.kind==='roulette'&&!s.next && <div className="network-game-decisions"><label>Next prediction<select value={color} onChange={e=>setColor(e.target.value)}>{Object.entries(roulettePredictions).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>{color==='number'&&<label>Number<select value={number} onChange={e=>setNumber(Number(e.target.value))}>{Array.from({length:37},(_,n)=><option key={n} value={n}>{n}</option>)}</select></label>}</div>}
        {s.kind==='crash'&&!s.next&&<label>Landing control<select value={target} onChange={e=>setTarget(e.target.value)}><option value="manual">Manual</option>{[1.2,1.5,2,3,4].map(t=><option key={t} value={t}>Auto at ×{t}</option>)}</select></label>}
        {s.next&&<small>Registered · {s.kind==='roulette'?displayPrediction(s.nextPick):s.nextTarget?'Auto at ×'+s.nextTarget:'Manual'}</small>}
        {act(s.next?'Cancel registration':'Register for next round',{kind:s.next?'cancel':'register',round:s.round+1,pick:color==='number'?'n:'+number:color,target:s.kind==='crash'&&target!=='manual'?Number(target):undefined})}
      </>}
    </div>}
    {special && <GameSpecial event={special}/>}
    {member && <ReactionFlights reactions={room.reactions}/>}
    {s && 'history' in s && !!s.history.length && <ol className="network-log" aria-label="Round history">{s.history.slice(0,5).map(r=><li key={r.round}>#{r.round} · {r.result}{r.points!==undefined?' · +'+r.points+' pts':''}</li>)}</ol>}
  </section>
}
