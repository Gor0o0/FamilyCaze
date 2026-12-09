import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

import {playableCharacters} from './roster'
export {playableCharacters} from './roster'

type Character = typeof playableCharacters[number]
const key = 'caze-equipped-character-v1'
const findCharacter = (id: string | null) => playableCharacters.find(character => character.id === id) ?? playableCharacters[0]
function loadCharacter() {
  try { return findCharacter(window.localStorage.getItem(key)) } catch { return playableCharacters[0] }
}

const EquippedCharacterContext = createContext<{
  character: Character
  equip: (id: Character['id']) => void
} | null>(null)

export function EquippedCharacterProvider({children}: {children: ReactNode}) {
  const [character, setCharacter] = useState(loadCharacter)
  function equip(id: Character['id']) {
    setCharacter(findCharacter(id))
    try { window.localStorage.setItem(key, id) } catch { /* Still keep the selection in this session. */ }
  }
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === key || event.key === null) setCharacter(loadCharacter())
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  return <EquippedCharacterContext.Provider value={{character, equip}}>{children}</EquippedCharacterContext.Provider>
}

export function useEquippedCharacter() {
  const model = useContext(EquippedCharacterContext)
  if (!model) throw new Error('EquippedCharacterProvider is required')
  return model
}
