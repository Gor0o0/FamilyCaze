import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Coins, Crown, Heart, Play, Plus, Search, Star } from 'lucide-react'
import { WindowPanel } from '../components/Shell'

const games = [
  ['slots', 'Cherry Rush', 'Slots', 'slot', 'Spin the reels beneath the neon lights.', '/games/slots'],
  ['blackjack', 'Blackjack', 'Cards', 'cards', 'Beat the dealer and know when to hold.', '/games/blackjack'],
  ['roulette', 'Roulette', 'Table', 'roulette', 'Place a chip and watch the wheel.', '/games/roulette'],
  ['poker', 'Poker', 'Cards', 'poker', 'Read the table and play your hand.', '/games/poker'],
  ['dice', 'Dice', 'Quick', 'dice', 'Pick a range and roll for fun.', '/games/dice'],
  ['wheel', 'Wheel of Fortune', 'Quick', 'wheel', 'Give the prize wheel a spin.', '/games/wheel'],
  ['crash', 'Crash', 'Quick', 'rocket', 'Watch the multiplier climb.', '/games/crash'],
  ['mines', 'Mines', 'Quick', 'mine', 'Reveal gems and avoid hidden hazards.', '/games/mines'],
  ['mahjong', 'Mahjong', 'Table', 'mahjong', 'Match tiles and clear the board.', '/games/mahjong'],
] as const

type GameId = typeof games[number][0]

const artFiles: Record<string, string> = {
  slot: 'slots', cards: 'blackjack', roulette: 'roulette', poker: 'poker', dice: 'dice',
  wheel: 'wheel', rocket: 'rocket', mine: 'mines', mahjong: 'mahjong', cat: 'cat',
}

const artFor = (sprite: string) => `/assets/game-art/${artFiles[sprite] ?? sprite}.png`

const winners = [
  ['LuckyKing777', '9,480,000'],
  ['CherryFox', '6,200,000'],
  ['CasinoBot_04', '4,880,000'],
  ['WinMaster.exe', '3,900,000'],
  ['StarPlayer', '3,420,000'],
]

