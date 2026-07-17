import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import Login from './Login'
import OnboardingForm from '../components/OnboardingForm'
import ChatWindow from '../components/ChatWindow'
import FreeCounter from '../components/FreeCounter'

function Asistente() {
  const { token, org, refreshOrg, logout } = useAuth()
  const [loadingOrg, setLoadingOrg] = useState(false)

  useEffect(() => {
    if (token && !org) {
      setLoadingOrg(true)
      refreshOrg().finally(() => setLoadingOrg(false))
    }
  }, [token, org, refreshOrg])

  if (!token) return <Login />
  if (loadingOrg || !org) return <div className="asistente-loading">Cargando...</div>

  const onboardingIncomplete = !org.industry

  return (
    <div className="asistente-page">
      <header className="asistente-header">
        <h1>Asistente de Cumplimiento Ambiental</h1>
        <div className="asistente-header-right">
          <FreeCounter used={org.freeQuestionsUsed} limit={Number(import.meta.env.VITE_FREE_QUESTIONS_LIMIT) || 5} plan={org.plan} />
          <button onClick={logout} type="button">Cerrar sesión</button>
        </div>
      </header>

      <main className="asistente-main">
        {onboardingIncomplete ? (
          <OnboardingForm onComplete={refreshOrg} />
        ) : (
          <ChatWindow />
        )}
      </main>
    </div>
  )
}

export default Asistente
