import {type CSSProperties} from 'react'
import {CircleDot,Club,Diamond,Dices,Grid3x3,LayoutGrid,Rocket,Spade,Ticket} from 'lucide-react'
import {gameLabels,type Game} from './games'
import {MAX_SLOTS_ROOM_ATTENDEES} from '../spectator-alpha/practiceRules'
import './room-setup.css'

const setups={
  poker:{icon:Spade,mode:'Card table',detail:'Choose the variant and number of seats. Spectators can queue between hands.',tone:'#224e3e'},
  blackjack:{icon:Club,mode:'Against the dealer',detail:'Each player has their own hand against the same dealer.',tone:'#3e3b65'},
  mahjong:{icon:LayoutGrid,mode:'4 seats · fixed',detail:'All four seats must be filled before the owner can deal.',tone:'#21535a'},
  dice:{icon:Dices,mode:'1 player · spectators',detail:'The owner predicts the total and rolls. Others can watch and react.',tone:'#633c53'},
  slots:{icon:Ticket,mode:'1 игрок · до '+(MAX_SLOTS_ROOM_ATTENDEES-1)+' зрителей',detail:'Барабаны крутит хозяин. Зрители видят результат и могут общаться в чате.',tone:'#70314f'},
  mines:{icon:Grid3x3,mode:'1 player · 5×5 field',detail:'Three mines. The first tile is safe. Spectators cannot open tiles.',tone:'#473867'},
  'wheel-of-fortune':{icon:CircleDot,mode:'1 player · 8 sectors',detail:'The owner spins the wheel; everyone sees where it stops.',tone:'#61416c'},
  roulette:{icon:Diamond,mode:'Shared timed rounds',detail:'Players choose red, black or zero before the owner starts the spin.',tone:'#6c394b'},
  crash:{icon:Rocket,mode:'Shared timed rounds',detail:'Players register before the owner launches. Each player lands separately.',tone:'#33395e'}
} as const

export function RoomSetupDetails({game,capacity=1}:{game:Game;capacity?:number}){
  const {icon:Icon,mode,detail,tone}=setups[game]
  const art=game==='wheel-of-fortune'?'wheel':game
  return <section className="room-setup-preview" data-room-setup={game} aria-label={gameLabels[game]+' room setup'}
    style={{'--room-setup-tone':tone,'--room-setup-art':`url(/assets/desktop-art/${art}.jpg)`} as CSSProperties}>
    <div><Icon size={17} aria-hidden="true"/><h3>{gameLabels[game]}</h3></div>
    <strong>{game==='dice'&&capacity>1?'Мест: '+capacity+' · общий бросок':game==='mines'&&capacity>1?'Мест: '+capacity+' · личные поля':mode}</strong>
    <p>{game==='dice'&&capacity>1?'Игроки делают ставки одновременно. Кубики бросаются автоматически по таймеру.':game==='mines'&&capacity>1?'У каждого своё поле. В комнате видны статусы игроков и общий чат.':detail}</p>
  </section>
}
