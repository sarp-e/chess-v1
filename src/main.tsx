import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { LANGUAGES, loadLanguage, resolveLanguage } from './i18n'
import './index.css'

// Start loading the saved/device language before the first render so English
// does not flash, but never wait more than ~800 ms on a slow network.
let saved: unknown
try {
  saved = JSON.parse(localStorage.getItem('chess_settings') ?? 'null')?.language
} catch {
  // Corrupted value: same fallback as SettingsContext (auto).
}
const lang = resolveLanguage(saved)
document.documentElement.lang = lang
document.documentElement.dir = LANGUAGES[lang].rtl ? 'rtl' : 'ltr'
await Promise.race([loadLanguage(lang), new Promise(resolve => setTimeout(resolve, 800))])

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
