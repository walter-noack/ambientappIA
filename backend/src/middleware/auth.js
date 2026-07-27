const jwt = require('jsonwebtoken')
const Organization = require('../models/Organization')

const LOGIN_URL = 'https://ambientapp.cl/login'

// Valida la cookie ambient_token emitida por AmbientApp (SSO central) y
// resuelve la Organization local por email. El resto de las rutas (org.js,
// requireAdmin.js, chatSessions.js, etc.) siguen usando req.organizationId
// sin cambios.
async function auth(req, res, next) {
  const token = req.cookies?.ambient_token

  if (!token) {
    return res.status(401).json({ error: 'No autenticado', loginUrl: LOGIN_URL })
  }

  let hubUser
  try {
    hubUser = jwt.verify(token, process.env.JWT_SECRET)
  } catch {
    res.clearCookie('ambient_token', { domain: '.ambientapp.cl' })
    return res.status(401).json({ error: 'Sesión inválida o expirada', loginUrl: LOGIN_URL })
  }

  if (!hubUser.apps?.includes('eria')) {
    return res.status(403).json({
      error: 'Tu plan no incluye acceso a Eria',
      upgradeUrl: 'https://ambientapp.cl/planes'
    })
  }

  const org = await Organization.findOne({ email: hubUser.email })
  if (!org) {
    return res.status(404).json({ error: 'onboarding_required', onboardingUrl: '/onboarding' })
  }

  req.hubUser = hubUser
  req.organizationId = org._id.toString()
  next()
}

module.exports = auth
