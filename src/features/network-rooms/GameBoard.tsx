import {useState} from 'react'
import {RoomSurface,wheelMarks} from '../session-alpha/RoomSurfaces'
import {RouletteBoard,CrashBoard} from '../spectator-alpha/TimedPracticeBoard'
import {diceLabels,rouletteLabels,rouletteColor,wheelPoints} from '../spectator-alpha/practiceRules'
import {mahjongReady,tileFace} from '../spectator-alpha/mahjongRules'
import {gameLabels,isTable} from './games'
import type {RoomView} from './client'

import {GameSpecial,gameSpecialArt,useGameSpecial} from '../spectator-alpha/GameSpecial'
import {soloSpecial,mahjongSpecial,timedSpecial} from '../spectator-alpha/gameSpecialEvents'

export function GameBoard({room,play,busy}:{room:RoomView;play:(body:object)=>void;busy:boolean}){
  const [dice,setDice]=useState('over'),[color,setColor]=useState('red')
  const s=room.state, game=room.game, owner=room.role==='owner', member=room.role!=='visitor'
  const act=(name:string,body:object,disabled=false)=><button type="button" className="spect-primary" disabled={busy||disabled} onClick={()=>play(body)}>{name}</button>
  const cards=(values:string[],name:string)=><div className="spect-cards" aria-label={name}>{values.map((c,i)=><span key={i} data-red={/[♥♦]/.test(c)}>{c}</span>)}</div>
  const cue=s && 'score' in s ? soloSpecial({...s,id:s.kind,dicePick:s.pick,safeCells:22}) :
    s && 'seconds' in s ? timedSpecial(s.kind,s.round,s.done,s.slot??-1,s.landing) :
    s?.kind==='mahjong' ? mahjongSpecial(s.round,!s.done && mahjongReady(s.ownTiles)) :
    s?.kind==='blackjack' && s.done && s.ownCards.length===2 && s.ownCards.some(c=>c.startsWith('A')) &&
    s.ownCards.some(c=>/^(10|J|Q|K)/.test(c)) && s.outcomes.some(r=>r.name===room.seats[room.seat]?.name && r.outcome==='player')
      ? {key:String(s.round),title:'БЛЭКДЖЕК!',detail:'21 с первых двух карт'} : null
  const special=useGameSpecial(room.id,cue,gameSpecialArt(game==='poker'?'blackjack':game),member)
  const myTurn=s && 'turn' in s && s.turn===room.seat
  const participants=room.seats.map((p,i)=><span className="spect-tag" key={i}>{p?.name??'Open seat'}{p?.ready?' ✓':''}</span>)
  return <section className={'spect-stage spect-'+game+' network-game-board'} aria-label={gameLabels[game]+' board'}>
    <div className="spect-stage-top"><strong className="spect-tag">{gameLabels[game]}{s?' · '+s.round:''}</strong><span className="spect-tag">{room.watchers} watching</span></div>
    {isTable(game) && <div className="network-roster">{participants}</div>}
    {!s && <p>Waiting for players.</p>}
    {s?.kind==='blackjack' && <div className="network-board-body"><strong>Dealer</strong>{cards(s.dealer,'Dealer cards')}
      {!!s.ownCards.length && <><strong>Your hand</strong>{cards(s.ownCards,'Your blackjack hand')}</>}
      {myTurn && <div>{act('Hit',{kind:'hit'})} {act('Stand',{kind:'stand'})}</div>}
      {s.done && s.outcomes.map(r=><p key={r.name}>{r.name} · {r.outcome==='draw'?'Draw':r.outcome==='player'?'Won':'Dealer wins'}</p>)}
    </div>}
    {s?.kind==='mahjong' && <div className="mj-table"><div className="mj-discards">{s.discards.map((pile,seat)=><section key={seat}><h3>{room.seats[seat]?.name??'Seat '+(seat+1)}</h3><div>{pile.slice(-6).map((tile,i)=><span className="mj-tile" key={i}>{tileFace(tile).rank}{tileFace(tile).mark}</span>)}</div></section>)}</div>
      <small>Wall · {s.wallCount}</small><div className="mj-rack"><div>{s.ownTiles.map((tile,index)=><button className="mj-tile" key={index} aria-label={'Discard tile '+(index+1)} disabled={busy||!myTurn||s.claiming} onClick={()=>play({kind:'discard',index})}>{tileFace(tile).rank}{tileFace(tile).mark}</button>)}</div></div>
      {s.canWin && act('Declare win',{kind:'win'})}{s.claiming && act('Pass',{kind:'pass'})}
      {s.done && <strong>{s.winner?'Winner · '+s.winner:'Draw'}</strong>}</div>}
    {s && 'score' in s && <div className="network-board-body">
      {s.kind==='dice' && <><div className="spect-cubes">{(s.dice??[]).map((d,i)=><span key={i}>{'⚀⚁⚂⚃⚄⚅'[d-1]}</span>)}</div>
        {owner && <><label>Prediction<select aria-label="Dice prediction" value={dice} onChange={e=>setDice(e.target.value)}>{Object.entries(diceLabels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>{act('Roll dice',{pick:dice})}</>}</>}
      {s.kind==='slots' && <><div className="spect-reels">{(s.symbols??['·','·','·']).map((v,i)=><span key={i}>{v}</span>)}</div>{owner && act('Spin reels',{})}</>}
      {s.kind==='wheel-of-fortune' && <><div className="spect-wheel-board"><RoomSurface id={s.kind} selected={s.sector} turns={s.round}/></div>{s.sector!==undefined && <strong>{wheelMarks[s.sector]} · +{wheelPoints[s.sector]}</strong>}{owner && act('Spin wheel',{})}</>}
      {s.kind==='mines' && <><div className="spect-mines-grid">{Array.from({length:25},(_,n)=><button key={n} aria-label={'Cell '+(n+1)} data-open={s.opened.includes(n)} data-hit={s.hit===n} disabled={!owner||busy||s.opened.includes(n)||s.finished} onClick={()=>play({tile:n})}>{s.hit===n?'✹':s.opened.includes(n)?'◆':''}</button>)}</div><small>{s.opened.length} / 22</small>{owner&&s.finished&&act('New field',{reset:true})}</>}
      <strong>{s.kind==='mines'?'Best field':'Score'} · {s.score}</strong>
    </div>}
    {s && 'seconds' in s && <div className="network-board-body">
      {s.kind==='roulette'? <RouletteBoard number={s.slot??undefined} round={s.round}/>:<CrashBoard multiplier={s.multiplier} crashed={s.crashed}/>}
      <strong>{s.seconds} s · {s.kind==='roulette'?(s.slot===null?'Spinning':s.slot+' · '+rouletteColor(s.slot)):(s.crashed?'Crashed · ':'Flight · ')+'×'+s.multiplier.toFixed(2)}</strong>
      {s.current && <small>{s.kind==='roulette'?'Your prediction · '+s.pick+(s.done?(s.pick===rouletteColor(s.slot!)?' · correct':' · missed'):''):s.landing?'Landed at ×'+s.landing.toFixed(2):s.crashed?'Flight ended':'On this flight'}</small>}
      {s.kind==='crash'&&s.current&&!s.crashed&&s.landing===undefined&&act('Land',{kind:'land',round:s.round})}
      {member && <>{s.kind==='roulette'&&!s.next && <label>Next prediction<select value={color} onChange={e=>setColor(e.target.value)}>{Object.entries(rouletteLabels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>}
        {act(s.next?'Cancel registration':'Register for next round',{kind:s.next?'cancel':'register',round:s.round+1,pick:color})}
      </>}
    </div>}
    {special && <GameSpecial event={special}/>}
    {s && 'history' in s && !!s.history.length && <ol className="network-log" aria-label="Round history">{s.history.slice(0,5).map(r=><li key={r.round}>#{r.round} · {r.result}</li>)}</ol>}
  </section>
}
