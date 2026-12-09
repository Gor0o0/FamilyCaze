export const settingsKey = 'caze-device-preferences-v1'
export const startPages = {
  '/profile': 'Profile',
  '/casino': 'Casino',
  '/inventory': 'Inventory',
  '/mailbox': 'Mailbox',
} as const

export type Preferences = {
  startPage: keyof typeof startPages
  headerArt: boolean
  motion: 'system' | 'reduce'
}

export const defaults: Preferences = { startPage: '/profile', headerArt: true, motion: 'system' }

export function normalizePreferences(value: unknown): Preferences {
  if (!value || typeof value !== 'object') return { ...defaults }
  const v = value as Partial<Preferences>
  return {
    startPage: typeof v.startPage === 'string' && Object.hasOwn(startPages, v.startPage) ? v.startPage : defaults.startPage,
    headerArt: typeof v.headerArt === 'boolean' ? v.headerArt : defaults.headerArt,
    motion: v.motion === 'reduce' ? 'reduce' : defaults.motion,
  }
}

export function readPreferences(): Preferences {
  try { return normalizePreferences(JSON.parse(localStorage.getItem(settingsKey) ?? 'null')) }
  catch { return { ...defaults } }
}
