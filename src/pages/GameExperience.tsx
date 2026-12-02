import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import {
  ArrowLeft, BadgeInfo, CircleHelp, Coins, Dice5, Gem, History,
  RotateCcw, ShieldCheck, Sparkles, Star, Timer, Trophy, Undo2,
} from 'lucide-react'
import { WindowPanel } from '../components/Shell'
import { PixelButton } from '../components/ui'
import { characterImageStyle, gameCharacters, type GameId } from '../data/characters'
import './GameExperience.css'

const gameCopy: Record<GameId, { title: string; category: string; description: string; color: string; gameNote: string }> = {
  slots: { title: 'Cherry Rush', category: 'Slots', description: 'A bright little spin beneath the cherry lights.', color: 'cherry', gameNote: 'Reel layout and payouts are a visual demo; no odds are configured.' },
  blackjack: { title: 'Blackjack', category: 'Cards', description: 'Take a seat and decide when to hold.', color: 'plum', gameNote: 'Dealer behavior and blackjack rules are not configured.' },
  roulette: { title: 'Roulette', category: 'Table', description: 'Pick a spot on the wheel and follow the spin.', color: 'gold', gameNote: 'Roulette rules and payouts are not configured.' },
  poker: { title: 'Poker', category: 'Cards', description: 'A friendly table with a mixed cast of regulars.', color: 'wine', gameNote: 'Poker format and hand rules remain TBD.' },
  dice: { title: 'Dice', category: 'Quick', description: 'Choose a call, then roll two demo dice.', color: 'cherry', gameNote: 'Bet types are visual only; no probabilities or payouts are configured.' },
  wheel: { title: 'Wheel of Fortune', category: 'Quick', description: 'Meet Goro Rey and preview the prize wheel.', color: 'gold', gameNote: 'Prize values and spin rules remain TBD.' },
  crash: { title: 'Crash', category: 'Quick', description: 'Watch the flight climb, then cash out in time.', color: 'plum', gameNote: 'This demo flight uses a scripted round, not an RNG.' },
  mines: { title: 'Mines', category: 'Quick', description: 'Find safe gems and leave the hidden hazards alone.', color: 'plum', gameNote: 'The board is a scripted visual demo; odds and payouts are not configured.' },
  mahjong: { title: 'Mahjong Solitaire', category: 'Table', description: 'Match open tiles with Lao Fa at your side.', color: 'gold', gameNote: 'Current visual mode is Solitaire; the final Mahjong format is TBD.' },
}

function CharacterPortrait({ id, className = '' }: { id: GameId; className?: string }) {
  const character = gameCharacters[id]
  return <div className={'game-character-image character-crop-' + character.crop + ' character-' + id + ' ' + className} style={characterImageStyle(character)} role="img" aria-label={character.name + ', ' + character.title} />
}

function PersonaPanel({ game }: { game: GameId }) {
  const character = gameCharacters[game]
  return <section className="persona-panel">
    <CharacterPortrait id={game} />
    <div className="persona-shade" />
    <div className="persona-copy"><span><Star size={12} fill="currentColor"/> GAME HOST</span><h2>{character.name}</h2><p>{character.title}</p><q>{character.quote}</q></div>
  </section>
}

function DemoNotice({ children }: { children: ReactNode }) {
  return <p className="demo-note"><BadgeInfo size={14}/>{children}</p>
}

function SmallCard({ children, tone = '' }: { children: ReactNode; tone?: string }) {
  return <span className={'playing-card ' + tone}>{children}</span>
}

