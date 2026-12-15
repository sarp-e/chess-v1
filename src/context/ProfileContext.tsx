import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'
import { DEMO_MODE, DEMO_USERNAME } from '../lib/demo'
import { useI18n } from '../i18n/I18nContext'

interface ProfileContextValue {
  username: string | null
  loading: boolean
  setUsername: (username: string) => Promise<{ error: string | null }>
}

const ProfileContext = createContext<ProfileContextValue | null>(null)

export function ProfileProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const { t } = useI18n()
  const [username, setUsernameState] = useState<string | null>(DEMO_MODE ? DEMO_USERNAME : null)
  const [loading, setLoading] = useState(!DEMO_MODE)

  useEffect(() => {
    if (DEMO_MODE) return
    if (!user) {
      setUsernameState(null)
      setLoading(false)
      return
    }
    setLoading(true)
    supabase
      .from('profiles')
      .select('username')
      .eq('id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        setUsernameState(data?.username ?? null)
        setLoading(false)
      })
  }, [user])

  const setUsername = useCallback(async (newUsername: string) => {
    if (DEMO_MODE) {
      setUsernameState(newUsername)
      return { error: null }
    }
    if (!user) return { error: t('username.notSignedIn') }
    const { error } = await supabase.from('profiles').upsert({ id: user.id, username: newUsername })
    if (error) {
      if (error.code === '23505') return { error: t('username.taken') }
      if (error.code === '23514') return { error: t('username.rules') }
      return { error: t('error.generic') }
    }
    setUsernameState(newUsername)
    return { error: null }
  }, [user, t])

  return (
    <ProfileContext.Provider value={{ username, loading, setUsername }}>
      {children}
    </ProfileContext.Provider>
  )
}

export function useProfile() {
  const ctx = useContext(ProfileContext)
  if (!ctx) throw new Error('useProfile must be used within ProfileProvider')
  return ctx
}
