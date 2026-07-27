// Autenticación servidor-a-servidor para endpoints internos consumidos por
// otros productos del ecosistema AmbientApp (ej. CarbonApp). No usa la
// cookie ambient_token de usuario: valida una API key compartida por env var.
const internalAuth = (req, res, next) => {
  const key = req.headers['x-internal-api-key']
  if (!key || key !== process.env.INTERNAL_API_KEY) {
    return res.status(401).json({ error: 'API key inválida o ausente' })
  }
  next()
}

module.exports = internalAuth
