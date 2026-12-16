import React, { createContext, useContext, useReducer, useEffect } from 'react'
import type { Settings } from '../types'

const DEFAULT_SETTINGS: Settings = {
  showLegalMoves: true,
  colorTheme: 'walnut',
  colorMode: 'system',
  pieceSet: 'cburnett',
  allowPremove: false,
  background: 'none',
  animatedPieces: false,
  language: 'auto',
}

type SettingsAction = { type: 'UPDATE'; payload: Partial<Settings> }

function settingsReducer(state: Settings, action: SettingsAction): Settings {
  switch (action.type) {
    case 'UPDATE':
      return { ...state, ...action.payload }
    default:
      return state
  }
}

interface SettingsContextValue {
  settings: Settings
  updateSettings: (partial: Partial<Settings>) => void
}

const SettingsContext = createContext<SettingsContextValue | null>(null)

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  let initial = DEFAULT_SETTINGS
  try {
    const stored = localStorage.getItem('chess_settings')
    if (stored) initial = { ...DEFAULT_SETTINGS, ...JSON.parse(stored) }
  } catch {
    // Corrupted value — fall back to defaults instead of crashing the app on load.
  }

  const [settings, dispatch] = useReducer(settingsReducer, initial)

  // Persist to localStorage
  useEffect(() => {
    localStorage.setItem('chess_settings', JSON.stringify(settings))
  }, [settings])

  // Apply theme + mode to <html> and track system preference changes
  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = settings.colorTheme

    const apply = () => {
      const resolved = settings.colorMode === 'system'
        ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
        : settings.colorMode
      root.dataset.mode = resolved
    }
    apply()

    if (settings.colorMode === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)')
      mq.addEventListener('change', apply)
      return () => mq.removeEventListener('change', apply)
    }
  }, [settings.colorTheme, settings.colorMode])

  const updateSettings = (partial: Partial<Settings>) =>
    dispatch({ type: 'UPDATE', payload: partial })

  return (
    <SettingsContext.Provider value={{ settings, updateSettings }}>
      {children}
    </SettingsContext.Provider>
  )
}

export function useSettings() {
  const ctx = useContext(SettingsContext)
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider')
  return ctx
}