function SlotsBoard({ onResult }: { onResult: (message: string) => void }) {
  const [reels, setReels] = useState(['🍒', '7', '⭐', '🍒', '💎'])
  const [spin, setSpin] = useState(0)
  const strip = ['🍒', '7', '⭐', '💎', '🔔', '♣']
  return <div className="slots-board">
    <div className="slots-frame"><div className="slots-topline"><span>CHERRY RUSH</span><span>♡ BONUS METER</span></div><div className="slot-reels" aria-label="Slot preview reels">{reels.map((symbol, index) => <div className="slot-reel" key={index}><i>{strip[(strip.indexOf(symbol) + 4) % strip.length]}</i><b>{symbol}</b><i>{strip[(strip.indexOf(symbol) + 1) % strip.length]}</i></div>)}</div><div className="slots-controls-row"><span>BET / LINE <b>25</b></span><span>LINES <b>20</b></span><span>TOTAL BET <b>500</b></span></div></div>
    <PixelButton variant="gold" onClick={() => { const next = Array.from({ length: 5 }, (_, i) => strip[(spin * 2 + i * 3 + 1) % strip.length]); setReels(next); setSpin(spin + 1); onResult('Demo spin ' + (spin + 1) + ' complete · payout rules are TBD.') }}><Sparkles size={16}/> SPIN</PixelButton>
    <div className="game-mini-actions"><button onClick={() => onResult('Auto Spin is a visual control only.')}>AUTO SPIN</button><button onClick={() => onResult('Pay table details are not configured yet.')}>PAY TABLE</button><button onClick={() => onResult('No demo spins recorded yet.')}>HISTORY</button></div>
  </div>
}

function BlackjackBoard({ onResult }: { onResult: (message: string) => void }) {
  const [hand, setHand] = useState(['K', '8'])
  const [dealer, setDealer] = useState(['9', '?'])
  const actions = ['Hit', 'Stand', 'Double', 'Split', 'Surrender']
  return <div className="blackjack-board">
    <div className="felt-label"><span>DEALER</span><b>17</b></div>
    <div className="hand-cards dealer-cards">{dealer.map((card, index) => <SmallCard key={index} tone={card === '?' ? 'card-back' : ''}>{card}</SmallCard>)}</div>
    <div className="table-divider"><span>♡ CAZE CASINO ♡</span></div>
    <div className="hand-cards">{hand.map((card, index) => <SmallCard key={index}>{card}</SmallCard>)}</div>
    <div className="felt-label"><span>YOUR HAND</span><b>{hand.length * 8 + 3}</b></div>
    <div className="game-action-row">{actions.map(action => <button key={action} onClick={() => { if (action === 'Hit') setHand([...hand, ['2', 'J', '6', 'A'][hand.length % 4]]); if (action === 'Stand') setDealer(['9', '8']); onResult(action + ' selected · round rules are a visual demo.') }}>{action}</button>)}</div>
  </div>
}

function RouletteBoard({ onResult }: { onResult: (message: string) => void }) {
  const [selected, setSelected] = useState<number[]>([])
  const [turn, setTurn] = useState(0)
  const redNumbers = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36])
  return <div className="roulette-layout">
    <div className="roulette-wheel-wrap"><div className="roulette-pointer">▼</div><div className="roulette-wheel"><span>✦</span></div><small>EUROPEAN WHEEL · DEMO</small></div>
    <div className="roulette-bets"><div className="roulette-board"><button className="roulette-zero" onClick={() => setSelected([...selected, 0])}>0</button><div className="roulette-number-grid">{Array.from({ length: 36 }, (_, index) => index + 1).map(number => <button key={number} className={redNumbers.has(number) ? 'red' : 'black'} onClick={() => setSelected([...selected, number])}>{number}</button>)}</div></div><div className="roulette-picks"><span>Selected numbers: {selected.length ? selected.join(', ') : 'none'}</span><button onClick={() => setSelected([])}>Clear</button><button onClick={() => { const result = [7, 21, 0, 14][turn % 4]; setTurn(turn + 1); onResult('Demo spin landed on ' + result + ' · no payout was calculated.') }}>SPIN WHEEL</button></div></div>
  </div>
}

function PokerBoard({ onResult }: { onResult: (message: string) => void }) {
  const [street, setStreet] = useState(0)
  const players: GameId[] = ['roulette', 'slots', 'dice', 'blackjack']
  return <div className="poker-table">
    <div className="poker-status"><span>CASINO NIGHTS TABLE</span><b>DEMO POT · 1,250</b></div>
    <div className="poker-seats">{players.map((id, index) => <div className={'poker-seat seat-' + index} key={id}><CharacterPortrait id={id}/><b>{gameCharacters[id].name}</b><small>{index === 0 ? 'Dealer' : 'Ready'}</small></div>)}</div>
    <div className="poker-pot">POT <strong>1,250</strong></div>
    <div className="poker-community">{['A♠', 'K♥', street > 0 ? '9♦' : '✦', street > 1 ? '4♣' : '✦', street > 2 ? 'J♠' : '✦'].map((card, index) => <SmallCard key={index}>{card}</SmallCard>)}</div>
    <div className="poker-your-hand"><span>YOUR HAND</span><div><SmallCard>A♦</SmallCard><SmallCard>10♠</SmallCard></div></div>
    <div className="game-action-row poker-actions">{['Fold', 'Check', 'Call', 'Raise', 'All In'].map(action => <button key={action} onClick={() => { setStreet(Math.min(street + 1, 3)); onResult(action + ' selected · Poker rules and table are demo-only.') }}>{action}</button>)}</div>
  </div>
}

