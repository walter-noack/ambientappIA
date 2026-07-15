const rateLimit = require('express-rate-limit')

const authenticatedLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: Number(process.env.RATE_LIMIT_REQUESTS_PER_HOUR) || 60,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.organizationId || req.ip,
  message: { error: 'Límite de solicitudes por hora excedido' }
})

const publicLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Límite de solicitudes por hora excedido' }
})

module.exports = { authenticatedLimiter, publicLimiter }
