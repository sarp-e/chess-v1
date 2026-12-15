import { en, type TKey } from './en'
import { LANGUAGES, type LangCode } from './languages'

export type { TKey, LangCode }
export { LANGUAGES }

export type LanguageSetting = 'auto' | LangCode
export type Dict = Record<TKey, string>

export const DEFAULT_LANGUAGE: LangCode = 'en'

// English is bundled (it is the fallback). Every other language is its own
// lazily loaded chunk: `locales/<code>.ts` with a default-exported dictionary.
const loaders = import.meta.glob<Dict>('./locales/*.ts', { import: 'default' })
const loaderFor = (code: LangCode) => loaders[`./locales/${code}.ts`]
const dicts: Partial<Record<LangCode, Dict>> = { en }

// Registry languages whose locale file exists, sorted by native name.
// Languages without a file yet are hidden and behave as English.
export const AVAILABLE_LANGUAGES = (Object.keys(LANGUAGES) as LangCode[])
  .filter(code => code === DEFAULT_LANGUAGE || loaderFor(code))
  .sort((a, b) => LANGUAGES[a].name.localeCompare(LANGUAGES[b].name))

export const isAvailable = (v: unknown): v is LangCode =>
  typeof v === 'string' && (AVAILABLE_LANGUAGES as string[]).includes(v)

export const isLoaded = (lang: LangCode) => !!dicts[lang]

const RELOAD_KEY = 'chess-locale-reload'

// Resolves when the dictionary is ready. On failure the language stays unloaded
// and the app keeps rendering English. A failed chunk usually means the tab
// outlived a deploy, so reload once (sessionStorage flag prevents a loop).
export async function loadLanguage(lang: LangCode): Promise<void> {
  const load = loaderFor(lang)
  if (dicts[lang] || !load) return
  try {
    dicts[lang] = await load()
  } catch {
    try {
      if (!sessionStorage.getItem(RELOAD_KEY)) {
        sessionStorage.setItem(RELOAD_KEY, '1')
        location.reload()
      }
    } catch { /* storage blocked: keep English */ }
  }
}

// Browser tags that don't match a registry code directly (lower-case).
const ALIASES: Record<string, string> = {
  zh: 'zh-CN', 'zh-sg': 'zh-CN', 'zh-hans': 'zh-CN',
  'zh-hk': 'zh-TW', 'zh-mo': 'zh-TW', 'zh-hant': 'zh-TW',
  'pt-br': 'pt',
  iw: 'he', jw: 'jv', in: 'id', ji: 'yi', tl: 'fil', mo: 'ro',
  nb: 'no', nn: 'no',
  mni: 'mni-Mtei', sat: 'sat-Latn', zgh: 'ber', tzm: 'ber-Latn', prs: 'fa-AF',
}

// First browser tag that matches an available language. Each tag is tried
// exact first (case-insensitive), then with subtags dropped
// ('zh-Hant-HK' -> 'zh-hant' -> alias zh-TW; 'es-MX' -> 'es').
export function matchLanguage(preferred: readonly string[]): LangCode | null {
  const byLower = new Map(AVAILABLE_LANGUAGES.map(code => [code.toLowerCase(), code]))
  for (const tag of preferred) {
    const parts = tag.toLowerCase().replace(/_/g, '-').split('-')
    for (let n = parts.length; n > 0; n--) {
      const t = parts.slice(0, n).join('-')
      const hit = byLower.get(t) ?? byLower.get(ALIASES[t]?.toLowerCase() ?? '')
      if (hit) return hit
    }
  }
  return null
}

export function deviceLanguages(): readonly string[] {
  if (typeof navigator === 'undefined') return []
  return navigator.languages?.length ? navigator.languages : navigator.language ? [navigator.language] : []
}

// An explicit, available setting wins. Anything else (auto, missing, corrupted,
// or a language whose file was removed) follows the device language, then the
// location-based guess, then English.
export function resolveLanguage(
  setting: unknown,
  preferred: readonly string[] = deviceLanguages(),
  geoLang: LangCode | null = null,
): LangCode {
  if (isAvailable(setting)) return setting
  return matchLanguage(preferred) ?? geoLang ?? DEFAULT_LANGUAGE
}

export type TParams = Record<string, string | number>

// Uses English until `lang` has been loaded.
export function translate(lang: LangCode, key: TKey, params?: TParams): string {
  const text = dicts[lang]?.[key] ?? en[key] ?? key
  if (!params) return text
  return text.replace(/\{(\w+)\}/g, (m, name: string) => (name in params ? String(params[name]) : m))
}
