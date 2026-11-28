import slotsSheet from '../../РЕФЕРЕНСЫ/Slots.jpg'
import blackjackSheet from '../../РЕФЕРЕНСЫ/БлекДЖек.jpg'
import rouletteSheet from '../../РЕФЕРЕНСЫ/Рулетка.jpg'
import pokerSheet from '../../РЕФЕРЕНСЫ/Покер.jpg'
import diceSheet from '../../РЕФЕРЕНСЫ/Кости.jpg'
import wheelSheet from '../../РЕФЕРЕНСЫ/Колесо Фортуны.jpg'
import crashSheet from '../../РЕФЕРЕНСЫ/Краш.jpg'
import minesSheet from '../../РЕФЕРЕНСЫ/Майнер.jpg'
import mahjongSheet from '../../РЕФЕРЕНСЫ/Маджонг.jpg'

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
    image: slotsSheet,
    crop: 'sheet',
  },
  blackjack: {
    id: 'blackjack',
    name: 'Rubi Bluff',
    title: 'Blackjack Dealer',
    quote: 'Read the room. Then the cards.',
    image: blackjackSheet,
    crop: 'sheet',
  },
  roulette: {
    id: 'roulette',
    name: 'Maestro Rota',
    title: 'Roulette Croupier',
    quote: 'Let the wheel tell its story.',
    image: rouletteSheet,
    crop: 'sheet',
  },
  poker: {
    id: 'poker',
    name: 'Bruno Raise',
    title: 'Poker Regular',
    quote: 'Every face tells a different story.',
    image: pokerSheet,
    crop: 'sheet',
  },
  dice: {
    id: 'dice',
    name: 'Jasper Seven',
    title: 'Dice Host',
    quote: 'Roll with me. Seven is waiting.',
    image: diceSheet,
    crop: 'sheet',
  },
  wheel: {
    id: 'wheel',
    name: 'Goro Rey',
    title: 'Wheel Host',
    quote: 'Spin once. Enjoy the moment.',
    image: wheelSheet,
    crop: 'sheet',
  },
  crash: {
    id: 'crash',
    name: 'Nyx Zenith',
    title: 'Crash Pilot',
    quote: 'Cash out before the clouds.',
    image: crashSheet,
    crop: 'sheet',
  },
  mines: {
    id: 'mines',
    name: 'Dina Mite',
    title: 'Gem Researcher',
    quote: 'Dig deep. Keep your eyes open.',
    image: minesSheet,
    crop: 'sheet',
  },
  mahjong: {
    id: 'mahjong',
    name: 'Lao Fa',
    title: 'Mahjong Mentor',
    quote: 'Trust the tiles. One more game.',
    image: mahjongSheet,
    crop: 'mahjong',
  },
}

export const characterImageStyle = (character: GameCharacter) => ({
  backgroundImage: 'url("' + character.image + '")',
})

