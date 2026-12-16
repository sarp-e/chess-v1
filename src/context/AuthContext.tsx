import React, { createContext, useContext, useEffect, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { DEMO_MODE, DEMO_USER } from '../lib/demo'

interface AuthContextValue {
  user: User | null
  loading: boolean
  // `error` is a Supabase auth error code (e.g. 'invalid_credentials'); LoginPage translates it.
  signUp: (email: string, password: string) => Promise<{ error: string | null; needsEmailConfirm: boolean }>
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(DEMO_MODE ? DEMO_USER : null)
  const [loading, setLoading] = useState(!DEMO_MODE)

  useEffect(() => {
    if (DEMO_MODE) return

    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null)
      setLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      setLoading(false)
    })

    return () => listener.subscription.unsubscribe()
  }, [])

  const signUp: AuthContextValue['signUp'] = async (email, password) => {
    if (DEMO_MODE) return { error: null, needsEmailConfirm: false }
    const { data, error } = await supabase.auth.signUp({ email, password })
    if (error) {
      console.warn('signUp failed', error)
      return { error: error.code ?? 'unknown', needsEmailConfirm: false }
    }
    // If email confirmation is required, Supabase returns a user but no session.
    return { error: null, needsEmailConfirm: !data.session }
  }

  const signIn: AuthContextValue['signIn'] = async (email, password) => {
    if (DEMO_MODE) return { error: null }
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) console.warn('signIn failed', error)
    return { error: error ? (error.code ?? 'unknown') : null }
  }

  const signOut = async () => {
    if (DEMO_MODE) return
    await supabase.auth.signOut()
  }

  return (
    <AuthContext.Provider value={{ user, loading, signUp, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
