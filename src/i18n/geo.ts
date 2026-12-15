import { matchLanguage, type LangCode } from './index'

// Location fallback for 'auto' when no browser language matches.
// Country (ISO 3166-1 alpha-2, from /api/geo) -> primary language tag.
const COUNTRY_LANGUAGE: Record<string, string> = {
  AR: 'es', BO: 'es', CL: 'es', CO: 'es', CR: 'es', CU: 'es', DO: 'es', EC: 'es', ES: 'es', GT: 'es',
  HN: 'es', MX: 'es', NI: 'es', PA: 'es', PE: 'es', PR: 'es', PY: 'es', SV: 'es', UY: 'es', VE: 'es',
  BR: 'pt-BR', PT: 'pt-PT', AO: 'pt', MZ: 'pt',
  FR: 'fr', LU: 'fr', MC: 'fr', SN: 'fr', CI: 'fr', CM: 'fr', CD: 'fr',
  DE: 'de', AT: 'de', CH: 'de', IT: 'it', NL: 'nl', PL: 'pl', CZ: 'cs', SK: 'sk', HU: 'hu', RO: 'ro', MD: 'ro',
  BG: 'bg', RS: 'sr', HR: 'hr', SI: 'sl', BA: 'bs', MK: 'mk', AL: 'sq', GR: 'el', CY: 'el', TR: 'tr',
  SE: 'sv', NO: 'no', DK: 'da', FI: 'fi', IS: 'is', EE: 'et', LV: 'lv', LT: 'lt',
  RU: 'ru', BY: 'ru', UA: 'uk', GE: 'ka', AM: 'hy', AZ: 'az', KZ: 'kk', UZ: 'uz', KG: 'ky', TJ: 'tg', TM: 'tk', MN: 'mn',
  AE: 'ar', BH: 'ar', DZ: 'ar', EG: 'ar', IQ: 'ar', JO: 'ar', KW: 'ar', LB: 'ar', LY: 'ar', MA: 'ar',
  OM: 'ar', QA: 'ar', SA: 'ar', SD: 'ar', SY: 'ar', TN: 'ar', YE: 'ar',
  IL: 'he', IR: 'fa', AF: 'fa-AF', PK: 'ur', IN: 'hi', BD: 'bn', NP: 'ne', LK: 'si',
  CN: 'zh-CN', TW: 'zh-TW', HK: 'zh-TW', MO: 'zh-TW', JP: 'ja', KR: 'ko',
  TH: 'th', VN: 'vi', ID: 'id', MY: 'ms', PH: 'fil', MM: 'my', KH: 'km', LA: 'lo',
  ET: 'am', KE: 'sw', TZ: 'sw', SO: 'so', RW: 'rw',
}

const STORAGE_KEY = 'chess-geo-country'
let pending: Promise<LangCode | null> | null = null

// Asks /api/geo at most once per page load (a successful answer is also kept
// in sessionStorage; network errors and non-JSON replies are not). Any failure (including local
// `vite dev`, where /api does not exist) resolves to null, i.e. English.
export function geoLanguage(): Promise<LangCode | null> {
  pending ??= (async () => {
    let country: string | null = null
    try { country = sessionStorage.getItem(STORAGE_KEY) } catch { /* storage blocked */ }
    if (country === null) {
      let ok = false
      country = ''
      try {
        const res = await fetch('/api/geo')
        if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
          country = String((await res.json()).country ?? '').toUpperCase()
          ok = true
        }
      } catch { /* offline or no /api */ }
      if (ok) try { sessionStorage.setItem(STORAGE_KEY, country) } catch { /* storage blocked */ }
    }
    const tag = COUNTRY_LANGUAGE[country]
    return tag ? matchLanguage([tag]) : null
  })()
  return pending
}
