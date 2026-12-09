import {rouletteColor} from '../spectator-alpha/practiceRules.ts'

export const roulettePredictions={
  red:'Red',black:'Black',green:'Zero',odd:'Odd',even:'Even',
  'first-dozen':'1–12','second-dozen':'13–24','third-dozen':'25–36',number:'Exact number'
} as const
export const wheelPredictions={low:'Low · points 2–4',high:'High · points 5–7',peak:'Peak · exactly 7'} as const
export const matchRules={
  poker:'Chip stacks carry over. The match ends when only one player has chips.',
  blackjack:'Beat the dealer. A win is +2, a draw +1, and Double doubles that hand’s points.',
  mahjong:'Call Pon or Chi to open a set, or pass. Seats rotate; a win by draw is +3, on a discard +2.',
  dice:'Pick the total band, then keep the result or reroll exactly one die. Exact seven scores more.',
  slots:'Spin first, then collect or keep up to two reels and respin once.',
  mines:'Lock in the points from safe tiles before a mine wipes this field’s gain.',
  'wheel-of-fortune':'Predict the sector’s value. Keep your result or risk a second spin.',
  roulette:'Choose color, parity, a dozen, or an exact number; narrower predictions score more.',
  crash:'Land manually or set an automatic target. A safe landing earns points based on the multiplier.'
} as const

export function roulettePredictionPoints(pick:string|undefined,slot:number){
  if(pick===undefined || !Number.isInteger(slot) || slot<0 || slot>36)return 0
  if(/^n:(?:[0-9]|[12][0-9]|3[0-6])$/.test(pick))return slot===Number(pick.slice(2))?12:0
  if(pick==='green')return slot===0?8:0
  if(slot===0)return 0
  if(pick==='red'||pick==='black')return rouletteColor(slot)===pick?2:0
  if(pick==='odd'||pick==='even')return (slot%2===1)===(pick==='odd')?2:0
  if(pick==='first-dozen')return slot<=12?3:0
  if(pick==='second-dozen')return slot>=13&&slot<=24?3:0
  if(pick==='third-dozen')return slot>=25?3:0
  return 0
}
export function displayPrediction(pick:string|undefined){
  if(!pick)return ''
  if(pick.startsWith('n:'))return 'Number '+pick.slice(2)
  return roulettePredictions[pick as keyof typeof roulettePredictions]??pick
}