function DiceBoard({ onResult }: { onResult: (message: string) => void }) {
  const types = ['Total', 'Exact', 'Range', 'Odd / Even', 'High / Low', 'Double']
  const [type, setType] = useState('Total')
  const [roll, setRoll] = useState<[number, number]>([3, 4])
  const [turn, setTurn] = useState(0)
  return <div className="dice-board">
    <div className="dice-display"><div className="die">{roll[0]}</div><div className="die">{roll[1]}</div><span>SUM <b>{roll[0] + roll[1]}</b></span></div>
    <div className="dice-bet-types">{types.map(item => <button className={item === type ? 'selected' : ''} key={item} onClick={() => setType(item)}>{item}</button>)}</div>
    <div className="dice-prediction"><label>YOUR CALL <select aria-label="Dice prediction"><option>Over 7</option><option>Under 7</option><option>Exactly 7</option></select></label><span>BET PREVIEW <b>250 Coins</b></span></div>
    <PixelButton variant="gold" onClick={() => { const a = (turn % 6) + 1; const b = ((turn * 3 + 2) % 6) + 1; setRoll([a, b]); setTurn(turn + 1); onResult(type + ' roll preview · total ' + (a + b) + '. Odds and payouts are TBD.') }}><Dice5 size={17}/> ROLL</PixelButton>
  </div>
}

function WheelBoard({ onResult }: { onResult: (message: string) => void }) {
  const [turn, setTurn] = useState(0)
  const prizes = ['Coins', 'Bonus', 'Star', 'Mystery', 'Coins', 'Gift', 'XP', 'Lucky']
  return <div className="wheel-layout">
    <div className="fortune-wheel" style={{ transform: 'rotate(' + (turn * 396) + 'deg)' }}><div className="wheel-center">G</div>{prizes.map((prize, index) => <span key={index} style={{ transform: 'rotate(' + (index * 45) + 'deg)' }}>{prize}</span>)}</div>
    <div className="wheel-side"><div className="wheel-host-note"><Trophy size={18}/> Goro's Prize Table</div>{prizes.slice(0, 5).map((prize, index) => <div className="wheel-prize" key={prize + index}><b>{index + 1}</b><span>{prize}</span><small>DEMO PRIZE</small></div>)}<PixelButton variant="gold" onClick={() => { setTurn(turn + 1); onResult('Wheel preview spun · no prize or odds have been set.') }}>SPIN PREVIEW</PixelButton></div>
  </div>
}

function CrashBoard({ onResult }: { onResult: (message: string) => void }) {
  const [active, setActive] = useState(false)
  const [factor, setFactor] = useState(1)
  useEffect(() => {
    if (!active) return
    const timer = window.setInterval(() => setFactor(value => {
      if (value >= 2.8) {
        window.clearInterval(timer)
        setActive(false)
        onResult('Scripted demo flight ended at 2.8×.')
        return 2.8
      }
      return Number((value + 0.1).toFixed(1))
    }), 450)
    return () => window.clearInterval(timer)
  }, [active, onResult])
  return <div className={'crash-board ' + (active ? 'is-flying' : '')}>
    <div className="crash-sky"><span className="crash-cloud cloud-one">☁</span><span className="crash-cloud cloud-two">☁</span><div className="crash-graph"><svg viewBox="0 0 700 240" preserveAspectRatio="none" aria-hidden="true"><path d="M0 220 C80 205 120 197 170 175 S250 135 300 143 S390 103 445 113 S540 48 700 25" /></svg></div><strong>{factor.toFixed(2)}×</strong><small>{active ? 'FLIGHT IN PROGRESS' : 'READY FOR TAKEOFF'}</small></div>
    <div className="crash-actions"><span>Virtual bet <b>500 Coins</b></span>{active ? <PixelButton variant="gold" onClick={() => { setActive(false); onResult('Cashed out at ' + factor.toFixed(2) + '× · demo only.') }}>CASH OUT</PixelButton> : <PixelButton variant="primary" onClick={() => { setFactor(1); setActive(true); onResult('Demo flight started. Cash out before the scripted stop.') }}>PLACE BET</PixelButton>}<span>Next round <b>Preview</b></span></div>
  </div>
}

