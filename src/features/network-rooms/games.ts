export const gameLabels={poker:'Poker',mahjong:'Mahjong',blackjack:'Blackjack',dice:'Dice',slots:'Slots',mines:'Mines','wheel-of-fortune':'Wheel of Fortune',roulette:'Roulette',crash:'Crash'} as const
export type Game=keyof typeof gameLabels
export const isTimed=(game:Game)=>game==='roulette'||game==='crash'
export const isTable=(game:Game)=>game==='poker'||game==='blackjack'||game==='mahjong'
type Log={round:number;result:string;points?:number}[]
export type GameState=
  | {kind:'dice'|'slots'|'mines'|'wheel-of-fortune';score:number;round:number;history:Log;dice?:number[];pick?:string;symbols?:string[];sector?:number;opened:number[];hit:number|null;finished:boolean;pending:boolean;banked:boolean;spinCount:number}
  | {kind:'roulette'|'crash';round:number;done:boolean;seconds:number;slot:number|null;crashed:boolean;multiplier:number;current:boolean;pick?:string;next:boolean;nextPick?:string;landing?:number;target?:number;nextTarget?:number;points?:number;history:Log}
  | {kind:'blackjack';round:number;done:boolean;turn:number|null;ownCards:string[];dealer:string[];canDouble:boolean;outcomes:{name:string;outcome:string}[]}
  | {kind:'mahjong';round:number;done:boolean;turn:number|null;ownTiles:number[];discards:number[][];wallCount:number;canWin:boolean;claiming:boolean;claimPon:boolean;chiPairs:number[][];claimTile:number|null;melds:number[][][];ownMelds:number;winner:string|null}
