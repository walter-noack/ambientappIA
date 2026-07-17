function FreeCounter({ used, limit, plan }) {
  if (plan !== 'free') return null

  const percent = Math.min(100, Math.round((used / limit) * 100))

  return (
    <div className="free-counter">
      <div className="free-counter-bar">
        <div className="free-counter-fill" style={{ width: `${percent}%` }} />
      </div>
      <span className="free-counter-text">
        {used} de {limit} preguntas gratuitas usadas
      </span>
    </div>
  )
}

export default FreeCounter
