const REQUIRED_VARS = [
  'MONGODB_URI',
  'MONGODB_DB_NAME',
  'ANTHROPIC_API_KEY',
  'OPENAI_API_KEY',
  'JWT_SECRET',
  'JWT_EXPIRES_IN',
  'PORT',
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
