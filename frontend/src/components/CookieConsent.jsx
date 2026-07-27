import { useEffect, useState } from 'react'
import { loadGoogleAnalytics } from '../analytics'
import './CookieConsent.css'

const STORAGE_KEY = 'ambientapp_cookie_consent'

export default function CookieConsent() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === 'accepted') {
      loadGoogleAnalytics()
    } else if (stored !== 'rejected') {
      setVisible(true)
    }
  }, [])

  function accept() {
    localStorage.setItem(STORAGE_KEY, 'accepted')
    loadGoogleAnalytics()
    setVisible(false)
  }

  function reject() {
    localStorage.setItem(STORAGE_KEY, 'rejected')
    setVisible(false)
  }

  if (!visible) return null

  return (
    <div className="cookie-consent">
      <p>
        Usamos cookies esenciales para el funcionamiento del sitio y, con tu permiso, cookies de analítica
        (Google Analytics) para entender cómo se usa. Puedes leer más en nuestra{' '}
        <a href="https://ambientapp.cl/privacidad" target="_blank" rel="noreferrer">Política de Privacidad</a>.
      </p>
      <div className="cookie-consent-actions">
        <button onClick={reject}>Rechazar</button>
        <button className="btn-primary" onClick={accept}>Aceptar</button>
      </div>
    </div>
  )
}
