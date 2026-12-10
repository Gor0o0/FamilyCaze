import {useState,type ReactNode} from 'react'
import {pokerBotCharacters,pokerBotLevels} from '../spectator-alpha/pokerRoom'
import {RoomSurface,wheelMarks} from '../session-alpha/RoomSurfaces'
import {CrashBoard} from '../spectator-alpha/TimedPracticeBoard'
import {wheelPoints} from '../spectator-alpha/practiceRules'
import {mahjongReady,tileFace} from '../spectator-alpha/mahjongRules'
import {gameLabels} from './games'
import type {RoomView} from './client'
import {BlackjackTable} from './BlackjackTable'
import {BlackjackRoomSpecial} from './BlackjackRoomSpecial'
import {ReactionFlights} from './ReactionFlights'
import {RouletteTable} from './RouletteTable'
import {DiceTable} from './DiceTable'
import {SlotsTable} from './SlotsTable'
import {MinesTable} from './MinesTable'
import {wheelPredictions} from './sessionScoring'

import {GameSpecial,gameSpecialArt,useGameSpecial} from '../spectator-alpha/GameSpecial'
import {soloSpecial,mahjongSpecial,timedSpecial} from '../spectator-alpha/gameSpecialEvents'

export function GameBoard({room,play,busy,controls,voice,clock,controlError,startTimed,roomHud,roomNotice}:{room:RoomView;play:(body:object)=>void;busy:boolean;controls?:ReactNode;voice?:ReactNode;clock?:ReactNode;controlError?:string|null;startTimed?:()=>void;roomHud?:ReactNode;roomNotice?:ReactNode}){
  const [target,setTarget]=useState('manual')
  const [wheel,setWheel]=useState('high')
  const s=room.state, game=room.game, owner=room.role==='owner', member=room.role!=='visitor'
  const act=(name:string,body:object,disabled=false)=><button type="button" className="spect-primary" disabled={busy||disabled} onClick={()=>play(body)}>{name}</button>
  const cue=s && 'score' in s ? !s.pending&&s.round>0?soloSpecial({...s,id:s.kind,dicePick:s.pick,safeCells:22}):null :
    s && 'seconds' in s && s.round>0 ? timedSpecial(s.kind,s.round,s.done,s.slot??-1,s.landing) :
    s?.kind==='mahjong' ? mahjongSpecial(s.round,!s.done && mahjongReady(s.ownTiles,s.ownMelds)) :
    null
  const special=useGameSpecial(room.id,cue,gameSpecialArt(game==='poker'?'blackjack':game),member)
  const myTurn=s && 'turn' in s && s.turn===room.seat
  const participants=room.seats.map((p,i)=><span className="spect-tag" key={i}>{p?.botLevel&&<img className="network-bot-avatar" src={pokerBotCharacters.find(c=>c.id===p.character)?.portrait} alt=""/>}{p?.name??'Open seat'}{p?.botLevel?' · '+pokerBotLevels.find(l=>l.id===p.botLevel)?.label:p?.ready?' ✓':''}</span>)
  return <section className={'spect-stage spect-'+game+' network-game-board'} aria-label={gameLabels[game]+' board'}>
    <div className="spect-stage-top"><strong className="spect-tag">{gameLabels[game]}{s&&s.kind!=='dice'&&s.kind!=='slots'&&s.kind!=='mines'?' · '+s.round:''}</strong>
      {game==='slots'&&<span className="slots-room-mode">ОДИНОЧНЫЙ АВТОМАТ · {room.slotsAttendance?'УЧАСТНИКИ: '+room.slotsAttendance.count+'/'+room.slotsAttendance.max:'ЗРИТЕЛИ: '+room.watchers}</span>}
      {roomHud??(!voice&&<span className="spect-tag">{room.watchers} watching</span>)}</div>
    {roomNotice}
    {game==='mahjong' && <div className="network-roster">{participants}</div>}
    {!s && game!=='blackjack' && <p>Waiting for players.</p>}
    {game==='blackjack' && <BlackjackTable room={room} busy={busy} play={play} controls={controls} voice={voice} clock={clock} controlError={controlError}/>}
    {s?.kind==='mahjong' && <div className="mj-table"><div className="mj-discards">{s.discards.map((pile,seat)=><section key={seat}><h3>{room.seats[seat]?.name??'Seat '+(seat+1)}</h3><div>{pile.slice(-6).map((tile,i)=><span className="mj-tile" key={i}>{tileFace(tile).rank}{tileFace(tile).mark}</span>)}</div></section>)}</div>
      <small>Wall · {s.wallCount}</small><div className="mj-rack"><div>{s.ownTiles.map((tile,index)=><button className="mj-tile" key={index} aria-label={'Discard tile '+(index+1)} disabled={busy||!myTurn||s.claiming} onClick={()=>play({kind:'discard',index})}>{tileFace(tile).rank}{tileFace(tile).mark}</button>)}</div></div>
      {s.melds.some(groups=>groups.length>0)&&<div className="network-mahjong-melds" aria-label="Open melds">{s.melds.map((groups,i)=>groups.length>0&&<div key={i}><b>{room.seats[i]?.name??'Seat '+(i+1)}</b>{groups.map((group,j)=><span key={j}>{group.map(t=>tileFace(t).rank+tileFace(t).mark).join(' · ')}</span>)}</div>)}</div>}
      <div className="network-game-decisions">{s.canWin && act('Declare win',{kind:'win'})}{s.claimPon&&act('Pon',{kind:'pon'})}
        {s.chiPairs.map((pair,i)=><span key={i}>{act('Chi · '+pair.map(t=>tileFace(t).rank+tileFace(t).mark).join(' + '),{kind:'chi',choice:i})}</span>)}
        {s.claiming && act('Pass',{kind:'pass'})}</div>
      {s.done && <strong>{s.winner?'Hand winner · '+s.winner:'Draw'}</strong>}</div>}
    {s?.kind==='dice' && <DiceTable key={room.id} room={room} state={s} busy={busy} play={play} voice={voice}/>}
    {s?.kind==='slots' && <SlotsTable key={room.id} room={room} state={s} busy={busy} play={play} voice={voice}/>}
    {s?.kind==='mines' && <MinesTable key={room.id} room={room} state={s} busy={busy} play={play} voice={voice}/>}
    {s?.kind==='wheel-of-fortune' && <div className="network-board-body">
      {s.kind==='wheel-of-fortune' && <><div className="spect-wheel-board"><RoomSurface id={s.kind} selected={s.sector} turns={s.spinCount}/></div>
        {s.sector!==undefined && <strong>{wheelMarks[s.sector]} · base {wheelPoints[s.sector]} pts</strong>}
        {owner && (s.pending?<div className="network-game-decisions">{act('Keep sector',{kind:'bank'})}{act('Spin again',{kind:'respin'})}</div>:<><label>Prediction<select aria-label="Wheel prediction" value={wheel} onChange={e=>setWheel(e.target.value)}>{Object.entries(wheelPredictions).map(([k,v])=><option value={k} key={k}>{v}</option>)}</select></label>{act('Spin wheel',{kind:'begin',pick:wheel})}</>)}</>}
      <strong>Session score · {s.score} pts</strong>
    </div>}
    {s?.kind==='roulette' && <RouletteTable key={room.id} state={s} owner={owner} member={member} busy={busy} play={play} start={startTimed} voice={voice} speech={room.messages.filter(m=>m.line&&room.serverNow-m.at<4000).at(-1)}/>}
    {s?.kind==='crash' && <div className="network-board-body">
      {s.round===0?<strong>Room ready · no round started</strong>:<CrashBoard multiplier={s.multiplier} crashed={s.crashed}/>}
      {s.round>0 && <strong>{s.done?'Round finished':s.seconds+' s'} · {(s.crashed?'Crashed · ':'Flight · ')+'×'+s.multiplier.toFixed(2)}</strong>}
      {s.current && <small>{s.landing?'Landed at ×'+s.landing.toFixed(2):s.crashed?'Flight ended':s.target?'Auto-land at ×'+s.target:'Manual landing'}{s.done&&s.points!==undefined?' · +'+s.points+' pts':''}</small>}
      {s.current&&!s.crashed&&s.landing===undefined&&act('Land',{kind:'land',round:s.round})}
      {member && <>{!s.next&&<label>Landing control<select value={target} onChange={e=>setTarget(e.target.value)}><option value="manual">Manual</option>{[1.2,1.5,2,3,4].map(t=><option key={t} value={t}>Auto at ×{t}</option>)}</select></label>}
        {s.next&&<small>Registered · {s.nextTarget?'Auto at ×'+s.nextTarget:'Manual'}</small>}
        {act(s.next?'Cancel registration':'Register for next round',{kind:s.next?'cancel':'register',round:s.round+1,pick:'red',target:target!=='manual'?Number(target):undefined})}
      </>}
    </div>}
    {game==='blackjack'&&<BlackjackRoomSpecial key={room.id} room={room}/>}
    {special && <GameSpecial event={special}/>}
    {member && <ReactionFlights reactions={room.reactions} announce={game==='blackjack'}/>}
    {s && s.kind!=='roulette' && s.kind!=='dice' && s.kind!=='slots' && s.kind!=='mines' && 'history' in s && !!s.history.length && <ol className="network-log" aria-label="Round history">{s.history.slice(0,5).map(r=><li key={r.round}>#{r.round} · {r.result}{r.points!==undefined?' · +'+r.points+' pts':''}</li>)}</ol>}
  </section>
}
