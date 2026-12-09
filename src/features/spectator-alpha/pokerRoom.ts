export const pokerSeatCounts = [2,3,4,5,6] as const
export type PokerSeatCount = typeof pokerSeatCounts[number]

const art = '/assets/desktop-art/'
export const pokerBotCharacters = [
  {id:'goro-rey', name:'Goro Rey', portrait:art+'profileAvatar.jpg'},
  {id:'velvet', name:'Velvet', portrait:art+'character1.jpg'},
  {id:'milo', name:'Milo', portrait:art+'character2.jpg'},
  {id:'velvetrose', name:'VelvetRose', portrait:art+'velvetrose.jpg'},
  {id:'beardude', name:'BearDude', portrait:art+'beardude.jpg'},
  {id:'lotusfox', name:'LotusFox', portrait:art+'lotusfox.jpg'},
  {id:'cherryfox', name:'CherryFox', portrait:art+'cherryfox.jpg'},
  {id:'vexrogue', name:'VexRogue', portrait:art+'vexrogue.jpg'},
] as const

export const pokerBotLevels = [
  {id:'rookie',label:'Новичок',hint:'Часто уравнивает небольшие ставки, редко повышает.'},
  {id:'regular',label:'Обычный',hint:'Сравнивает силу руки с ценой колла.'},
  {id:'expert',label:'Опытный',hint:'Чаще повышает с сильной рукой, учитывает размер банка.'},
] as const

export type PokerBotLevel = typeof pokerBotLevels[number]['id']
export type PokerBotCharacter = typeof pokerBotCharacters[number]['id']
export type PokerBot = {level:PokerBotLevel; character:PokerBotCharacter}
export const pokerRules = {
  holdem:{label:'Техасский холдем (без лимита)',short:'Hold’em',limitLabel:'Без лимита',hint:'2 свои карты. Можно собрать комбинацию даже из одних общих.'},
  omaha:{label:'Омаха (пот-лимит)',short:'Omaha',limitLabel:'Пот-лимит',hint:'4 свои карты. В комбинацию идут ровно 2 свои и 3 общие. Ставки ограничены банком.'},
} as const
export type PokerRule = keyof typeof pokerRules
export const pokerHoleCount = (rule:PokerRule) => rule==='omaha' ? 4 : 2
export type PokerRoomSetup = {seats:PokerSeatCount; bots:PokerBot[]; rule?:PokerRule}
export const defaultPokerSetup:PokerRoomSetup = {seats:4,bots:[]}

export function normalizePokerSetup(setup:PokerRoomSetup, guests=0):PokerRoomSetup {
  const preferred = pokerSeatCounts.includes(setup.seats) ? setup.seats : defaultPokerSetup.seats
  const reserved = 1+Math.min(5,Math.max(0,guests))
  const seats = pokerSeatCounts.find(count=>count>=preferred && count>=reserved) ?? 6
  return {
    seats,
    ...(setup.rule==='omaha' ? {rule:'omaha' as const} : {}),
    bots:setup.bots.slice(0,seats-reserved).map((bot,index)=>({
      level:pokerBotLevels.some(option=>option.id===bot.level) ? bot.level : 'regular',
      character:pokerBotCharacters.some(option=>option.id===bot.character) ? bot.character : defaultPokerBot(index).character,
    })),
  }
}

export function defaultPokerBot(index:number):PokerBot {
  return {level:'regular',character:pokerBotCharacters[3+index%5].id}
}
