import { useEffect } from 'react'
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { AMBIENTAPP_LOGIN_URL } from './services/api'
import CookieConsent from './components/CookieConsent'
import Landing from './pages/Landing'
import Asistente from './pages/Asistente'
import Admin from './pages/Admin'

function RedirectToHubLogin() {
  useEffect(() => {
    window.location.href = AMBIENTAPP_LOGIN_URL
  }, [])
  return null
}

function ProtectedRoute({ children }) {
  const { org, loading, needsOnboarding } = useAuth()
  if (loading) return null
  // needsOnboarding: la sesión de AmbientApp es válida, solo falta crear la
  // Organization local — se deja entrar igual, Asistente.jsx muestra el form.
  if (!org && !needsOnboarding) {
    window.location.href = AMBIENTAPP_LOGIN_URL
    return null
  }
  return children
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<RedirectToHubLogin />} />
      <Route path="/app/*" element={<ProtectedRoute><Asistente /></ProtectedRoute>} />
      <Route path="/admin" element={<ProtectedRoute><Admin /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

function App() {
  return (
    <AuthProvider>
      {/* HashRouter: Banahosting (mismo hosting que Valorizapp/CarbonApp) suele
          ignorar el .htaccess de estos subdominios (AllowOverride
          deshabilitado), lo que rompe rutas como /app al recargar. Con hash
          (/#/app) el navegador nunca le pide nada al servidor más allá de
          index.html. */}
      <HashRouter>
        <AppRoutes />
      </HashRouter>
      <CookieConsent />
    </AuthProvider>
  )
}

export default App
