import {useState} from 'react'
import {Link} from 'react-router-dom'
import {hostGameOptions,useRoomEntry} from '../spectator-alpha/SpectatorAlpha'
import {PokerRoomSettings} from '../spectator-alpha/PokerRoomSettings'
import {defaultPokerBot} from '../spectator-alpha/pokerRoom'

export function PracticePage(){
  const rooms=useRoomEntry()
  const [setup,setSetup]=useState(false)
  return <section className="spect-page"><header className="spect-titlebar"><h1>Local practice</h1><Link to="/rooms">Game Rooms</Link></header>
    <section className="spect-panel"><h2>Practice games</h2><div className="spect-panel-body">
      {hostGameOptions.map(game=>{
        const hosted=rooms.hosted.find(r=>r.id===game.id)
        return <button className="spect-secondary" key={game.id} disabled={rooms.full&&!hosted} onClick={()=>{
          if(hosted)rooms.resumeHost(hosted)
          else if(game.id==='poker')setSetup(true)
          else rooms.createHostedRoom(game.id,game.label+' practice')
        }}>{game.label}{game.id==='poker'?' · configurable bots':game.id==='mahjong'?' · 3 bots':''}{hosted?' · Resume':''}</button>
      })}
      {(['roulette','crash'] as const).map(id=><button type="button" className="spect-secondary" key={id} disabled={rooms.full&&!rooms.timedPractice.includes(id)} onClick={()=>rooms.openTimedPractice(id)}>{rooms.timedPractice.includes(id)?'Resume ':'Create '}{id==='roulette'?'Roulette':'Crash'} practice</button>)}
      {rooms.pokerRooms.map(room=><button className="spect-secondary" key={room.instance} onClick={()=>rooms.resumePoker(room.instance)}>Resume {room.name}</button>)}
    </div></section>
    {setup && <PokerRoomSettings open name="Poker practice" initialSetup={{seats:4,bots:[defaultPokerBot(0)]}} onClose={()=>setSetup(false)} onSave={settings=>{setSetup(false);rooms.createHostedRoom('poker','Poker practice',settings)}}/>}
  </section>
}
