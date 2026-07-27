import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AMBIENTAPP_REGISTER_URL } from '../services/api'

function useReveal() {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add('is-visible')
          io.unobserve(el)
        }
      },
      { threshold: 0.15 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return ref
}

const FEATURES = [
  {
    icon: 'forum',
    title: 'Pregunta en lenguaje simple',
    desc: 'Olvida el lenguaje jurídico complejo. Haz preguntas como si hablaras con un colega y recibe respuestas claras.'
  },
  {
    icon: 'verified',
    title: 'Respuestas basadas en ley real',
    desc: 'Sin alucinaciones de IA. Eria usa Retrieval Augmented Generation para citar artículos específicos de la normativa chilena vigente.'
  },
  {
    icon: 'description',
    title: 'Documentos listos para usar',
    desc: 'Genera checklists de cumplimiento, políticas internas y borradores de cartas automáticos para tu empresa.'
  }
]

const DOCUMENTS = [
  'Política ambiental corporativa',
  'Checklist Ley REP',
  'Checklist DS 30/2023',
  'Declaración interna de residuos',
  'Minuta de capacitación ambiental',
  'Carta de consulta SEREMI / SMA',
  'Checklist pre-fiscalización SMA'
]

const STEPS = [
  { icon: 'domain', title: 'Cuéntale sobre tu empresa', desc: 'Rubro, región y tamaño. Eria personaliza cada respuesta según tu contexto real.' },
  { icon: 'chat', title: 'Pregunta en lenguaje simple', desc: 'Escribe tu duda como si le hablaras a un colega, sin tecnicismos legales.' },
  { icon: 'fact_check', title: 'Recibe respuesta fundamentada', desc: 'Eria cita los artículos exactos de la ley chilena vigente que aplican a tu caso.' },
  { icon: 'description', title: 'Genera tus documentos', desc: 'Descarga checklists, políticas y cartas listas para usar, en PDF o Word.' }
]

const FEATURE_ROWS = [
  'Chat con Eria',
  'Perfil de empresa persistente',
  'Historial de conversaciones guardado',
  'Resumen exportable de conversaciones',
  'Generación de 7 tipos de documentos',
  'Exportación PDF y Word (.docx)',
  'Multi-empresa (hasta 10 RUTs)',
  'White label con logo consultora',
  'Dashboard consolidado multi-cliente'
]

const PLANS = [
  {
    name: 'Gratis',
    price: 0,
    sub: 'Sin tarjeta · registro en 1 minuto',
    cta: 'Comenzar gratis',
    note: '5 consultas incluidas al crear tu cuenta, sin costo.',
    features: [true, false, false, false, false, false, false, false, false]
  },
  {
    name: 'Básico',
    price: 19990,
    sub: 'por mes · prueba 14 días',
    cta: 'Iniciar prueba 14 días',
    features: [true, true, true, true, false, false, false, false, false]
  },
  {
    name: 'Pro',
    tag: 'Más popular',
    price: 39990,
    sub: 'por mes · prueba 14 días',
    cta: 'Iniciar prueba 14 días',
    features: [true, true, true, true, true, true, false, false, false]
  },
  {
    name: 'Consultora',
    tag: 'B2B2C',
    price: 69990,
    sub: 'hasta 10 empresas cliente',
    cta: 'Hablar con ventas',
    mailto: 'mailto:eria@ambientapp.cl?subject=Solicitud%20plan%20Consultora',
    features: [true, true, true, true, true, true, true, true, true]
  }
]

function formatPrice(price, annual) {
  if (price === 0) return 'Gratis'
  const value = annual ? Math.round((price * 10) / 12) : price
  return `$${value.toLocaleString('es-CL')}`
}

