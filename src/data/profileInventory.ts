import type { GameId } from './characters'

export type ProfileCosmeticKind = 'avatar' | 'frame'

export type ProfileAvatar = {
  id: string
  name: string
  mark: string
  tone: string
  gameId?: GameId
  art?: string
}

export type ProfileFrame = {
  id: string
  name: string
  mark: string
  color: string
}

export type ProfileInventory = {
  avatarIds: string[]
  frameIds: string[]
  selectedAvatarId: string
  selectedFrameId: string
}

export const profileAvatars: ProfileAvatar[] = [
  { id: 'goro-rey', name: 'Goro Rey', mark: '♛', tone: 'gold', gameId: 'wheel' },
  { id: 'velvet', name: 'Velvet', mark: '♠', tone: 'plum', gameId: 'poker' },
  { id: 'milo', name: 'Milo', mark: '♥', tone: 'pink', gameId: 'slots' },
  { id: 'caze-avatar', name: 'Caze Avatar', mark: '🐱', tone: 'cherry', art: '/assets/game-art/cat.png' },
]

export const profileFrames: ProfileFrame[] = [
  { id: 'classic-frame', name: 'Classic Frame', mark: '✦', color: '#e63770' },
  { id: 'slot-frame', name: 'Slot Frame', mark: '🎰', color: '#e7a12d' },
]

const storageKey = 'caze-profile-inventory-v1'
export const profileInventoryEvent = 'caze-profile-inventory-change'
const defaultAvatarId = 'goro-rey'
const defaultFrameId = 'classic-frame'

function normalizeInventory(value: Partial<ProfileInventory> = {}): ProfileInventory {
  const avatarIds = [...new Set([
    defaultAvatarId,
    ...(Array.isArray(value.avatarIds) ? value.avatarIds.filter(id => profileAvatars.some(avatar => avatar.id === id)) : []),
  ])]
  const frameIds = [...new Set([
    defaultFrameId,
    ...(Array.isArray(value.frameIds) ? value.frameIds.filter(id => profileFrames.some(frame => frame.id === id)) : []),
  ])]
  return {
    avatarIds,
    frameIds,
    selectedAvatarId: avatarIds.includes(value.selectedAvatarId ?? '') ? value.selectedAvatarId! : defaultAvatarId,
    selectedFrameId: frameIds.includes(value.selectedFrameId ?? '') ? value.selectedFrameId! : defaultFrameId,
  }
}

export function readProfileInventory(): ProfileInventory {
  if (typeof window === 'undefined') return normalizeInventory()
  try {
    const stored = window.localStorage.getItem(storageKey)
    const parsed: unknown = stored ? JSON.parse(stored) : {}
    return normalizeInventory(parsed && typeof parsed === 'object' ? parsed as Partial<ProfileInventory> : {})
  } catch {
    return normalizeInventory()
  }
}

function writeProfileInventory(value: ProfileInventory): ProfileInventory {
  const inventory = normalizeInventory(value)
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(inventory))
      window.dispatchEvent(new Event(profileInventoryEvent))
    } catch {
      // Keep the current session usable if local storage is unavailable.
    }
  }
  return inventory
}

export function grantProfileCosmetic(kind: ProfileCosmeticKind, id: string): ProfileInventory {
  const inventory = readProfileInventory()
  const valid = kind === 'avatar'
    ? profileAvatars.some(avatar => avatar.id === id)
    : profileFrames.some(frame => frame.id === id)
  if (!valid) return inventory
  const key = kind === 'avatar' ? 'avatarIds' : 'frameIds'
  return writeProfileInventory({ ...inventory, [key]: [...inventory[key], id] })
}

export function selectProfileCosmetic(kind: ProfileCosmeticKind, id: string): ProfileInventory {
  const inventory = readProfileInventory()
  if (kind === 'avatar' && inventory.avatarIds.includes(id)) {
    return writeProfileInventory({ ...inventory, selectedAvatarId: id })
  }
  if (kind === 'frame' && inventory.frameIds.includes(id)) {
    return writeProfileInventory({ ...inventory, selectedFrameId: id })
  }
  return inventory
}

