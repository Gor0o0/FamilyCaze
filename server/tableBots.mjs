import {cardTotal} from '../src/features/spectator-alpha/blackjack.ts'

// Only visible cards and the bot's own hand influence its decisions.
export function blackjackBotMove(state,seat,level,random){
  const cards=state.hands[seat]
  const total=cardTotal(cards)
  const dealer=cardTotal(state.dealer.slice(0,1))
  if(level==='expert' && cards.length===2 && (total===11 && dealer<=10 || total===10 && dealer<=9))return {kind:'double'}
  if(level==='rookie')return {kind:total<15 || total<18 && random()<.65?'hit':'stand'}
  return {kind:total<(dealer>=7||level!=='expert'?17:13)?'hit':'stand'}
}

export function mahjongBotMove(view,level,random){
  if(view.canWin)return {kind:'win'}
  if(view.claiming){
    if(level!=='rookie'&&view.claimPon)return {kind:'pon'}
    if(level==='expert'&&view.chiPairs.length)return {kind:'chi',choice:0}
    return {kind:'pass'}
  }
  const tiles=view.ownTiles
  if(level==='rookie')return {kind:'discard',index:Math.floor(random()*tiles.length)}
  const counts=Array.from({length:34},(_,tile)=>tiles.filter(v=>v===tile).length)
  function value(tile){
    let result=(counts[tile]-1)*4
    if(tile<27){
      for(const delta of [-2,-1,1,2]){
        const peer=tile+delta
        if(peer>=0&&Math.floor(peer/9)===Math.floor(tile/9)&&counts[peer])result+=Math.abs(delta)===1?2:1
      }
      if(level==='expert'){
        for(const start of [tile-2,tile-1,tile]){
          if(start>=0&&Math.floor(start/9)===Math.floor(tile/9)&&Math.floor((start+2)/9)===Math.floor(tile/9)&&counts[start]&&counts[start+1]&&counts[start+2])result+=5
        }
      }
    }
    return result
  }
  const values=tiles.map(value),best=Math.min(...values)
  const candidates=tiles.flatMap((_,i)=>values[i]===best?[i]:[])
  return {kind:'discard',index:candidates[Math.floor(random()*candidates.length)]}
}
