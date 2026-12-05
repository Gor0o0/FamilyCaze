import { Link, useLocation } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import './GamePreview.css'

interface GamePreview {
  title: string
  board: string
  actions: string[]
  portraits: string[]
  theme: string
}

const tableGames: Record<string, GamePreview> = {
  blackjack: { title: 'Blackjack', board: 'Blackjack table', actions: ['Hit', 'Stand', 'Double', 'Split', 'Surrender'], portraits: ['blackjack'], theme: 'felt' },
  roulette: { title: 'Roulette', board: 'Roulette table', actions: ['Spin', 'Clear table'], portraits: ['roulette'], theme: 'felt' },
  poker: { title: 'Poker', board: 'Poker table', actions: ['Fold', 'Check', 'Call', 'Raise', 'All in'], portraits: ['poker-left', 'poker-center', 'poker-right'], theme: 'felt' },
  mahjong: { title: 'Mahjong', board: 'Mahjong tiles', actions: [], portraits: ['mahjong'], theme: 'jade' },
}

const games: Record<string, GamePreview> = {
  ...tableGames,
  slots: { title: 'Slots', board: 'Cherry Rush', actions: ['Spin'], portraits: ['slots'], theme: 'cherry' },
  dice: { title: 'Dice', board: 'Dice table', actions: ['Roll'], portraits: ['dice'], theme: 'wine' },
  'wheel-of-fortune': { title: 'Wheel of Fortune', board: 'Prize wheel', actions: ['Spin'], portraits: ['wheel-of-fortune'], theme: 'violet' },
  crash: { title: 'Crash', board: 'Flight display', actions: ['Place bet', 'Cash out'], portraits: ['crash'], theme: 'night' },
  mines: { title: 'Mines', board: 'Mines field', actions: ['Reveal tile', 'Cash out'], portraits: ['mines'], theme: 'plum' },
}

function CardRow({ cards }: { cards: string[] }) {
  return <div className="game-playing-cards" aria-hidden="true">
    {cards.map((card, index) => <div key={index} className={card === 'back' ? 'card-back' : /[♥♦]/.test(card) ? 'card-red' : ''}>
      {card === 'back' ? <span>✦</span> : <><b>{card.slice(0, -1)}</b><span>{card.slice(-1)}</span></>}
    </div>)}
  </div>
}

const rouletteNumbers = [3,6,9,12,15,18,21,24,27,30,33,36,2,5,8,11,14,17,20,23,26,29,32,35,1,4,7,10,13,16,19,22,25,28,31,34]
const redNumbers = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36])

