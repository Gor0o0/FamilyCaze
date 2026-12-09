import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { normalizePreferences, readPreferences, settingsKey, type Preferences } from './preferences'

const DevicePreferences = createContext<{
  settings: Preferences
  update: (settings: Preferences) => void
  saved: boolean
} | null>(null)

export function DevicePreferencesProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(readPreferences)
  const [saved, setSaved] = useState(true)
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.storageArea !== localStorage || (event.key !== settingsKey && event.key !== null)) return
      setSettings(readPreferences())
      setSaved(true)
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  function update(next: Preferences) {
    const clean = normalizePreferences(next)
    setSettings(clean)
    try { localStorage.setItem(settingsKey, JSON.stringify(clean)); setSaved(true) }
    catch { setSaved(false) }
  }
  return <DevicePreferences.Provider value={{ settings, update, saved }}>{children}</DevicePreferences.Provider>
}

export function useDevicePreferences() {
  const context = useContext(DevicePreferences)
  if (!context) throw Error('DevicePreferencesProvider is required')
  return context
}

export function StartPage() {
  const { settings } = useDevicePreferences()
  return <Navigate to={settings.startPage} replace/>
}