export default function CasinoLobby() {
  const [filter, setFilter] = useState('All Games')
  const [query, setQuery] = useState('')
  const [favorites, setFavorites] = useState<GameId[]>(['slots', 'wheel', 'mines'])
  const [quickGame, setQuickGame] = useState<GameId>('slots')
  const [bet, setBet] = useState(100)
  const [banner, setBanner] = useState(0)
  const shown = useMemo(() => games.filter(game =>
    (filter === 'All Games' || (filter === 'Favorites' ? favorites.includes(game[0]) : game[2] === filter)) &&
    game[1].toLowerCase().includes(query.toLowerCase()),
  ), [filter, query, favorites])
  const favoriteGames = games.filter(game => favorites.includes(game[0]))
  const featured = [games[0], games[6], games[8]][banner]
  const quick = games.find(game => game[0] === quickGame) ?? games[0]

  const toggleFavorite = (id: GameId) => setFavorites(current =>
    current.includes(id) ? current.filter(item => item !== id) : [...current, id],
  )

  return <div className="app-page casino-page">
    <WindowPanel title="Casino Lobby" className="casino-window">
      <div className="casino-layout">
        <div className="casino-main-column">
          <section className={`casino-feature-banner feature-${featured[0]}`}>
            <img className="feature-banner-art" src={artFor(featured[3])} alt="" aria-hidden="true" />
          <Link to={featured[5]} className="feature-art-link" aria-label={`Play ${featured[1]}`}>
              <img className="feature-icon-image" src={artFor(featured[3])} alt="" />
            </Link>
            <div className="feature-banner-copy">
              <small>NEW GAME · FEATURED</small>
              <h1>{banner === 0 ? 'Cherry Rush!' : banner === 1 ? 'Crash into the stars' : 'A quiet Mahjong night'}</h1>
              <p>{banner === 0 ? 'Spin the reels and chase the lucky 7s.' : banner === 1 ? 'Catch the multiplier before it flies away.' : 'Find your calm with a tile puzzle.'}</p>
              <Link className="pixel-button pixel-button-gold" to={featured[5]}><Play size={14} /> Play {featured[1]}</Link>
            </div>
            <div className="feature-dots" aria-label="Featured games">
              {[0, 1, 2].map(index => <button key={index} className={banner === index ? 'active' : ''} aria-label={`Show featured game ${index + 1}`} onClick={() => setBanner(index)} />)}
            </div>
          </section>

          <section className="casino-catalog-panel">
            <header className="casino-section-title">
              <h2><Star size={19} fill="currentColor" /> Casino Games</h2>
              <span className="section-window-controls" aria-hidden="true"><i /><i /><i /></span>
            </header>
            <div className="catalog-tools">
              <div className="game-filters">{['All Games', 'Slots', 'Cards', 'Table', 'Quick', 'Favorites'].map(item =>
                <button className={filter === item ? 'selected' : ''} key={item} onClick={() => setFilter(item)}>{item}{item === 'Favorites' && ' ♡'}</button>,
              )}</div>
              <label className="catalog-search"><Search size={15} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search game..." /></label>
            </div>
            {shown.length ? <div className="game-catalog">{shown.map(game =>
              <article className="catalog-card" key={game[0]}>
                <button className={`favorite-toggle ${favorites.includes(game[0]) ? 'is-favorite' : ''}`} onClick={() => toggleFavorite(game[0])} aria-label={`${favorites.includes(game[0]) ? 'Remove' : 'Add'} ${game[1]} ${favorites.includes(game[0]) ? 'from' : 'to'} favorites`}>
                  <Heart size={19} fill={favorites.includes(game[0]) ? 'currentColor' : 'none'} />
                </button>
                <Link to={game[5]} className="game-art" aria-label={`Open ${game[1]}`}><img className="catalog-game-image" src={artFor(game[3])} alt="" /></Link>
                <h3><Link to={game[5]}>{game[0] === 'slots' ? game[2] : game[1]}</Link></h3>
              </article>,
            )}</div> : <div className="empty-games">No games found. Try another search or category.</div>}
          </section>
        </div>

        <aside className="casino-sidebar">
          <section className="casino-widget favorites-widget">
            <header className="casino-widget-heading"><h2><Star size={17} fill="currentColor" /> Your Favorites <Heart size={15} /></h2><button onClick={() => setFilter('Favorites')}>Manage</button></header>
            <div className="favorite-shortcuts">
              {favoriteGames.slice(0, 3).map(game => <button key={game[0]} className={`favorite-shortcut ${quickGame === game[0] ? 'active' : ''}`} title={`Quick play ${game[1]}`} onClick={() => setQuickGame(game[0])}>
                <img src={artFor(game[3])} alt="" />
              </button>)}
              <button className="favorite-add" aria-label="Browse games" onClick={() => { setFilter('All Games'); document.querySelector('.casino-catalog-panel')?.scrollIntoView({ behavior: 'smooth' }) }}><Plus size={28} /></button>
            </div>
            {favoriteGames.length === 0 && <p className="widget-empty">Tap a heart on any game to save it here.</p>}
          </section>

          <section className="casino-widget quick-play-widget">
            <header className="casino-widget-heading"><h2><Star size={17} fill="currentColor" /> Quick Play</h2></header>
            <div className="quick-play-content">
                <Link to={quick[5]} className="quick-game-art" aria-label={`Play ${quick[1]}`}><img src={artFor(quick[3])} alt="" /></Link>
              <div className="quick-play-controls"><label>Bet:</label>
                <div className="quick-bet-control"><button aria-label="Decrease bet" onClick={() => setBet(Math.max(10, bet - 50))}>−</button><b><Coins size={15} /> {bet}</b><button aria-label="Increase bet" onClick={() => setBet(bet + 50)}>+</button></div>
                <Link to={quick[5]} className="quick-play-button">Play {quick[2]} <Play size={15} fill="currentColor" /></Link>
              </div>
            </div>
          </section>

          <section className="casino-widget winners-widget">
            <header className="casino-widget-heading"><h2><Star size={17} fill="currentColor" /> Top Winners <small>This Week</small></h2></header>
            <ol className="winner-list">{winners.map(([name, amount], index) => <li key={name}>
              {index < 3 ? <Crown className={`winner-crown crown-${index + 1}`} size={18} fill="currentColor" /> : <span className="winner-rank">{index + 1}</span>}
              <b>{name}</b><strong><Coins size={14} /> {amount}</strong>
            </li>)}</ol>
            <Link className="winner-link" to="/leaderboard">View Full Leaderboard <ChevronRight size={15} /></Link>
          </section>
        </aside>

        <div className="casino-promo-row">
          <Link to="/tasks" className="casino-promo daily-wheel-promo"><img className="promo-strip-image" src="/assets/casino-reference/daily-wheel-promo.png" alt="" aria-hidden="true" /><span className="promo-art"><img src={artFor('cat')} alt="" /></span><span><small>DAILY REWARD</small><b>Daily Wheel</b><em>Spin now! ♡</em></span><ChevronRight /></Link>
          <Link to="/tasks" className="casino-promo daily-tasks-promo"><img className="promo-strip-image" src="/assets/casino-reference/daily-tasks-promo.png" alt="" aria-hidden="true" /><span className="promo-emoji">📋</span><span><small>GET BONUS COINS</small><b>Daily Tasks</b><em>Complete tasks and earn coins!</em></span><ChevronRight /></Link>
          <Link to="/events" className="casino-promo events-promo"><img className="promo-strip-image" src="/assets/casino-reference/events-promo.png" alt="" aria-hidden="true" /><span className="promo-emoji">🎁</span><span><small>LIMITED-TIME REWARDS</small><b>Events</b><em>Winter Event Live!</em></span><ChevronRight /></Link>
        </div>
      </div>
    </WindowPanel>
  </div>
}
