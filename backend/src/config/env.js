// Solo las variables que TODO servicio necesita sin excepción. PORT (solo el
// servidor Express local) y ANTHROPIC_API_KEY/OPENAI_API_KEY (solo el Lambda
// de streaming/documentos) se validan donde realmente se usan, no acá —
// eria-api (Lambda rápido) no las tiene y no las necesita.
const REQUIRED_VARS = [
  'MONGODB_URI',
  'MONGODB_DB_NAME',
  'JWT_SECRET',
  'JWT_EXPIRES_IN',
  'FREE_QUESTIONS_LIMIT',
  'RATE_LIMIT_REQUESTS_PER_HOUR'
]

function validateEnv() {
  for (const varName of REQUIRED_VARS) {
    if (!process.env[varName]) {
      throw new Error(`Falta la variable de entorno requerida: ${varName}`)
    }
  }
}

module.exports = { validateEnv }
