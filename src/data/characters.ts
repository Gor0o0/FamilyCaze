import placeholderWarm from '../../assets/placeholders/character-warm.svg'
import placeholderCool from '../../assets/placeholders/character-cool.svg'

export type GameId = 'slots' | 'blackjack' | 'roulette' | 'poker' | 'dice' | 'wheel' | 'crash' | 'mines' | 'mahjong'

export type GameCharacter = {
  id: GameId
  name: string
  title: string
  quote: string
  image: string
  crop: 'sheet' | 'mahjong'
}

export const gameCharacters: Record<GameId, GameCharacter> = {
  slots: {
    id: 'slots',
    name: 'Cherry Spin',
    title: 'Cherry Rush Host',
    quote: 'Spin it. Win it.',
    image: placeholderWarm,
    crop: 'sheet',
  },
  blackjack: {
    id: 'blackjack',
    name: 'Rubi Bluff',
    title: 'Blackjack Dealer',
    quote: 'Read the room. Then the cards.',
    image: placeholderCool,
    crop: 'sheet',
  },
  roulette: {
    id: 'roulette',
    name: 'Maestro Rota',
    title: 'Roulette Croupier',
    quote: 'Let the wheel tell its story.',
    image: placeholderWarm,
    crop: 'sheet',
  },
  poker: {
    id: 'poker',
    name: 'Bruno Raise',
    title: 'Poker Regular',
    quote: 'Every face tells a different story.',
    image: placeholderCool,
    crop: 'sheet',
  },
  dice: {
    id: 'dice',
    name: 'Jasper Seven',
    title: 'Dice Host',
    quote: 'Roll with me. Seven is waiting.',
    image: placeholderWarm,
    crop: 'sheet',
  },
  wheel: {
    id: 'wheel',
    name: 'Goro Rey',
    title: 'Wheel Host',
    quote: 'Spin once. Enjoy the moment.',
    image: placeholderCool,
    crop: 'sheet',
  },
  crash: {
    id: 'crash',
    name: 'Nyx Zenith',
    title: 'Crash Pilot',
    quote: 'Cash out before the clouds.',
    image: placeholderWarm,
    crop: 'sheet',
  },
  mines: {
    id: 'mines',
    name: 'Dina Mite',
    title: 'Gem Researcher',
    quote: 'Dig deep. Keep your eyes open.',
    image: placeholderCool,
    crop: 'sheet',
  },
  mahjong: {
    id: 'mahjong',
    name: 'Lao Fa',
    title: 'Mahjong Mentor',
    quote: 'Trust the tiles. One more game.',
    image: placeholderWarm,
    crop: 'mahjong',
  },
}

export const characterImageStyle = (character: GameCharacter) => ({
  backgroundImage: 'url("' + character.image + '")',
})

