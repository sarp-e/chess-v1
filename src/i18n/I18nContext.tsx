import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { useSettings } from '../context/SettingsContext'
import type { ShopItem } from '../data/shop'
import { deviceLanguages, resolveLanguage, translate, type LangCode, type TKey, type TParams } from './index'

interface I18nValue {
  lang: LangCode
  t: (key: TKey, params?: TParams) => string
  // Shop text is looked up by stable item id; falls back to the item's English text.
  shopText: (item: ShopItem, field: 'label' | 'blurb') => string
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

  const lang = resolveLanguage(settings.language, preferred)

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const value = useMemo<I18nValue>(() => {
    const t: I18nValue['t'] = (key, params) => translate(lang, key, params)
    const shopText: I18nValue['shopText'] = (item, field) => {
      const key = `shop.${item.id}.${field}` as TKey
      return translate(lang, key) === key ? item[field] : translate(lang, key)
    }
    return { lang, t, shopText }
  }, [lang])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used within I18nProvider')
  return ctx
}
