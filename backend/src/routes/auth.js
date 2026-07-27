const express = require('express')
const jwt = require('jsonwebtoken')
const rateLimit = require('express-rate-limit')
const Organization = require('../models/Organization')

const router = express.Router()

const LOGIN_URL = 'https://ambientapp.cl/login'

const onboardingRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiados intentos. Intenta de nuevo en unos minutos.' },
  skip: () => process.env.NODE_ENV === 'test',
})

// POST /api/auth/onboarding — primera vez que un usuario autenticado en
// AmbientApp entra a Eria: crea su Organization local. No usa el middleware
// `auth` (que devuelve 404 si la Organization no existe todavía) — valida la
// cookie del hub directamente, igual que valorizApp/CarbonApp.
router.post('/onboarding', onboardingRateLimit, async (req, res) => {
  const token = req.cookies?.ambient_token
  if (!token) {
    return res.status(401).json({ error: 'No autenticado', loginUrl: LOGIN_URL })
  }

  let hubUser
  try {
    hubUser = jwt.verify(token, process.env.JWT_SECRET)
  } catch {
    return res.status(401).json({ error: 'Sesión inválida o expirada', loginUrl: LOGIN_URL })
  }

  try {
    const { name, industry, ciiu, region, size } = req.body

    const existente = await Organization.findOne({ email: hubUser.email })
    if (existente) {
      return res.status(409).json({ error: 'El usuario ya tiene onboarding realizado' })
    }

    const org = await Organization.create({
      name,
      email: hubUser.email,
      plan: 'free',
      industry,
      ciiu,
      region,
      size
    })

    res.status(201).json(org)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

module.exports = router