function MinesBoard({ onResult }: { onResult: (message: string) => void }) {
  const [opened, setOpened] = useState<number[]>([])
  const [ended, setEnded] = useState(false)
  const hazards = [4, 12, 21, 23]
  return <div className="mines-layout">
    <div className="mine-grid">{Array.from({ length: 25 }, (_, index) => {
      const isOpen = opened.includes(index)
      const isMine = hazards.includes(index)
      return <button aria-label={'Mine cell ' + (index + 1)} className={isOpen ? (isMine ? 'mine-hit' : 'mine-safe') : ''} key={index} disabled={ended || isOpen} onClick={() => {
        const next = [...opened, index]
        setOpened(next)
        if (isMine) { setEnded(true); onResult('Hazard found · demo round ended.') }
        else onResult('Safe tile opened · ' + next.filter(cell => !hazards.includes(cell)).length + ' safe finds. Payout rules are TBD.')
      }}>{isOpen ? isMine ? '✹' : '💎' : '✦'}</button>
    })}</div>
    <div className="mine-controls"><label>MINES <select defaultValue="4"><option>3</option><option>4</option><option>5</option><option>8</option></select></label><div><span>SAFE FINDS</span><b>{opened.filter(cell => !hazards.includes(cell)).length}</b></div><PixelButton variant="gold" disabled={!opened.length || ended} onClick={() => { setEnded(true); onResult('Round preview stopped · no payout calculated.') }}>CASH OUT</PixelButton><button className="text-action" onClick={() => { setOpened([]); setEnded(false); onResult('Fresh board preview ready.') }}><RotateCcw size={14}/> New board</button></div>
  </div>
}

function MahjongBoard({ onResult }: { onResult: (message: string) => void }) {
  const initial = ['🀇', '🀙', '🀄', '🀇', '🀐', '🀙', '🀏', '🀄', '🀐', '🀏', '🀀', '🀁', '🀀', '🀁', '🀂', '🀂', '🀃', '🀃', '🀅', '🀅']
  const [tiles, setTiles] = useState(initial.map((value, id) => ({ id, value, removed: false })))
  const [selected, setSelected] = useState<number[]>([])
  const [moves, setMoves] = useState(0)
  const choose = (id: number) => {
    if (selected.includes(id)) return
    const next = [...selected, id]
    if (next.length < 2) { setSelected(next); return }
    setMoves(moves + 1)
    const first = tiles.find(tile => tile.id === next[0])
    const second = tiles.find(tile => tile.id === id)
    if (first && second && first.value === second.value) {
      setTiles(tiles.map(tile => tile.id === next[0] || tile.id === id ? { ...tile, removed: true } : tile))
      onResult('Matching pair cleared · this is a visual Solitaire placeholder.')
    } else onResult('Those tiles do not match. Try another open pair.')
    setSelected([])
  }
  return <div className="mahjong-board"><div className="mahjong-table-top"><span>OPEN TILES · {tiles.filter(tile => !tile.removed).length}</span><span>MOVES · {moves}</span><button onClick={() => { setTiles(initial.map((value, id) => ({ id, value, removed: false }))); setSelected([]); setMoves(0); onResult('Tile layout restored.') }}><Undo2 size={14}/> RESET</button></div><div className="mahjong-tile-grid">{tiles.map(tile => tile.removed ? <span className="tile-slot" key={tile.id}/> : <button className={selected.includes(tile.id) ? 'picked' : ''} key={tile.id} onClick={() => choose(tile.id)}>{tile.value}</button>)}</div><div className="mahjong-footer"><span>Mode: Solitaire visual preview · final format TBD</span><button onClick={() => onResult('Hint preview: look for matching open tiles.')}>HINT</button></div></div>
}

