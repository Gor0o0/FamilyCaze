import type {DicePick} from '../spectator-alpha/practiceRules'
import type {BlackjackOutcome,Card} from '../spectator-alpha/blackjack'

export const gameLabels={poker:'Poker',mahjong:'Mahjong',blackjack:'Blackjack',dice:'Dice',slots:'Slots',mines:'Mines','wheel-of-fortune':'Wheel of Fortune',roulette:'Roulette',crash:'Crash'} as const
export type Game=keyof typeof gameLabels
export const isTimed=(game:Game)=>game==='roulette'||game==='crash'
export const isTable=(game:Game)=>game==='poker'||game==='blackjack'||game==='mahjong'
export type MultiplayerDice={round:number;stage:'betting'|'result'|'idle';deadline:number|null;pick?:DicePick;lastResult?:{pick:DicePick;won:boolean;delta:number};placed:string[]}
export type MinesLobby={
  personal:boolean;fieldRevision?:number;
  players:{id:string;name:string;character?:string;mine:boolean;host:boolean;status:'ready'|'playing'|'lost'|'banked'|'cleared';points?:number}[]
}
type Log={round:number;result:string;points?:number}[]
export type BlackjackRoundView={kind:'blackjack';round:number;done:boolean;stage?:'dealing'|'player'|'dealer'|'result';dealerHidden?:boolean;botThinking?:boolean;nextDealAt?:number|null;turn:number|null;ownCards:Card[];dealer:Card[];canDouble:boolean;outcomes:{name:string;outcome:BlackjackOutcome}[];
  players:({id:string;name:string;character?:string;bot:boolean;cards:Card[];pending:boolean;outcome?:BlackjackOutcome}|null)[]}
export type RoulettePlayer={id:string;name:string;character?:string;host:boolean;mine:boolean;active:boolean;queued:boolean;points?:number}
export type GameState=
  | {kind:'dice'|'slots'|'mines'|'wheel-of-fortune';score:number;round:number;history:Log;dice?:number[];multiplayer?:MultiplayerDice;rerolledDie?:number;pick?:string;symbols?:string[];slotsReelTurns?:number[];slotsLastHeld?:number[];sector?:number;opened:number[];hit:number|null;visibleMines?:number[];minesLobby?:MinesLobby;finished:boolean;pending:boolean;banked:boolean;spinCount:number}
  | {kind:'roulette'|'crash';round:number;done:boolean;seconds:number;slot:number|null;crashed:boolean;multiplier:number;current:boolean;roulettePlayers?:RoulettePlayer[];pick?:string;next:boolean;nextPick?:string;landing?:number;target?:number;nextTarget?:number;points?:number;history:Log}
  | BlackjackRoundView
  | {kind:'mahjong';round:number;done:boolean;turn:number|null;ownTiles:number[];discards:number[][];wallCount:number;canWin:boolean;claiming:boolean;claimPon:boolean;chiPairs:number[][];claimTile:number|null;melds:number[][][];ownMelds:number;winner:string|null}
