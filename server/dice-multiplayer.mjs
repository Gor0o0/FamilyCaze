import {diceBand,rollDice} from '../src/features/spectator-alpha/practiceRules.ts'

export const DICE_BET_MS=15000
export const DICE_RESULT_MS=4000
const presenceMs=60000
const picks=['under','seven','over']

export function initMultiplayerDice(at){
  return {stage:'betting',deadline:at+DICE_BET_MS,awakeUntil:at+presenceMs,round:1,bets:new Map(),scores:new Map(),history:[]}
}

export function touchMultiplayerDice(room,id,at){
  const game=room.diceMulti
  if(!game||!room.seats.includes(id))return false
  game.awakeUntil=at+presenceMs
  if(game.stage!=='idle')return false
  game.stage='betting'
  game.deadline=at+DICE_BET_MS
  return true
}

export function advanceMultiplayerDice(room,at,random){
  const game=room.diceMulti
  if(!game||game.deadline===null||at<game.deadline)return false
  if(game.stage==='betting'&&(game.bets.size||at<game.awakeUntil)){
    const dice=[...rollDice(random)], sum=dice[0]+dice[1]
    const results=new Map()
    for(const [id,bet] of game.bets){
      const won=diceBand(sum)===bet.pick
      const delta=won?(bet.pick==='seven'?3:1):-1
      const previous=game.scores.get(id)??{score:0,rounds:0}
      game.scores.set(id,{name:bet.name,score:previous.score+delta,rounds:previous.rounds+1})
      results.set(id,{pick:bet.pick,won,delta})
    }
    game.history=[{round:game.round,dice,sum,results},...game.history].slice(0,10)
    game.bets.clear()
    game.stage='result'
    game.deadline=at+DICE_RESULT_MS
  }else{
    if(game.stage==='result')game.round++
    game.stage=at<game.awakeUntil?'betting':'idle'
    game.deadline=game.stage==='betting'?at+DICE_BET_MS:null
  }
  room.revision++
  return true
}

export function playMultiplayerDice(room,id,body,at,check){
  const game=room.diceMulti
  check(room.seats.includes(id),'Only seated players can place a stake',403)
  check(game.stage==='betting'&&at<game.deadline&&body.round===game.round,'Ставки на этот раунд уже закрыты.')
  check(body.kind==='diceBet'||body.kind==='cancelDiceBet','Choose or cancel a prediction',400)
  if(body.kind==='cancelDiceBet')game.bets.delete(id)
  else{
    check(picks.includes(body.pick),'Choose a prediction',400)
    game.bets.set(id,{pick:body.pick,name:room.members.get(id)?.name??'Player'})
  }
}

export function multiplayerDiceView(game,id,seatIds){
  const latest=game.history[0]
  return {
    round:latest?.round??0,dice:latest?.dice,score:game.scores.get(id)?.score??0,
    history:game.history.map(row=>({round:row.round,result:row.dice.join(' + ')+' = '+row.sum,points:row.results.get(id)?.delta})),
    multiplayer:{round:game.round,stage:game.stage,deadline:game.deadline,pick:game.bets.get(id)?.pick,
      lastResult:latest?.results.get(id),placed:seatIds.filter(who=>game.bets.has(who))}
  }
}

export function multiplayerDiceProgress(game){
  return {completed:game.history[0]?.round??0,unit:'pts',scores:[...game.scores.values()].sort((a,b)=>b.score-a.score).slice(0,10)}
}
