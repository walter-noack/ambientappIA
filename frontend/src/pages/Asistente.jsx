import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { listSessions, deleteSession } from '../services/api'
import Login from './Login'
import OnboardingForm from '../components/OnboardingForm'
import ChatWindow from '../components/ChatWindow'
import FreeCounter from '../components/FreeCounter'
import AccountPanel from '../components/AccountPanel'

function Asistente() {
  const { token, org, refreshOrg, logout } = useAuth()
  const [loadingOrg, setLoadingOrg] = useState(false)
  const [chatKey, setChatKey] = useState(0)
  const [sessions, setSessions] = useState([])
  const [activeSessionId, setActiveSessionId] = useState(null)
  const [showAccountPanel, setShowAccountPanel] = useState(false)

  useEffect(() => {
    if (token && !org) {
      setLoadingOrg(true)
      refreshOrg().finally(() => setLoadingOrg(false))
    }
  }, [token, org, refreshOrg])

  const onboardingIncomplete = !org?.industry

  const refreshSessions = useCallback(() => {
    listSessions().then(setSessions).catch(() => {})
  }, [])

  useEffect(() => {
    if (org && !onboardingIncomplete) refreshSessions()
  }, [org, onboardingIncomplete, refreshSessions])

  if (!token) return <Login />
  if (loadingOrg || !org) return <div className="asistente-loading">Cargando...</div>

  const handleNewChat = () => {
    setActiveSessionId(null)
    setChatKey((k) => k + 1)
  }

  const handleSelectSession = (id) => {
    if (id === activeSessionId) return
    setActiveSessionId(id)
    setChatKey((k) => k + 1)
  }

  const handleSessionCreated = (id) => {
    setActiveSessionId(id)
    refreshSessions()
  }

  const handleDeleteSession = async (e, id) => {
    e.stopPropagation()
    if (!window.confirm('¿Eliminar esta conversación? Esta acción no se puede deshacer.')) return
    await deleteSession(id).catch(() => {})
    if (id === activeSessionId) handleNewChat()
    refreshSessions()
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-brand">
          <span className="brand-logo">
            <img src="/logo-eria-icon.png" alt="Eria" />
          </span>
          <h1>Eria</h1>
        </div>
        <div className="app-header-right">
          <FreeCounter used={org.freeQuestionsUsed} limit={Number(import.meta.env.VITE_FREE_QUESTIONS_LIMIT) || 5} plan={org.plan} />
        </div>
      </header>

      {showAccountPanel && <AccountPanel org={org} onClose={() => setShowAccountPanel(false)} />}

      <div className="app-body">
        {!onboardingIncomplete && (
          <aside className="app-sidebar">
            <button className="btn-primary" onClick={handleNewChat} type="button">
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>add</span>
              Nuevo chat
            </button>

            {sessions.length > 0 && (
              <>
                <p className="sidebar-section-title">Recientes</p>
                <div className="sidebar-sessions">
                  {sessions.map((s) => (
                    <div key={s.id} className={`sidebar-session-item ${s.id === activeSessionId ? 'active' : ''}`}>
                      <button className="sidebar-session-select" onClick={() => handleSelectSession(s.id)} type="button">
                        <span className="material-symbols-outlined" style={{ fontSize: 18 }}>history</span>
                        <span className="sidebar-session-title">{s.title}</span>
                      </button>
                      <button
                        className="sidebar-session-delete"
                        onClick={(e) => handleDeleteSession(e, s.id)}
                        type="button"
                        aria-label="Eliminar conversación"
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: 16 }}>delete</span>
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}

            <div className="sidebar-footer">
              <div className="sidebar-account-row">
                <span className="sidebar-org-email">{org.email}</span>
                <button className="header-icon-button" onClick={() => setShowAccountPanel(true)} type="button" aria-label="Tu cuenta">
                  <span className="material-symbols-outlined" style={{ fontSize: 20 }}>settings</span>
                </button>
              </div>
              <button className="btn-ghost" onClick={logout} type="button">
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>logout</span>
                Cerrar sesión
              </button>
            </div>
          </aside>
        )}

        <main className="app-main">
          {onboardingIncomplete ? (
            <OnboardingForm onComplete={refreshOrg} />
          ) : (
            <ChatWindow key={chatKey} initialSessionId={activeSessionId} onSessionCreated={handleSessionCreated} />
          )}
        </main>
      </div>
    </div>
  )
}

export default Asistente
