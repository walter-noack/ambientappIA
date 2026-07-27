const DEFAULT_ORIGINS = 'https://eria.ambientapp.cl,http://localhost:3000,http://localhost:5173'

const allowedOrigins = (process.env.CORS_ORIGINS || DEFAULT_ORIGINS)
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean)

module.exports = { allowedOrigins }
