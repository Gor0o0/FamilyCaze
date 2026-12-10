import {useState,type ReactNode} from 'react'
import {Dice5,RotateCcw} from 'lucide-react'
import {playableCharacters} from '../characters/roster'
import {diceBand,diceLabels,type DicePick} from '../spectator-alpha/practiceRules'
import type {RoomView} from './client'
import './dice-table.css'

type State=Extract<NonNullable<RoomView['state']>,{score:number}>
const faces=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]]
const choices=['under','seven','over'] as const
const signed=(value:number)=>value>0?'+'+value:value<0?'−'+Math.abs(value):'0'

export function DiceTable({room,state,busy,play,voice}:{room:RoomView;state:State;busy:boolean;play:(body:object)=>void;voice?:ReactNode}){
  const [draft,setDraft]=useState<DicePick>('over')
  const [selection,setSelection]=useState<{round:number;pick:DicePick}>()
  const multiplayer=state.multiplayer
  const betting=multiplayer?.stage==='betting'
  const seconds=multiplayer?.deadline==null?0:Math.max(0,Math.ceil((multiplayer.deadline-room.serverNow)/1000))
  const selected=selection?.round===multiplayer?.round?selection?.pick:multiplayer?.pick
  const lastResult=multiplayer?.lastResult
  const resultBrief=lastResult?(lastResult.won?'Ставка сыграла':'Ставка не сыграла')+' · '+signed(lastResult.delta)+' очк.':'Без ставки'
  const hasSeat=room.seat>=0 && room.role!=='visitor'
  const host=room.seats.find(p=>p?.id===room.owner)
  const portrait=playableCharacters.find(c=>c.id===host?.character)?.portrait
  const owner=room.role==='owner'
  const {dice,pending,round,history,score,rerolledDie}=state
  const sum=dice?.reduce((a,b)=>a+b,0)
  const last=history[0]
  const recent=history.slice(0,6)
  const totals=recent.flatMap(row=>{
    const value=Number(row.result.match(/= (\d+)(?: · |$)/)?.[1])
    return value>=2&&value<=12?[value]:[]
  })
  const prediction=diceLabels[state.pick as DicePick]
  const line=room.messages.filter(m=>m.line&&m.sender===room.owner&&room.serverNow-m.at<4000).at(-1)
  return <div className="dice-room-table" data-multi={!!multiplayer}>
    <div className="dice-room-meta">
      <span className="dice-room-mode">{multiplayer?'ОБЩИЙ СТОЛ · '+room.players+'/'+room.capacity:'ОДИНОЧНЫЙ СТОЛ'}</span>
      {multiplayer?<ul className="dice-multi-seats" aria-label="Игроки Dice">{room.seats.flatMap(p=>{
        if(!p)return []
        const avatar=playableCharacters.find(c=>c.id===p.character)?.portrait
        const spoken=room.messages.filter(m=>m.line&&m.sender===p.id&&room.serverNow-m.at<4000).at(-1)?.text
        return [<li key={p.id} data-placed={multiplayer.placed.includes(p.id)}>{avatar&&<img src={avatar} alt=""/>}<span><b title={p.name}>{p.name}</b><small title={spoken}>{spoken??(multiplayer.placed.includes(p.id)?'Ставка принята':p.id===room.owner?'Хозяин':'Игрок')}</small></span></li>]
      })}</ul>:<span className="dice-room-host">{portrait&&<img src={portrait} alt=""/>}<span><b>{host?.name??room.host}</b><small>{line?.text??'Ведёт игру'}</small></span></span>}
    </div>
    <div className="dice-room-field">
      <section className="dice-room-tray" aria-label="Игровое поле Dice">
        <div className="dice-room-phase"><small>{pending?'БРОСОК '+(round+1):last?(multiplayer?.stage==='betting'?'ПРОШЛЫЙ БРОСОК ':'БРОСОК ')+round:'СТОЛ ГОТОВ'}</small>
          <strong role="status">{sum===undefined?'Кубики готовы':'Сумма: '+sum}</strong></div>
        <div className="dice-room-pair" role="group" aria-label="Кубики">
          {[0,1].map(i=>{
            const value=dice?.[i]
            return <div key={i+':'+(pending?round+1:round)+':'+(!pending&&rerolledDie===i?'retry':'roll')}
              className="dice-room-die" data-empty={!value} role="img" aria-label={(i?'Правый':'Левый')+' кубик'+(value?': '+value:'')} style={{animationDelay:i?'50ms':undefined}}>
              {value?Array.from({length:9},(_,j)=><i key={j} data-lit={faces[value]?.includes(j)} aria-hidden="true"/>):<span aria-hidden="true">?</span>}
            </div>
          })}
        </div>
        <div className="dice-room-result" data-hit={multiplayer?lastResult?.won:!pending&&(last?.points??0)>0}>
          {multiplayer?(last?resultBrief:'Один бросок на весь стол.'):pending?'Прогноз: '+prediction:last?(last.points?'Прогноз сбылся · +'+last.points+' очк.':'Прогноз не сбылся · 0 очк.'):'Выбери прогноз на сумму двух кубиков.'}
        </div>
      </section>
      <section className="dice-room-console" aria-label="Управление Dice">
        {multiplayer?<><header><small>РАУНД {multiplayer.round} · {betting?'ПРИЁМ СТАВОК':multiplayer.stage==='result'?'ИТОГИ':'ПАУЗА'}</small><h2>{betting?'Бросок через '+seconds+'\u00a0с':multiplayer.stage==='result'?'Следующий раунд через '+seconds+'\u00a0с':'Ждём игроков'}</h2></header>
          {betting&&hasSeat?<><div className="dice-room-choices" role="group" aria-label="Ставка Dice">{choices.map(pick=><button type="button" key={pick} disabled={busy||seconds===0} aria-pressed={selected===pick} onClick={()=>setSelection({round:multiplayer.round,pick})}>
            <b>{diceLabels[pick]}</b><span>+{pick==='seven'?3:1} очк.</span>
          </button>)}</div>
            <div className="dice-room-rerolls">
              <button type="button" className="spect-primary dice-room-primary" disabled={busy||seconds===0||!selected||selected===multiplayer.pick} onClick={()=>play({kind:'diceBet',round:multiplayer.round,pick:selected})}>{multiplayer.pick?'Изменить ставку':'Поставить 1 очко'}</button>
              {multiplayer.pick&&<button type="button" className="spect-secondary" disabled={busy||seconds===0} onClick={()=>play({kind:'cancelDiceBet',round:multiplayer.round})}>Отменить ставку</button>}
            </div>
            <p>{multiplayer.pick?'Ставка принята: '+diceLabels[multiplayer.pick]+'.':'Промах: −1 очко. Только счёт этой сессии.'}</p>
          </>:<p>{hasSeat?resultBrief:'Результат виден всем. Для ставки нужно место за столом.'}</p>}
        </>:<>
        <header><small>{pending?'ШАГ 2 ИЗ 2':'ШАГ 1 ИЗ 2'}</small><h2>{pending?'Оставить или перебросить':'Прогноз на сумму'}</h2></header>
        {owner?pending?<><p>Можно перебросить только один кубик. После этого результат засчитывается.</p>
          <div className="dice-room-rerolls">
            <button type="button" className="spect-secondary" disabled={busy} onClick={()=>play({kind:'reroll',die:0})}><RotateCcw size={13} aria-hidden="true"/> Левый кубик</button>
            <button type="button" className="spect-secondary" disabled={busy} onClick={()=>play({kind:'reroll',die:1})}><RotateCcw size={13} aria-hidden="true"/> Правый кубик</button>
          </div>
          <button type="button" className="spect-primary dice-room-primary" disabled={busy} onClick={()=>play({kind:'bank'})}>Оставить кубики</button>
          </>:<>
          <div className="dice-room-choices" role="group" aria-label="Прогноз Dice">{choices.map(pick=><button type="button" key={pick} disabled={busy} aria-pressed={draft===pick} onClick={()=>setDraft(pick)}>
            <b>{diceLabels[pick]}</b><span>+{pick==='seven'?4:2} очк.</span>
          </button>)}</div>
          <button type="button" className="spect-primary dice-room-primary" disabled={busy} onClick={()=>play({kind:'begin',pick:draft})}><Dice5 size={15} aria-hidden="true"/> Бросить кубики</button>
          </>:<p>{pending?'Хозяин решает, оставить результат или перебросить кубик.':'Здесь бросает только хозяин. Зрители могут смотреть и реагировать.'}</p>}
        </>}
      </section>
    </div>
    <section className="dice-room-journal" aria-label="История бросков">
      <header className="dice-room-journal-head">
        <h2>Журнал бросков</h2>
        <div className="dice-room-footer-actions">{(!multiplayer||hasSeat)&&<span>Счёт: <b>{score}</b></span>}{voice&&<div className="roulette-voice">{voice}</div>}</div>
      </header>
      {history.length?<div className="dice-journal-body"><ol data-caze-scroll="" tabIndex={0} aria-label="Последние результаты">{recent.map(row=>{
        const [sum,method]=row.result.split(' · ')
        return <li key={row.round}><span className="dice-journal-no">#{row.round}</span><b>{sum}</b>
          <span className="dice-journal-method">{multiplayer?(row.points===undefined?'Без ставки':row.points>0?'Выигрыш':'Проигрыш'):method==='rerolled'?'Переброс':'Без переброса'}</span><strong data-hit={(row.points??0)>0}>{row.points===undefined?'—':(multiplayer?signed(row.points):'+'+row.points)+' очк.'}</strong></li>
      })}</ol><div className="dice-journal-totals" role="group" aria-label="Суммы последних бросков">
        <small>СУММЫ · ПОСЛЕДНИЕ {totals.length}</small>
        {choices.map(pick=>{
          const count=totals.filter(n=>diceBand(n)===pick).length
          return <div key={pick}><span>{diceLabels[pick]}</span><meter min={0} max={Math.max(1,totals.length)} value={count} aria-label={diceLabels[pick]}/><b>{count}</b></div>
        })}
      </div></div>:<p>Пока нет бросков. Здесь появятся сумма и очки за каждый раунд.</p>}
    </section>
  </div>
}
