const VARIANTS = {
  valorizapp: {
    icon: '💡',
    label: 'Valorizapp',
    text: 'Gestiona tus obligaciones REP con trazabilidad y reportes automáticos.',
    href: 'https://ambientapp.cl/valorizapp'
  },
  carbonapp: {
    icon: '💡',
    label: 'CarbonApp',
    text: 'Calcula tu huella de carbono (Scope 1, 2 y 3).',
    href: 'https://ambientapp.cl/carbonapp'
  }
}

function CTADerivacion({ variant }) {
  const config = VARIANTS[variant]
  if (!config) return null

  return (
    <div className="cta-derivacion">
      <span className="cta-icon">{config.icon}</span>
      <span className="cta-text">{config.text}</span>
      <a className="cta-button" href={config.href} target="_blank" rel="noreferrer">
        Ir a {config.label}
      </a>
    </div>
  )
}

export default CTADerivacion
