import { isNatural, type BlackjackHand } from './blackjack.ts'
import {slotCombination,wheelPoints} from './practiceRules.ts'

export type SpecialGame='poker'|'blackjack'|'mahjong'|'dice'|'slots'|'mines'|'wheel-of-fortune'|'roulette'|'crash'
export type SpecialCue={key:string; title:string; detail:string}
const cue=(key:number,title:string,detail:string):SpecialCue=>({key:String(key),title,detail})

export function soloSpecial(room:{
  id:'dice'|'slots'|'mines'|'wheel-of-fortune';round:number;
  dice?:readonly number[]|null;dicePick?:string;symbols?:readonly string[];
  sector?:number;opened:readonly number[];safeCells:number;hit:number|null;
}):SpecialCue|null {
  if(!room.round) return null
  switch(room.id) {
    case 'dice': return room.dice?.[0]===6 && room.dice[1]===6 && room.dicePick==='over'
      ? cue(room.round,'ДВЕ ШЕСТЁРКИ!','12 на кубиках · прогноз верный') : null
    case 'slots': return room.symbols && slotCombination(room.symbols)===3
      ? cue(room.round,'ТРИ В РЯД!',room.symbols.join('  ')) : null
    case 'mines': return room.hit===null && room.opened.length===room.safeCells
      ? cue(room.round,'ПОЛЕ ЧИСТО!',`${room.safeCells} безопасные клетки открыты`) : null
    case 'wheel-of-fortune': return room.sector!==undefined && wheelPoints[room.sector]===Math.max(...wheelPoints)
      ? cue(room.round,'ГЛАВНЫЙ СЕКТОР!',`+${wheelPoints[room.sector]} очков`) : null
  }
}

export function blackjackSpecial(round:number,hand?:BlackjackHand):SpecialCue|null {
  return hand?.outcome==='player' && isNatural(hand.player)
    ? cue(round,'БЛЭКДЖЕК!','21 с первых двух карт') : null
}

export function mahjongSpecial(round:number,ready:boolean):SpecialCue|null {
  return ready ? cue(round,'ТЭНПАЙ!','Одна кость до полной руки') : null
}

export function timedSpecial(id:'roulette'|'crash',round:number,result:boolean,number:number,landing?:number):SpecialCue|null {
  if(id==='roulette') return result && number===0 ? cue(round,'ЗЕРО!','Шарик на зелёном секторе') : null
  return landing!==undefined && landing>=2 ? cue(round,'ТОЧНЫЙ ВЫХОД!',`Полёт завершён на ×${landing.toFixed(2)}`) : null
}
