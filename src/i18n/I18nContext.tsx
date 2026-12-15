import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { useSettings } from '../context/SettingsContext'
import type { ShopItem } from '../data/shop'
import {
  DEFAULT_LANGUAGE, LANGUAGES, deviceLanguages, isAvailable, isLoaded, loadLanguage, matchLanguage, resolveLanguage, translate,
  type LangCode, type TKey, type TParams,
} from './index'
import { geoLanguage } from './geo'

interface I18nValue {
  lang: LangCode
  t: (key: TKey, params?: TParams) => string
  // Shop text is looked up by stable item id; falls back to the item's English text.
  shopText: (item: ShopItem, field: 'label' | 'blurb') => string
  // Data-file text (bots, lessons, puzzles) by stable key, e.g. `bot.${id}.bio`;
  // falls back to the record's English text when the key does not exist.
  dataText: (key: string, fallback: string) => string
}

const I18nContext = createContext<I18nValue | null>(null)

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const { settings } = useSettings()
  // Re-resolve when the device language list changes (only matters for 'auto').
  const [preferred, setPreferred] = useState<readonly string[]>(deviceLanguages)
  useEffect(() => {
    const onChange = () => setPreferred(deviceLanguages())
    window.addEventListener('languagechange', onChange)
    return () => window.removeEventListener('languagechange', onChange)
  }, [])

  // Location fallback: only for 'auto' when no browser language matches.
  const [geoLang, setGeoLang] = useState<LangCode | null>(null)
  const needsGeo = !isAvailable(settings.language) && !matchLanguage(preferred)
  useEffect(() => {
    if (!needsGeo) return
    let cancelled = false
    geoLanguage().then(l => { if (!cancelled) setGeoLang(l) })
    return () => { cancelled = true }
  }, [needsGeo])

  const target = resolveLanguage(settings.language, preferred, needsGeo ? geoLang : null)

  // Non-English dictionaries load lazily; keep rendering the last fully loaded
  // language until the target is ready, then switch.
  const [shown, setShown] = useState<LangCode>(isLoaded(target) ? target : DEFAULT_LANGUAGE)
  if (isLoaded(target) && shown !== target) setShown(target)
  useEffect(() => {
    if (isLoaded(target)) return
    let cancelled = false
    loadLanguage(target).then(() => { if (!cancelled) setShown(isLoaded(target) ? target : s => s) })
    return () => { cancelled = true }
  }, [target])
  const lang = isLoaded(target) ? target : shown

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = LANGUAGES[lang].rtl ? 'rtl' : 'ltr'
  }, [lang])

  const value = useMemo<I18nValue>(() => {
    const t: I18nValue['t'] = (key, params) => translate(lang, key, params)
    const shopText: I18nValue['shopText'] = (item, field) => {
      const key = `shop.${item.id}.${field}` as TKey
      return translate(lang, key) === key ? item[field] : translate(lang, key)
    }
    const dataText: I18nValue['dataText'] = (key, fallback) => {
      const text = translate(lang, key as TKey)
      return text === key ? fallback : text
    }
    return { lang, t, shopText, dataText }
  }, [lang])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used within I18nProvider')
  return ctx
}
