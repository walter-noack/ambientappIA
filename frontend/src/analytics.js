// Google Analytics solo se carga si el usuario acepta el banner de cookies
// (CookieConsent.jsx) — Ley 21.719: cookies no esenciales requieren opt-in
// previo, no pueden cargarse por defecto. Mismo Measurement ID que el resto
// del ecosistema AmbientApp, para trackear el funnel completo entre apps.
const GA_MEASUREMENT_ID = 'G-5VYQ250T72'
let loaded = false

export function loadGoogleAnalytics() {
  if (loaded || typeof window === 'undefined') return
  loaded = true

  window.dataLayer = window.dataLayer || []
  function gtag() { window.dataLayer.push(arguments) }
  window.gtag = gtag
  gtag('js', new Date())
  gtag('config', GA_MEASUREMENT_ID)

  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`
  document.head.appendChild(script)
}