function Landing() {
  const [annual, setAnnual] = useState(false)
  const featuresRef = useReveal()
  const docsRef = useReveal()
  const stepsRef = useReveal()
  const pricingRef = useReveal()

  return (
    <div className="landing">
      <header className="landing-header">
        <Link to="/" className="landing-brand">
          <img src="/logo-eria-icon.png" alt="Eria" />
          <span>eria</span>
        </Link>
        <nav className="landing-nav">
          <a href="#producto">Producto</a>
          <a href="#precios">Precios</a>
        </nav>
        <div className="landing-nav-auth">
          <Link to="/login" className="landing-nav-login">Iniciar sesión</Link>
          <a href={AMBIENTAPP_REGISTER_URL} className="btn-primary landing-nav-cta">Probar gratis</a>
        </div>
      </header>

      <section className="landing-hero">
        <div className="landing-hero-glow" aria-hidden="true" />
        <div className="landing-hero-copy landing-fade-in">
          <div className="landing-pill-row">
            <span className="landing-pill">
              <span className="material-symbols-outlined" style={{ fontSize: 14 }}>gavel</span>
              Ley REP Chile
            </span>
            <span className="landing-pill">
              <span className="material-symbols-outlined" style={{ fontSize: 14 }}>eco</span>
              Ley 19.300
            </span>
            <span className="landing-pill">
              <span className="material-symbols-outlined" style={{ fontSize: 14 }}>description</span>
              Documentos automáticos
            </span>
          </div>
          <h1>Tu experto en normativa ambiental chilena, a un <span className="landing-highlight">chat de distancia</span></h1>
          <p>
            Eria orienta a tu PyME sobre Ley REP, RCA y gestión de residuos con respuestas
            simples basadas en la ley real. Sin consultores costosos.
          </p>
          <div className="landing-hero-actions">
            <a href={AMBIENTAPP_REGISTER_URL} className="btn-primary btn-glow">Empezar gratis</a>
            <a href="#producto" className="btn-secondary">Ver cómo funciona</a>
          </div>
          <p className="landing-trust">
            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>fact_check</span>
            Respuestas fundamentadas en normativa ambiental chilena
          </p>
        </div>

        <div className="landing-hero-visual landing-fade-in landing-fade-in-delay">
          <div className="landing-browser-frame">
            <div className="landing-browser-bar">
              <span className="landing-browser-dot" style={{ background: '#ff5f57' }} />
              <span className="landing-browser-dot" style={{ background: '#febc2e' }} />
              <span className="landing-browser-dot" style={{ background: '#28c840' }} />
              <span className="landing-browser-url">eria.ambientapp.cl</span>
            </div>
            <div className="landing-browser-body">
              <div className="landing-chat-bubble user">
                ¿Mi empresa de plásticos necesita cumplir con la Ley REP?
              </div>
              <div className="landing-chat-row">
                <img src="/logo-eria-icon.png" alt="" className="landing-chat-avatar" />
                <div className="landing-chat-bubble assistant">
                  <strong>Eria</strong>
                  <p>
                    Hola, sí, es muy probable que tu empresa de plásticos deba cumplir con la
                    Ley de Responsabilidad Extendida del Productor (Ley REP) en Chile.
                  </p>
                  <p><strong>Fundamento legal:</strong> Ley N° 20.920 (Ley REP), Decreto Supremo N° 12/2021.</p>
                </div>
              </div>
              <div className="landing-chat-row">
                <img src="/logo-eria-icon.png" alt="" className="landing-chat-avatar" />
                <div className="landing-typing-indicator">
                  <span /><span /><span />
                </div>
              </div>
            </div>
          </div>
          <div className="landing-float-card landing-float-1">
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>verified</span>
            Ley 20.920 citada
          </div>
          <div className="landing-float-card landing-float-2">
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>bolt</span>
            Respuesta en segundos
          </div>
        </div>
      </section>

      <section className="landing-section" id="producto">
        <div ref={featuresRef} className="landing-reveal">
          <div className="landing-section-header">
            <span className="landing-eyebrow">Para empresas</span>
            <h2>Simplicidad legal para empresas</h2>
            <p>Tecnología RAG alimentada por el corpus normativo ambiental chileno.</p>
          </div>
          <div className="suggestion-grid landing-features">
            {FEATURES.map((f, i) => (
              <div key={f.title} className="glass-panel suggestion-card landing-feature-card" style={{ transitionDelay: `${i * 80}ms` }}>
                <div className="suggestion-card-icon landing-icon-badge">
                  <span className="material-symbols-outlined" style={{ fontSize: 22 }}>{f.icon}</span>
                </div>
                <p className="suggestion-card-title">{f.title}</p>
                <p className="suggestion-card-desc">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="landing-docs-section">
        <div ref={docsRef} className="landing-reveal">
          <h2>Documentos listos para usar</h2>
          <p>En plan Pro, Eria genera borradores internos en segundos.</p>
          <ul className="landing-docs-list">
            {DOCUMENTS.map((d, i) => (
              <li key={d} style={{ transitionDelay: `${i * 60}ms` }}>
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>description</span>
                {d}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="landing-section">
        <div ref={stepsRef} className="landing-reveal">
          <div className="landing-section-header">
            <span className="landing-eyebrow">Proceso</span>
            <h2>Cómo funciona</h2>
            <p>De tu duda ambiental a la respuesta fundamentada, en cuatro pasos simples.</p>
          </div>
          <div className="landing-steps-grid">
            {STEPS.map((s, i) => (
              <div key={s.title} className="landing-step-card" style={{ transitionDelay: `${i * 70}ms` }}>
                <div className="landing-step-icon">
                  <span className="material-symbols-outlined">{s.icon}</span>
                </div>
                <span className="landing-step-number">Paso {i + 1}</span>
                <p className="landing-step-title">{s.title}</p>
                <p className="landing-step-desc">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="landing-section" id="precios">
        <div ref={pricingRef} className="landing-reveal">
          <div className="landing-section-header">
            <span className="landing-eyebrow">Precio</span>
            <h2>Planes para cada etapa</h2>
            <p>Invierte en cumplimiento, no en multas.</p>
            <div className="landing-billing-toggle">
              <span className={!annual ? 'active' : ''}>Mensual</span>
              <button
                className={`billing-track ${annual ? 'on' : ''}`}
                onClick={() => setAnnual((v) => !v)}
                type="button"
                aria-label="Cambiar a facturación anual"
              >
                <span className="billing-thumb" />
              </button>
              <span className={annual ? 'active' : ''}>Anual</span>
              {annual && <span className="landing-discount-badge">2 meses gratis</span>}
            </div>
          </div>

          <div className="landing-plans">
            {PLANS.map((p, i) => (
              <div
                key={p.name}
                className={`landing-plan-card ${p.tag === 'Más popular' ? 'featured' : ''}`}
                style={{ transitionDelay: `${i * 70}ms` }}
              >
                {p.tag && <span className="plan-tag">{p.tag}</span>}
                <p className="plan-name">{p.name}</p>
                <p className="plan-price">{formatPrice(p.price, annual)}</p>
                <p className="plan-sub">{annual && p.price > 0 ? 'por mes · pagando anual' : p.sub}</p>
                {p.note && <p className="plan-note">{p.note}</p>}
                <ul className="plan-features">
                  {FEATURE_ROWS.map((f, j) => (
                    <li key={f} className={p.features[j] ? 'on' : 'off'}>
                      <span className="material-symbols-outlined" style={{ fontSize: 14 }}>
                        {p.features[j] ? 'check' : 'close'}
                      </span>
                      {f}
                    </li>
                  ))}
                </ul>
                {p.mailto ? (
                  <a href={p.mailto} className={p.tag === 'Más popular' ? 'btn-primary' : 'btn-secondary'}>
                    {p.cta}
                  </a>
                ) : (
                  <a href={AMBIENTAPP_REGISTER_URL} className={p.tag === 'Más popular' ? 'btn-primary' : 'btn-secondary'}>
                    {p.cta}
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <p className="landing-disclaimer">
        Eria orienta, no tramita ni reemplaza asesoría legal certificada. El uso de esta
        plataforma implica la aceptación de los términos de servicio.
      </p>

      <section className="landing-cta-dark">
        <h2>¿Listo para simplificar tu cumplimiento ambiental?</h2>
        <p>Empieza gratis hoy, sin tarjeta de crédito.</p>
        <a href={AMBIENTAPP_REGISTER_URL} className="btn-primary btn-glow">Probar Eria gratis</a>
      </section>

      <footer className="landing-footer">
        <div className="landing-footer-top">
          <div className="landing-footer-brand">
            <img src="/logo-eria-icon.png" alt="Eria" />
            <span>eria</span>
            <p>Asistente IA de cumplimiento ambiental para PyMEs chilenas. Parte del ecosistema AmbientApp.</p>
          </div>
          <div className="landing-footer-col">
            <p className="landing-footer-col-title">Producto</p>
            <a href="#producto">Características</a>
            <a href="#precios">Precios</a>
            <Link to="/login">Ingresar</Link>
          </div>
          <div className="landing-footer-col">
            <p className="landing-footer-col-title">Ecosistema</p>
            <a href="https://valorizapp.ambientapp.cl" target="_blank" rel="noreferrer">Valorizapp</a>
            <a href="https://carbonapp.ambientapp.cl" target="_blank" rel="noreferrer">Carbonapp</a>
            <a href="https://ambientapp.cl" target="_blank" rel="noreferrer">AmbientApp</a>
          </div>
        </div>
        <p className="landing-footer-copy">© 2026 Eria · Parte de AmbientApp. Todos los derechos reservados.</p>
      </footer>
    </div>
  )
}

export default Landing
