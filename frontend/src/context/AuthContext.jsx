import { createContext, useCallback, useContext, useState } from 'react'
import * as api from '../services/api'

const AuthContext = createContext(null)

function AuthProvider({ children }) {
  const [token, setTokenState] = useState(null)
  const [org, setOrg] = useState(null)

  const refreshOrg = useCallback(async () => {
    const data = await api.getOrg()
    setOrg(data)
    return data
  }, [])

  const login = useCallback(async (email, password) => {
    const data = await api.login(email, password)
    setTokenState(data.token)
    await refreshOrg()
  }, [refreshOrg])

  const register = useCallback(async (email, password) => {
    const data = await api.register(email, password)
    setTokenState(data.token)
    await refreshOrg()
  }, [refreshOrg])

  const logout = useCallback(() => {
    api.setToken(null)
    setTokenState(null)
    setOrg(null)
  }, [])

  const value = { token, org, login, register, logout, refreshOrg, setOrg }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return ctx
}

export { AuthProvider, useAuth }
