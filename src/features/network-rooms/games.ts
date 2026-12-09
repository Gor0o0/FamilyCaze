import type {BlackjackOutcome,Card} from '../spectator-alpha/blackjack'

export const gameLabels={poker:'Poker',mahjong:'Mahjong',blackjack:'Blackjack',dice:'Dice',slots:'Slots',mines:'Mines','wheel-of-fortune':'Wheel of Fortune',roulette:'Roulette',crash:'Crash'} as const
export type Game=keyof typeof gameLabels
export const isTimed=(game:Game)=>game==='roulette'||game==='crash'
export const isTable=(game:Game)=>game==='poker'||game==='blackjack'||game==='mahjong'
type Log={round:number;result:string;points?:number}[]
export type BlackjackRoundView={kind:'blackjack';round:number;done:boolean;stage?:'dealing'|'player'|'dealer'|'result';dealerHidden?:boolean;botThinking?:boolean;nextDealAt?:number|null;turn:number|null;ownCards:Card[];dealer:Card[];canDouble:boolean;outcomes:{name:string;outcome:BlackjackOutcome}[];
  players:({id:string;name:string;character?:string;bot:boolean;cards:Card[];pending:boolean;outcome?:BlackjackOutcome}|null)[]}
export type GameState=
  | {kind:'dice'|'slots'|'mines'|'wheel-of-fortune';score:number;round:number;history:Log;dice?:number[];pick?:string;symbols?:string[];sector?:number;opened:number[];hit:number|null;finished:boolean;pending:boolean;banked:boolean;spinCount:number}
  | {kind:'roulette'|'crash';round:number;done:boolean;seconds:number;slot:number|null;crashed:boolean;multiplier:number;current:boolean;pick?:string;next:boolean;nextPick?:string;landing?:number;target?:number;nextTarget?:number;points?:number;history:Log}
  | BlackjackRoundView
  | {kind:'mahjong';round:number;done:boolean;turn:number|null;ownTiles:number[];discards:number[][];wallCount:number;canWin:boolean;claiming:boolean;claimPon:boolean;chiPairs:number[][];claimTile:number|null;melds:number[][][];ownMelds:number;winner:string|null}