function GameBoard({ game, onResult }: { game: GameId; onResult: (message: string) => void }) {
  switch (game) {
    case 'slots': return <SlotsBoard onResult={onResult}/>
    case 'blackjack': return <BlackjackBoard onResult={onResult}/>
    case 'roulette': return <RouletteBoard onResult={onResult}/>
    case 'poker': return <PokerBoard onResult={onResult}/>
    case 'dice': return <DiceBoard onResult={onResult}/>
    case 'wheel': return <WheelBoard onResult={onResult}/>
    case 'crash': return <CrashBoard onResult={onResult}/>
    case 'mines': return <MinesBoard onResult={onResult}/>
    case 'mahjong': return <MahjongBoard onResult={onResult}/>
  }
}

export default function GameExperience() {
  const { game: routeGame } = useParams()
  const location = useLocation()
  const playerAvatar = (location.state as { playerAvatar?: { name: string; character: string; frameColor: string } } | null)?.playerAvatar
  const isValidGame = routeGame !== undefined && Object.prototype.hasOwnProperty.call(gameCopy, routeGame)
  const game = (isValidGame ? routeGame : 'slots') as GameId
  const copy = gameCopy[game]
  const [bet, setBet] = useState(100)
  const [notice, setNotice] = useState('Ready when you are · this is a demo game.')
  const reportResult = useCallback((message: string) => setNotice(message), [])
  if (!isValidGame) return <Navigate to="/casino" replace/>
  return <div className="app-page playable-page">
    <WindowPanel title={copy.title} className="playable-window" action={<Link className="text-action" to="/casino"><ArrowLeft size={14}/> Back to Casino</Link>}>
      <div className="playable-heading"><span className={'game-category-tag tone-' + copy.color}>{copy.category}</span><h1>{copy.title}</h1><p>{copy.description}</p></div>
      <div className="playable-layout">
        <PersonaPanel game={game}/>
        <section className={'game-machine machine-' + game}>
          <div className="machine-heading"><span>CAZE.EXE · FRIENDLY GAME PREVIEW</span><div><i/> DEMO MODE</div></div>
          <GameBoard game={game} onResult={reportResult}/>
          <DemoNotice>{copy.gameNote}</DemoNotice>
        </section>
        <aside className="game-control-rail">
          <section className="control-widget"><h2><Coins size={16}/> Bet Controls</h2><div className="bet-stepper"><button onClick={() => setBet(Math.max(10, bet - 50))}>−</button><span><small>VIRTUAL BET</small><b>{bet.toLocaleString()} Coins</b></span><button onClick={() => setBet(bet + 50)}>+</button></div><div className="quick-bets">{[100, 250, 500, 1000].map(amount => <button className={bet === amount ? 'selected' : ''} key={amount} onClick={() => setBet(amount)}>{amount}</button>)}</div></section>
          <section className="control-widget result-widget"><h2><Sparkles size={15}/> Round Status</h2><p>{notice}</p><div className="result-meta"><span><Timer size={13}/> Session</span><b>Demo</b></div><div className="result-meta"><span><ShieldCheck size={13}/> Currency</span><b>Virtual Coins</b></div></section>
          <section className="control-widget"><h2><History size={15}/> Recent Activity</h2><div className="activity-line"><span>Preview opened</span><b>Just now</b></div><div className="activity-line"><span>Rules status</span><b>TBD</b></div><button className="quiet-link" onClick={() => setNotice('Round history is only a local visual preview.')}>View history <span>›</span></button></section>
          {playerAvatar && <div className="profile-player-mini"><span style={{ backgroundColor: playerAvatar.frameColor }}>{playerAvatar.character.slice(0, 1)}</span><div><b>{playerAvatar.name}</b><small>{playerAvatar.character} · Player avatar</small></div></div>}
          <div className="character-mini"><CharacterPortrait id={game}/><div><b>{gameCharacters[game].name}</b><span>{gameCharacters[game].title}</span></div></div>
        </aside>
      </div>
      <div className="playable-footer"><span><CircleHelp size={13}/> No real-money play. No deposits or cashouts.</span><span><Gem size={13}/> Game probabilities and final rules remain TBD.</span></div>
    </WindowPanel>
  </div>
}

