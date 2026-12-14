import { en, type TKey } from './en'
import { es } from './es'

export type { TKey }

// Language registry. Adding a language = one dictionary file + one entry here
// (the dictionary is typed `Record<TKey, string>`, so the compiler enforces completeness).
// `name` is the language's own name and is never translated.
export const LANGUAGES = {
  en: { name: 'English', dict: en as Record<TKey, string> },
  es: { name: 'Español', dict: es },
}

export type LangCode = keyof typeof LANGUAGES
export type LanguageSetting = 'auto' | LangCode

export const DEFAULT_LANGUAGE: LangCode = 'en'

const isLangCode = (v: unknown): v is LangCode =>
  typeof v === 'string' && Object.prototype.hasOwnProperty.call(LANGUAGES, v)

// Picks the first supported base language from the browser's preference list
// (e.g. 'es-MX' -> 'es'); falls back to English.
export function detectLanguage(preferred: readonly string[]): LangCode {
  for (const tag of preferred) {
    const base = tag.toLowerCase().split('-')[0]
    if (isLangCode(base)) return base
  }
  return DEFAULT_LANGUAGE
}

export function deviceLanguages(): readonly string[] {
  if (typeof navigator === 'undefined') return []
  return navigator.languages?.length ? navigator.languages : navigator.language ? [navigator.language] : []
}

// Anything that is not a known code (missing, corrupted, or from an older
// version) behaves as 'auto'.
export function resolveLanguage(setting: unknown, preferred: readonly string[] = deviceLanguages()): LangCode {
  return isLangCode(setting) ? setting : detectLanguage(preferred)
}

export type TParams = Record<string, string | number>

export function translate(lang: LangCode, key: TKey, params?: TParams): string {
  const text = LANGUAGES[lang].dict[key] ?? en[key] ?? key
  if (!params) return text
  return text.replace(/\{(\w+)\}/g, (m, name: string) => (name in params ? String(params[name]) : m))
}
