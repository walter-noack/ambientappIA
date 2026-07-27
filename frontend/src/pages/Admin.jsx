import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { listOrganizations, updateOrganizationPlan, deleteOrganization } from '../services/api'
import { AMBIENTAPP_LOGIN_URL } from '../services/api'

const PLAN_LABELS = { free: 'Gratis', basic: 'Básico', pro: 'Pro', whitelabel: 'Consultora' }
const PLAN_OPTIONS = ['free', 'basic', 'pro', 'whitelabel']

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function Admin() {
  const { org, loading: orgLoading } = useAuth()
  const [organizations, setOrganizations] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [savingId, setSavingId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  const load = () => {
    setLoading(true)
    listOrganizations()
      .then((data) => {
        setOrganizations(data.organizations)
        setTotal(data.total)
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    if (!org?.isAdmin) return
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [org])

  if (orgLoading) return <div className="asistente-loading">Cargando...</div>
  if (!org) {
    window.location.href = AMBIENTAPP_LOGIN_URL
    return null
  }
  if (!org.isAdmin) return <Navigate to="/app" replace />

  const handlePlanChange = async (id, plan) => {
    setSavingId(id)
    try {
      const updated = await updateOrganizationPlan(id, plan)
      setOrganizations((prev) => prev.map((o) => (o._id === id ? updated : o)))
    } catch (err) {
      window.alert(err.message)
    } finally {
      setSavingId(null)
    }
  }

  const handleDelete = async (o) => {
    if (!window.confirm(`¿Eliminar la cuenta ${o.email}? Esta acción no se puede deshacer.`)) return
    setDeletingId(o._id)
    try {
      await deleteOrganization(o._id)
      setOrganizations((prev) => prev.filter((x) => x._id !== o._id))
      setTotal((t) => t - 1)
    } catch (err) {
      window.alert(err.message)
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="admin-page">
      <header className="admin-header">
        <Link to="/app" className="btn-ghost">
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>arrow_back</span>
          Volver a Eria
        </Link>
        <h1>Organizaciones registradas</h1>
        <span className="admin-total">{total} en total</span>
      </header>

      {loading && <p className="admin-status">Cargando...</p>}
      {error && <p className="form-error">{error}</p>}

      {!loading && !error && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Email</th>
                <th>Plan</th>
                <th>Rubro</th>
                <th>Región</th>
                <th>Preguntas usadas</th>
                <th>Registrado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {organizations.map((o) => (
                <tr key={o._id}>
                  <td>{o.email}</td>
                  <td>
                    <select
                      className="admin-plan-select"
                      value={o.plan}
                      disabled={savingId === o._id}
                      onChange={(e) => handlePlanChange(o._id, e.target.value)}
                    >
                      {PLAN_OPTIONS.map((p) => (
                        <option key={p} value={p}>{PLAN_LABELS[p]}</option>
                      ))}
                    </select>
                  </td>
                  <td>{o.industry || '—'}</td>
                  <td>{o.region || '—'}</td>
                  <td>{o.freeQuestionsUsed}</td>
                  <td>{formatDate(o.createdAt)}</td>
                  <td>
                    <button
                      className="admin-delete-button"
                      type="button"
                      disabled={deletingId === o._id}
                      onClick={() => handleDelete(o)}
                      aria-label={`Eliminar ${o.email}`}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: 18 }}>delete</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {organizations.length === 0 && <p className="admin-status">Aún no hay organizaciones registradas.</p>}
        </div>
      )}
    </div>
  )
}

export default Admin
