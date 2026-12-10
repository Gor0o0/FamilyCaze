export type DicePick='under'|'seven'|'over'
export const diceLabels={under:'Меньше 7',seven:'Ровно 7',over:'Больше 7'}
export const MAX_SLOTS_ROOM_ATTENDEES=8
export const slotSymbols=['★','7','♥','◆','♣','♠'] as const
export const wheelPoints=[5,7,4,3,6,5,4,2] as const
export function rollDice(random=Math.random) {
  return [1+Math.floor(random()*6),1+Math.floor(random()*6)] as const
}
export function diceBand(sum:number):DicePick {
  return sum<7?'under':sum===7?'seven':'over'
}
export function spinSlots(random=Math.random) {
  return Array.from({length:3},()=>slotSymbols[Math.floor(random()*slotSymbols.length)])
}
export function slotCombination(symbols:readonly string[]) {
  const count=new Set(symbols).size
  return symbols.length!==3?0:count===1?3:count===2?2:0
}
export function dealMines(first:number,count=3,random=Math.random) {
  const tiles=Array.from({length:25},(_,i)=>i).filter(i=>i!==first)
  for(let i=0;i<count;i++) {
    const j=i+Math.floor(random()*(tiles.length-i))
    ;[tiles[i],tiles[j]]=[tiles[j],tiles[i]]
  }
  return tiles.slice(0,count)
}
export function spinWheel(random=Math.random) {return Math.floor(random()*wheelPoints.length)}
const redNumbers=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36])
export const rouletteColor=(number:number)=>number===0?'green':redNumbers.has(number)?'red':'black'
export type RoulettePick='red'|'black'|'green'
export const rouletteLabels={red:'Красное',black:'Чёрное',green:'Зеро'}
export function flightMultiplier(milliseconds:number) {
  return Math.floor(100*Math.exp(Math.max(0,milliseconds)/4900))/100
}
// Stable per-round sample: derived from a random seed for this local session.
export function roundSample(seed:number, round:number) {
  let x=(seed+Math.imul(round,0x9e3779b1))>>>0
  x=Math.imul(x^(x>>>16),0x21f0aaad)
  x=Math.imul(x^(x>>>15),0x735a2d97)
  return ((x^(x>>>15))>>>0)/4294967296
}
export function crashAfter(sample:number) {return 1000+Math.floor(7700*sample*sample)}
