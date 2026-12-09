import { useEffect, useRef, useState } from 'react'
import { Bot, Circle, Crown, Plus, Spade, UserRound, Users, X } from 'lucide-react'
import { defaultPokerBot, defaultPokerSetup, normalizePokerSetup, pokerBotCharacters, pokerBotLevels, pokerSeatCounts, pokerRules, type PokerRule, type PokerBot, type PokerRoomSetup, type PokerSeatCount } from './pokerRoom'
import './poker-room-settings.css'

export function PokerRoomSettings({open, name, onClose, onSave, initialSetup=defaultPokerSetup, guests=0, editing=false}:{
  open:boolean
  name:string
  onClose:()=>void
  onSave:(setup:PokerRoomSetup)=>void
  initialSetup?:PokerRoomSetup
  guests?:number
  editing?:boolean
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const add = useRef<HTMLButtonElement>(null)
  const seatsInput = useRef<HTMLSelectElement>(null)
  const pendingFocus = useRef<number|null>(null)
  const [setup,setSetup] = useState(()=>normalizePokerSetup(initialSetup,guests))
  const [confirmSeats,setConfirmSeats] = useState<PokerSeatCount|null>(null)
  const botCapacity = setup.seats-1-guests
  const rule = setup.rule ?? 'holdem'
  const free = botCapacity-setup.bots.length
  useEffect(()=>{
    const node=dialog.current
    if (open && node && !node.open) node.showModal()
    if (!open && node?.open) node.close()
    if (!open) setConfirmSeats(null)
  },[open])
  useEffect(()=>{
    if (pendingFocus.current===null) return
    const node=dialog.current?.querySelector<HTMLSelectElement>(`[data-bot-level="${pendingFocus.current}"]`)
    if (node) node.focus()
    else if (!add.current?.disabled) add.current?.focus()
    else seatsInput.current?.focus()
    pendingFocus.current = null
  },[setup.bots.length])

  function changeSeats(seats:PokerSeatCount) {
    if (seats<guests+1) return
    if (seats-1-guests<setup.bots.length) setConfirmSeats(seats)
    else { setConfirmSeats(null); setSetup({...setup,seats}) }
  }
  function updateBot(index:number, changes:Partial<PokerBot>) {
    setSetup(previous=>({...previous,bots:previous.bots.map((bot,i)=>i===index?{...bot,...changes}:bot)}))
  }
  function addBot() {
    if (free<=0 || confirmSeats!==null) return
    pendingFocus.current=setup.bots.length
    setSetup({...setup,bots:[...setup.bots,defaultPokerBot(setup.bots.length)]})
  }
  function close() {
    dialog.current?.close()
    onClose()
  }

  return <dialog ref={dialog} className="poker-setup-dialog" aria-labelledby="poker-setup-title"
    onCancel={event=>{event.preventDefault();close()}} onClose={onClose}>
    <header className="poker-setup-title"><div><span className="poker-setup-emblem"><Spade size={20}/></span><div>
      <h2 id="poker-setup-title">Настройки комнаты Poker</h2><p>{name}</p>
    </div></div><button type="button" aria-label="Закрыть настройки" onClick={close}><X size={17}/></button></header>
    <form className="poker-setup-form" onSubmit={event=>{
      event.preventDefault()
      if (confirmSeats!==null) return
      dialog.current?.close()
      onSave(normalizePokerSetup(setup,guests))
    }}>
      <div className="poker-setup-body" data-caze-scroll="">
        <section className="poker-setup-seats poker-setup-rules" aria-label="Правила игры">
          <div className="poker-setup-section-head">
            <label htmlFor="poker-room-rule">Правила игры
              <select id="poker-room-rule" value={rule} aria-describedby="poker-rule-hint"
                onChange={event=>setSetup(previous=>({...previous,rule:event.target.value as PokerRule}))}>
                {Object.entries(pokerRules).map(([id,option])=><option key={id} value={id}>{option.label}</option>)}
              </select>
            </label>
          </div>
          <p id="poker-rule-hint" className="poker-setup-caption">{pokerRules[rule].hint}</p>
        </section>
        <section className="poker-setup-seats" aria-labelledby="poker-seats-title">
          <div className="poker-setup-section-head">
            <h3 id="poker-seats-title"><Users size={16}/> Состав стола</h3>
            <label htmlFor="poker-room-seats">Мест за столом
              <select id="poker-room-seats" ref={seatsInput} value={confirmSeats??setup.seats} onChange={event=>changeSeats(Number(event.target.value) as PokerSeatCount)}>
                {pokerSeatCounts.map(count=><option key={count} value={count} disabled={count<guests+1}>{count}</option>)}
              </select>
            </label>
          </div>
          <ul className="poker-setup-seat-map" aria-label="Состав стола">
            <li data-seat="host"><Crown size={15}/><span>Ты</span></li>
            {setup.bots.map((_,i)=><li data-seat="bot" key={`bot-${i}`}><Bot size={15}/><span>Бот {i+1}</span></li>)}
            {Array.from({length:guests},(_,i)=><li data-seat="guest" key={`guest-${i}`}><UserRound size={15}/><span>Гость {i+1}</span></li>)}
            {Array.from({length:free},(_,i)=><li data-seat="free" key={`free-${i}`}><Circle size={13}/><span>Пусто</span></li>)}
          </ul>
          {editing && guests>0 && <p className="poker-setup-caption">Места гостей сохранятся, даже если уменьшить стол.</p>}
          {confirmSeats!==null && <div className="poker-setup-confirm" role="status">
            <p>Не все боты поместятся. Убрать последних: {setup.bots.length-confirmSeats+1+guests}?</p>
            <div><button className="spect-secondary" type="button" onClick={()=>{
              setConfirmSeats(null)
              seatsInput.current?.focus()
            }}>Оставить как есть</button>
              <button className="spect-primary" type="button" onClick={()=>{
                seatsInput.current?.focus()
                setSetup(normalizePokerSetup({...setup,seats:confirmSeats},guests))
                setConfirmSeats(null)
              }}>Убрать лишних ботов</button></div>
          </div>}
        </section>
        <section className="poker-setup-bots" aria-labelledby="poker-bots-title">
          <div className="poker-setup-section-head">
            <h3 id="poker-bots-title"><Bot size={17}/> Боты <span className="poker-setup-count">{setup.bots.length} / {botCapacity}</span></h3>
            <button type="button" className="spect-secondary" ref={add} disabled={free<=0 || confirmSeats!==null} onClick={addBot}><Plus size={14}/> Добавить бота</button>
          </div>
          {setup.bots.length===0 && <div className="poker-setup-empty"><Bot size={19}/><div>
            <strong>Ботов пока нет.</strong><p>{free>0 ? 'Свободные места можно оставить гостям или занять ботами.' : 'Все места уже заняты. Чтобы добавить бота, увеличь стол.'}</p>
          </div></div>}
          {setup.bots.map((bot,index)=>{
            const portrait=pokerBotCharacters.find(item=>item.id===bot.character)
            const hint=pokerBotLevels.find(level=>level.id===bot.level)?.hint
            return <fieldset className="poker-setup-bot" key={index} disabled={confirmSeats!==null}>
              <legend className="poker-setup-sr">Бот {index+1}</legend>
              <div className="poker-setup-persona"><img src={portrait?.portrait} alt=""/><div><span>БОТ {index+1}</span><b>{portrait?.name}</b></div></div>
              <label>Сложность<select value={bot.level} data-bot-level={index} aria-label={`Сложность бота ${index+1}`}
                aria-describedby={`poker-bot-hint-${index}`} onChange={event=>updateBot(index,{level:event.target.value as PokerBot['level']})}>
                {pokerBotLevels.map(level=><option key={level.id} value={level.id}>{level.label}</option>)}
              </select></label>
              <label>Персонаж<select value={bot.character} aria-label={`Персонаж бота ${index+1}`} onChange={event=>updateBot(index,{character:event.target.value as PokerBot['character']})}>
                {pokerBotCharacters.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}
              </select></label>
              <button className="spect-secondary poker-setup-remove" type="button" aria-label={`Убрать бота ${index+1}`} onClick={()=>{
                pendingFocus.current=Math.min(index,setup.bots.length-2)
                setSetup({...setup,bots:setup.bots.filter((_,i)=>i!==index)})
              }}><X size={15}/></button>
              <small id={`poker-bot-hint-${index}`}>{hint}</small>
            </fieldset>
          })}
        </section>
      </div>
      <footer className="poker-setup-footer">
        <p role="status"><span>Свободно: <b>{free}</b></span><span>Только виртуальные фишки</span></p>
        <div><button type="button" className="spect-secondary" onClick={close}>{editing?'Отмена':'Назад'}</button>
          <button type="submit" className="spect-primary" disabled={confirmSeats!==null}>{editing?'Сохранить настройки':'Создать комнату'}</button></div>
      </footer>
    </form>
  </dialog>
}
