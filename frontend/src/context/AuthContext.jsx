import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import * as api from '../services/api'
import { AMBIENTAPP_LOGIN_URL } from '../services/api'

const AuthContext = createContext(null)

function AuthProvider({ children }) {
  const [org, setOrg] = useState(null)
  const [loading, setLoading] = useState(true)
  const [needsOnboarding, setNeedsOnboarding] = useState(false)

  const refreshOrg = useCallback(async () => {
    try {
      const data = await api.getOrg()
      setOrg(data)
      setNeedsOnboarding(false)
      return data
    } catch (err) {
      if (err.payload?.error === 'onboarding_required') setNeedsOnboarding(true)
      setOrg(null)
      throw err
    }
  }, [])

  useEffect(() => {
    refreshOrg().finally(() => setLoading(false))
  }, [refreshOrg])

  const logout = useCallback(() => {
    setOrg(null)
    window.location.href = AMBIENTAPP_LOGIN_URL
  }, [])

  const value = { org, loading, needsOnboarding, logout, refreshOrg, setOrg }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return ctx
}

export { AuthProvider, useAuth }
