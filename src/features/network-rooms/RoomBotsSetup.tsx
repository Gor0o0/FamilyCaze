import {Bot,Plus,X} from 'lucide-react'
import {defaultPokerBot,pokerBotCharacters,pokerBotLevels,type PokerBot} from '../spectator-alpha/pokerRoom'
import {isTable,type Game} from './games'

const hints={
  blackjack:'Новичок чаще берёт карту. Опытный учитывает открытую карту дилера и может удвоить.',
  mahjong:'Новичок сбрасывает случайные плитки. Опытный сохраняет пары и последовательности.',
}
export function RoomBotsSetup({game,capacity,bots,onChange,disabled=false}:{
  game:Game;capacity:number;bots:PokerBot[];onChange:(bots:PokerBot[])=>void;disabled?:boolean
}){
  if(!isTable(game))return null
  const free=capacity-1-bots.length
  function update(index:number,change:Partial<PokerBot>){onChange(bots.map((bot,i)=>i===index?{...bot,...change}:bot))}
  return <section className="poker-setup-bots network-bot-setup" aria-label="Bots">
    <div className="poker-setup-section-head"><h3><Bot size={17} aria-hidden="true"/> Боты за столом</h3>
      <button className="spect-secondary" type="button" disabled={disabled||free===0} onClick={()=>onChange([...bots,defaultPokerBot(bots.length)])}>
        <Plus size={14} aria-hidden="true"/> Добавить бота
      </button>
    </div>
    <p className="poker-setup-caption" role="status">Боты: {bots.length} · Свободно для гостей: {free}</p>
    {!bots.length && <p className="poker-setup-caption">Можно оставить все свободные места для друзей.</p>}
    {bots.length>0&&game!=='poker'&&game in hints&&<p className="poker-setup-caption">{hints[game as keyof typeof hints]}</p>}
    {bots.map((bot,index)=>{
      const portrait=pokerBotCharacters.find(item=>item.id===bot.character)
      return <fieldset className="poker-setup-bot" key={index} disabled={disabled}>
        <legend className="poker-setup-sr">Бот {index+1}</legend>
        <div className="poker-setup-persona"><img src={portrait?.portrait} alt=""/><div><span>БОТ {index+1}</span><b>{portrait?.name}</b></div></div>
        <label>Сложность<select value={bot.level} aria-label={'Сложность бота '+(index+1)} onChange={e=>update(index,{level:e.target.value as PokerBot['level']})}>
          {pokerBotLevels.map(level=><option key={level.id} value={level.id}>{level.label}</option>)}
        </select></label>
        <label>Персонаж<select value={bot.character} aria-label={'Персонаж бота '+(index+1)} onChange={e=>update(index,{character:e.target.value as PokerBot['character']})}>
          {pokerBotCharacters.map(character=><option key={character.id} value={character.id}>{character.name}</option>)}
        </select></label>
        <button className="spect-secondary poker-setup-remove" type="button" aria-label={'Убрать бота '+(index+1)} onClick={()=>onChange(bots.filter((_,i)=>i!==index))}><X size={15}/></button>
        {game==='poker'&&<small>{pokerBotLevels.find(level=>level.id===bot.level)?.hint}</small>}
      </fieldset>
    })}
  </section>
}
