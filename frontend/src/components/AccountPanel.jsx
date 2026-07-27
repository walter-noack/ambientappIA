import { Link } from 'react-router-dom'

const PLAN_LABELS = { free: 'Gratis', basic: 'Básico', pro: 'Pro', whitelabel: 'White Label' }

const PLAN_FEATURES = {
  free: [
    { icon: 'chat', text: '5 preguntas gratuitas por cuenta' },
    { icon: 'gavel', text: 'Respuestas orientativas sobre normativa ambiental chilena' },
    { icon: 'block', text: 'Sin generación de documentos' }
  ],
  basic: [
    { icon: 'chat', text: 'Preguntas ilimitadas' },
    { icon: 'gavel', text: 'Respuestas orientativas sobre normativa ambiental chilena' },
    { icon: 'block', text: 'Sin generación de documentos' }
  ],
  pro: [
    { icon: 'chat', text: 'Preguntas ilimitadas' },
    { icon: 'description', text: 'Generación de documentos: políticas, checklists, cartas y más' },
    { icon: 'support_agent', text: 'Soporte prioritario' }
  ],
  whitelabel: [
    { icon: 'chat', text: 'Preguntas ilimitadas' },
    { icon: 'description', text: 'Generación de documentos: políticas, checklists, cartas y más' },
    { icon: 'support_agent', text: 'Soporte prioritario' },
    { icon: 'palette', text: 'Marca blanca personalizable (logo, colores, nombre)' }
  ]
}

const UPGRADABLE_PLANS = ['free', 'basic']

function AccountPanel({ org, onClose }) {
  const plan = org.plan || 'free'
  const features = PLAN_FEATURES[plan] || PLAN_FEATURES.free
  const canUpgrade = UPGRADABLE_PLANS.includes(plan)
  const limit = Number(import.meta.env.VITE_FREE_QUESTIONS_LIMIT) || 5

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="account-panel" onClick={(e) => e.stopPropagation()}>
        <div className="account-panel-header">
          <h2>Tu cuenta</h2>
          <button className="modal-close" onClick={onClose} type="button" aria-label="Cerrar">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="account-panel-section">
          <p className="account-panel-label">Empresa</p>
          <p className="account-panel-value">{org.name || '—'}</p>
          <p className="account-panel-sub">{org.email}</p>
        </div>

        <div className="account-panel-section">
          <p className="account-panel-label">Rubro / Región</p>
          <p className="account-panel-value">{org.industry || '—'} · {org.region || '—'}</p>
        </div>

        <div className="account-panel-section">
          <div className="account-plan-row">
            <p className="account-panel-label">Plan actual</p>
            <span className={`plan-badge plan-badge-${plan}`}>{PLAN_LABELS[plan] || plan}</span>
          </div>

          {plan === 'free' && (
            <p className="account-panel-sub">{org.freeQuestionsUsed} de {limit} preguntas gratuitas usadas</p>
          )}

          <ul className="account-features">
            {features.map((f) => (
              <li key={f.text}>
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>{f.icon}</span>
                {f.text}
              </li>
            ))}
          </ul>
        </div>

        {canUpgrade && (
          <a className="btn-primary account-upgrade-button" href="https://ambientapp.cl/precios" target="_blank" rel="noreferrer">
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>upgrade</span>
            Mejorar plan
          </a>
        )}

        {org.isAdmin && (
          <Link className="btn-secondary account-upgrade-button" to="/admin" onClick={onClose}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>admin_panel_settings</span>
            Panel admin
          </Link>
        )}
      </div>
    </div>
  )
}

export default AccountPanel
