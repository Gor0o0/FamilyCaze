import type { LucideIcon } from 'lucide-react'
import {
  Award, Bell, CalendarDays, CassetteTape, CircleUserRound, Coins, Crown,
  Dice5, Gamepad2, Gift, Home, Mail, Medal, Settings, ShoppingBag,
  Sparkles, Star, Store, Trophy, Users, WandSparkles,
} from 'lucide-react'

export type NavItem = { label: string; path: string; icon: LucideIcon; badge?: string }

export const navItems: NavItem[] = [
  { label: 'Profile', path: '/profile', icon: Home },
  { label: 'Casino', path: '/casino', icon: Dice5 },
  { label: 'Game Rooms', path: '/rooms', icon: Gamepad2 },
  { label: 'Friends', path: '/friends', icon: Users },
  { label: 'Mailbox', path: '/mailbox', icon: Mail, badge: '3' },
  { label: 'Inventory', path: '/inventory', icon: ShoppingBag },
  { label: 'Shop', path: '/shop', icon: Store },
  { label: 'Premium', path: '/premium', icon: Crown },
  { label: 'Battle Pass', path: '/battle-pass', icon: CassetteTape },
  { label: 'Events', path: '/events', icon: CalendarDays },
  { label: 'Tasks', path: '/tasks', icon: Gift },
  { label: 'Leaderboard', path: '/leaderboard', icon: Trophy },
  { label: 'Achievements', path: '/achievements', icon: Medal },
  { label: 'Settings', path: '/settings', icon: Settings },
]

export const profileStats = [
  { label: 'Games Played', value: '1,248', icon: Gamepad2 },
  { label: 'Total Winnings', value: '3,580,200', icon: Trophy },
  { label: 'Biggest Win', value: '480,000', icon: Sparkles },
  { label: 'Win Rate', value: '54.2%', icon: Award },
  { label: 'Login Streak', value: '12 days', icon: CalendarDays },
  { label: 'Friends', value: '27', icon: Users },
]

export const achievements = [
  { label: 'Lucky 7', icon: '🎰', color: 'red' },
  { label: 'Dice Darling', icon: '🎲', color: 'cream' },
  { label: 'High Roller', icon: '👑', color: 'gold' },
  { label: 'Four Leaf', icon: '☘️', color: 'green' },
  { label: 'Star Player', icon: '⭐', color: 'plum' },
]

export const favoriteGames = [
  { label: 'Slots', icon: '🎰', color: 'cherry', route: '/casino' },
  { label: 'Blackjack', icon: '🂡', color: 'wine', route: '/casino' },
  { label: 'Roulette', icon: '🎡', color: 'gold', route: '/casino' },
  { label: 'Crash', icon: '📈', color: 'blue', route: '/casino' },
  { label: 'Mines', icon: '💣', color: 'plum', route: '/casino' },
]

export const headerActions = { mail: Mail, notifications: Bell, account: CircleUserRound, coins: Coins, premium: Crown, star: Star, wand: WandSparkles }