function GameBoard({ game }: { game: string }) {
  switch (game) {
    case 'blackjack':
      return <div className="game-blackjack-board game-felt-outline" aria-hidden="true">
        <div><b>Dealer</b><CardRow cards={['Q♠', 'back']}/></div>
        <div><b>Your hand</b><CardRow cards={['A♥', '7♣']}/></div>
      </div>
    case 'poker':
      return <div className="game-poker-board game-felt-outline" aria-hidden="true">
        <div className="game-poker-seats">{tableGames.poker.portraits.map(portrait =>
          <img key={portrait} src={'/assets/game-hosts/' + portrait + '.webp'} alt=""/>
        )}</div>
        <CardRow cards={['K♠', '10♥', 'A♦', 'J♣', '7♥']}/>
        <CardRow cards={['Q♥', 'Q♣']}/>
      </div>
    case 'roulette':
      return <div className="game-roulette-board" aria-hidden="true">
        <img src="/assets/game-art/roulette.png" alt=""/>
        <div className="game-roulette-grid">
          <span className="roulette-zero">0</span>
          {rouletteNumbers.map(number => <span key={number} className={redNumbers.has(number) ? 'roulette-red' : ''}>{number}</span>)}
        </div>
      </div>
    case 'mahjong':
      return <div className="game-mahjong-board" aria-hidden="true">
        {['一', '三', '七', '東', '南', '西', '北', '中', '發', '白', '竹', '梅'].map((face, index) =>
          <div key={face}><span>{face}</span><small>{['◆', '✿', '●'][index % 3]}</small></div>
        )}
      </div>
    case 'slots':
      return <div className="game-reels" aria-hidden="true">
        {['♛', '7', '✦', '🍒', '🍒', '🍒', '♥', '♦', '7'].map((symbol, index) =>
          <div key={index} className={index >= 3 && index <= 5 ? 'reel-payline' : ''}>{symbol}</div>
        )}
      </div>
    case 'dice':
      return <div className="game-dice" aria-hidden="true">
        {[[1, 5, 9], [1, 3, 5, 7, 9]].map((pips, index) => <div className="game-die" key={index}>
          {Array.from({length: 9}, (_, position) => <i key={position} className={pips.includes(position + 1) ? 'is-pip' : ''}/>)}
        </div>)}
      </div>
    case 'wheel-of-fortune':
      return <div className="game-prize-wheel" aria-hidden="true">
        <span className="wheel-marker">▼</span><span className="wheel-hub">✦</span>
      </div>
    case 'crash':
      return <div className="game-flight" aria-hidden="true">
        <svg viewBox="0 0 440 200" preserveAspectRatio="none">
          <path className="flight-grid" d="M0 50h440 M0 100h440 M0 150h440 M88 0v200 M176 0v200 M264 0v200 M352 0v200"/>
          <path className="flight-line" d="M15 175C100 155 232 149 315 63"/>
        </svg>
        <img src="/assets/game-art/rocket.png" alt=""/>
      </div>
    case 'mines':
      return <div className="game-minefield" aria-hidden="true">
        {Array.from({length: 25}, (_, index) =>
          <div className={index === 7 || index === 17 ? 'minefield-gem' : ''} key={index}>{index === 7 || index === 17 ? '◆' : '·'}</div>
        )}
      </div>
    default:
      return null
  }
}

export function GamePreviewPage() {
  const slug = useLocation().pathname.split('/').pop() ?? ''
  const game = games[slug]
  if (!game) return <div className="reference-page"><p>Game preview unavailable.</p><Link to="/casino">Return to Casino</Link></div>

  const isPoker = slug === 'poker'
  return <div className="reference-page game-preview-reference" data-game-preview={slug}>
    <section className="game-preview-layout" aria-labelledby="game-preview-title">
      <header className="game-route-heading">
        <h1 id="game-preview-title">{game.title}</h1>
        <Link to="/casino"><ChevronLeft size={16} aria-hidden="true"/>Return to Casino</Link>
      </header>
      <section className="game-board-panel page-panel" aria-labelledby="game-board-title">
        <header className="page-panel-head"><h2 id="game-board-title">{game.board}</h2><span>Preview</span></header>
        <div className={'game-board game-board-' + game.theme}><GameBoard game={slug}/></div>
      </section>
      <aside className="game-preview-side">
        {!isPoker && <section className="game-host-panel page-panel" aria-label="Character artwork">
          <img src={'/assets/game-hosts/' + game.portraits[0] + '.webp'} alt=""/>
        </section>}
        <section className="game-controls-panel page-panel" aria-labelledby="game-controls-title">
          <header className="page-panel-head"><h2 id="game-controls-title">Game Controls</h2></header>
          <div className="game-controls-body">
            <p>{slug === 'mahjong' ? 'Visual preview of the tiles. The game format is still open.' : 'Visual preview. Game controls are disabled.'}</p>
            {!!game.actions.length && <div className="game-control-buttons">{game.actions.map((action, index) =>
              <button className={'action-button ' + (index === 0 ? 'gold' : 'soft')} key={action} type="button" disabled>{action}</button>
            )}</div>}
          </div>
        </section>
      </aside>
    </section>
  </div>
}
