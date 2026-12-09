import {Gem,LogOut,Play} from 'lucide-react'
import {useEquippedCharacter} from '../characters/EquippedCharacter'
import {mahjongComplete,tileFace,type MahjongHand} from './mahjongRules'
import './mahjong-practice.css'

const seats=['Ты','Бот LotusFox','Бот VelvetRose','Бот BearDude']
const avatars=['profileAvatar','lotusfox','velvetrose','beardude']
function Tile({tile}:{tile:number}) {
  const {rank,mark}=tileFace(tile)
  return <><b>{rank}</b>{mark && <small>{mark}</small>}</>
}
export function MahjongFelt({hand,onDiscard}:{hand?:MahjongHand;onDiscard:(index:number)=>void}) {
  const {character}=useEquippedCharacter()
  if(!hand) return <div className="mj-table mj-ready"><Gem size={32}/><strong>Mahjong</strong><small>Закрытые руки · три бота</small></div>
  const winner=hand.phase==='done' ? hand.winner : null
  const tiles=winner===null ? hand.hands[0] : [...hand.hands[winner],...(hand.winBy==='discard' && hand.claimTile!==null?[hand.claimTile]:[])].sort((a,b)=>a-b)
  const rackLabel=winner===null ? 'Твоя рука' : winner===0?'Твоя выигрышная рука':`Выигрышная рука · ${seats[winner]}`
  return <div className="mj-table">
    <div className="mj-discards" aria-label="Последние сбросы">
      {hand.discards.map((pile,seat)=><section key={seat} data-mj-seat={seat} data-active={hand.phase==='discard' && hand.turn===seat}>
        <h3><img src={seat===0?character.portrait:`/assets/desktop-art/${avatars[seat]}.jpg`} alt=""/><span>{seats[seat]}</span>
          <small>{seat===0 && hand.phase==='discard'?'Твой ход':`${pile.length} сброшено`}</small>
        </h3>
        <div>{pile.slice(-6).map((tile,i,visible)=><span className="mj-tile" data-last={i===visible.length-1} role="img" aria-label={tileFace(tile).name} key={i}><Tile tile={tile}/></span>)}</div>
      </section>)}
    </div>
    <div className="mj-wall-count" aria-label="Осталось в стене"><Gem size={12} aria-hidden="true"/> В стене <b>{hand.wall.length}</b></div>
    <div className="mj-rack">
      <small>{rackLabel} · {tiles.length} костей {hand.phase==='claim' && hand.claimTile!==null && `· можно взять: ${tileFace(hand.claimTile).name}`}</small>
      <div role="group" aria-label={winner===null?'Кости в твоей руке':rackLabel}>
        {tiles.map((tile,i)=><button type="button" className="mj-tile" data-drawn={winner===null && tile===hand.drawnTile && tiles.lastIndexOf(tile)===i}
          aria-label={`Сбросить ${tileFace(tile).name}, позиция ${i+1}`} key={`${i}-${tile}`}
          disabled={hand.phase!=='discard'} onClick={()=>onDiscard(i)}><Tile tile={tile}/></button>)}
      </div>
    </div>
  </div>
}
export function MahjongPanel({hand,onDeal,onWin,onPass,onClose}:{hand?:MahjongHand;onDeal:()=>void;onWin:()=>void;onPass:()=>void;onClose:()=>void}) {
  const done=hand?.phase==='done'
  const result=!hand || !done?null:hand.winner===null?'Ничья: стена закончилась':hand.winner===0?'Ты собрал выигрышную руку':`Победил ${seats[hand.winner]}`
  const canWin=hand && (hand.phase==='claim' || hand.phase==='discard' && mahjongComplete(hand.hands[0]))
  return <>
    <section className="spect-panel"><h2><Gem size={15}/> {done?'Итог раздачи':hand?'Твой ход':'Тренировочный стол'}</h2><div className="spect-panel-body">
      {result ? <div className="spect-queue-state" role="status">{result}{hand?.winBy==='discard'?' · со сброса':hand?.winBy==='draw'?' · со стены':''}</div>
        : hand && <p>{hand.phase==='claim'?'Можно объявить победу на сброшенной кости или пропустить её.':'Нажми на кость в своей руке, чтобы сбросить её.'}</p>}
      {canWin && <button type="button" className="spect-primary" onClick={onWin}>Объявить победу</button>}
      {hand?.phase==='claim' && <button type="button" className="spect-secondary" onClick={onPass}>Пропустить</button>}
      {(!hand || done) && <><button type="button" className="spect-primary" onClick={onDeal}><Play size={14}/> {done?'Новая раздача':'Раздать кости'}</button>
        <button type="button" className="spect-secondary" onClick={onClose}><LogOut size={14}/> Закрыть стол</button></>}
    </div></section>
    <section className="spect-panel mj-rules"><h2>Правила тренировки</h2><div className="spect-panel-body">
      <p>Собери четыре тройки или последовательности и пару. Также считаются семь пар и тринадцать сирот.</p>
      <p>Только закрытая рука: без чи, пон, кан, яку и подсчёта очков.</p>
    </div></section>
  </>
}
