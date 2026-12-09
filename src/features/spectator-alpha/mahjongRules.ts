export type MahjongHand = {
  hands:number[][]; wall:number[]; discards:number[][]; turn:number;
  phase:'discard'|'claim'|'done'; winner:number|null;
  claimTile:number|null; drawnTile:number|null; winBy:'draw'|'discard'|null;
  readyOnDiscard?:true;
}
const tileCount=34
export function mahjongWall(random=Math.random) {
  const tiles=Array.from({length:136},(_,i)=>Math.floor(i/4))
  for(let i=tiles.length-1;i>0;i--) {
    const j=Math.floor(random()*(i+1))
    ;[tiles[i],tiles[j]]=[tiles[j],tiles[i]]
  }
  return tiles
}
const sort=(tiles:number[])=>tiles.sort((a,b)=>a-b)
function melds(counts:number[]):boolean {
  const first=counts.findIndex(count=>count>0)
  if(first<0) return true
  if(counts[first]>=3) {
    counts[first]-=3
    const solved=melds(counts)
    counts[first]+=3
    if(solved) return true
  }
  if(first>=27 || first%9>=7 || !counts[first+1] || !counts[first+2]) return false
  counts[first]--;counts[first+1]--;counts[first+2]--
  const solved=melds(counts)
  counts[first]++;counts[first+1]++;counts[first+2]++
  return solved
}

export function mahjongComplete(tiles:readonly number[],openMelds=0) {
  if(!Number.isInteger(openMelds)||openMelds<0||openMelds>4||tiles.length!==14-3*openMelds) return false
  const counts=Array<number>(tileCount).fill(0)
  for(const tile of tiles) {
    if(!Number.isInteger(tile) || tile<0 || tile>=tileCount || ++counts[tile]>4) return false
  }
  if(!openMelds&&counts.filter(n=>n===2).length===7) return true
  const orphans=[0,8,9,17,18,26,27,28,29,30,31,32,33]
  if(!openMelds&&orphans.every(tile=>counts[tile]>0)) return true
  for(let i=0;i<tileCount;i++) {
    if(counts[i]<2) continue
    counts[i]-=2
    const solved=melds(counts)
    counts[i]+=2
    if(solved) return true
  }
  return false
}
// Readiness is evaluated from the player's own 13 tiles, before any bot draw.
export function mahjongReady(tiles:readonly number[],openMelds=0) {
  return tiles.length===13-3*openMelds && Array.from({length:tileCount},(_,tile)=>tile)
    .some(tile=>mahjongComplete([...tiles,tile],openMelds))
}

export function startMahjong(wall:readonly number[],opener=0):MahjongHand {
  if(wall.length<53) throw new RangeError('Mahjong needs four hands and a draw')
  const hands=Array.from({length:4},(_,i)=>sort(wall.slice(i*13,(i+1)*13)))
  return drawTile({hands,wall:wall.slice(52),discards:[[],[],[],[]],turn:0,phase:'discard',winner:null,
    claimTile:null,drawnTile:null,winBy:null},opener)
}
function end(hand:MahjongHand,winner:number|null,winBy:MahjongHand['winBy']):MahjongHand {
  return {...hand,phase:'done',winner,winBy}
}
export function drawTile(hand:MahjongHand,turn:number):MahjongHand {
  const [tile,...wall]=hand.wall
  if(tile===undefined) return end(hand,null,null)
  return {...hand,turn,wall,hands:hand.hands.map((cards,i)=>i===turn?sort([...cards,tile]):cards),
    phase:'discard',drawnTile:tile,claimTile:null}
}
export function toss(hand:MahjongHand,seat:number,index:number):MahjongHand {
  const tile=hand.hands[seat][index]
  return {...hand,drawnTile:null,claimTile:tile,hands:hand.hands.map((tiles,i)=>i===seat?tiles.filter((_,at)=>at!==index):tiles),
    discards:hand.discards.map((tiles,i)=>i===seat?[...tiles,tile]:tiles)}
}
export function canClaim(hand:MahjongHand,seat:number,tile:number,openMelds=0){
  return !hand.discards[seat].includes(tile) && mahjongComplete([...hand.hands[seat],tile],openMelds)
}
function botDiscard(tiles:readonly number[]) {
  const score=(n:number)=>tiles.reduce((v,t)=>{
    if(t===n) return v+4
    if(n>=27 || Math.floor(n/9)!==Math.floor(t/9)) return v
    const d=Math.abs(n-t)
    return v+(d===1?2:d===2?1:0)
  },0)
  return tiles.reduce((low,t,i)=>score(t)<score(tiles[low])?i:low,0)
}
function afterDiscard(hand:MahjongHand):MahjongHand {
  const tile=hand.claimTile!
  for(let offset=1;offset<=3;offset++){
    const seat=(hand.turn+offset)%4
    if(canClaim(hand,seat,tile)) return seat===0 ? {...hand,phase:'claim'} : end(hand,seat,'discard')
  }
  return bots(drawTile(hand,(hand.turn+1)%4))
}
function bots(hand:MahjongHand):MahjongHand {
  if(hand.phase==='done' || hand.turn===0) return hand
  const tiles=hand.hands[hand.turn]
  if(mahjongComplete(tiles)) return end(hand,hand.turn,'draw')
  return afterDiscard(toss(hand,hand.turn,botDiscard(tiles)))
}
export function mahjongDiscard(hand:MahjongHand,index:number) {
  if(hand.turn!==0 || hand.phase!=='discard' || !Number.isInteger(index) || hand.hands[0][index]===undefined) return hand
  const discarded=toss(hand,0,index)
  if(!discarded.readyOnDiscard && mahjongReady(discarded.hands[0])) discarded.readyOnDiscard=true
  return afterDiscard(discarded)
}
export function mahjongWin(hand:MahjongHand) {
  if(hand.phase==='claim') return end(hand,0,'discard')
  return hand.phase==='discard' && hand.turn===0 && mahjongComplete(hand.hands[0]) ? end(hand,0,'draw') : hand
}
export function mahjongPass(hand:MahjongHand) {
  // Passing a winning tile also lets the remaining seats consider that discard.
  if(hand.phase!=='claim' || hand.claimTile===null) return hand
  for(let offset=(4-hand.turn)%4+1;offset<=3;offset++){
    const seat=(hand.turn+offset)%4
    if(canClaim(hand,seat,hand.claimTile)) return end(hand,seat,'discard')
  }
  return bots(drawTile(hand,(hand.turn+1)%4))
}

const honors=['東','南','西','北','白','發','中']
const honorNames=['Восток','Юг','Запад','Север','Белый дракон','Зелёный дракон','Красный дракон']
const suits=['символы','круги','бамбук']
export function tileFace(tile:number) {
  return tile>=27 ? {rank:honors[tile-27],mark:'',name:honorNames[tile-27]} :
    {rank:String(tile%9+1),mark:['萬','●','竹'][Math.floor(tile/9)],name:`${tile%9+1} · ${suits[Math.floor(tile/9)]}`}
}
