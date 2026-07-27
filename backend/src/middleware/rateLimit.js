const { DynamoDBClient, UpdateItemCommand } = require('@aws-sdk/client-dynamodb')

const TABLE_NAME = process.env.RATE_LIMIT_TABLE || 'eria-rate-limits'
const WINDOW_MS = 60 * 60 * 1000

const client = new DynamoDBClient({ region: process.env.AWS_REGION })

// Cuenta requests por ventana horaria fija (bucket = inicio de la hora actual)
// usando un incremento atómico en DynamoDB. El TTL en `expiresAt` limpia las
// ventanas viejas solo — no hace falta borrarlas a mano.
async function incrementAndCheck(identifier, prefix) {
  const windowStart = Math.floor(Date.now() / WINDOW_MS) * WINDOW_MS
  const key = `${prefix}:${identifier}:${windowStart}`
  const expiresAt = Math.floor(windowStart / 1000) + Math.ceil(WINDOW_MS / 1000) + 300

  const result = await client.send(new UpdateItemCommand({
    TableName: TABLE_NAME,
    Key: { key: { S: key } },
    UpdateExpression: 'ADD #count :incr SET expiresAt = if_not_exists(expiresAt, :expiresAt)',
    ExpressionAttributeNames: { '#count': 'count' },
    ExpressionAttributeValues: {
      ':incr': { N: '1' },
      ':expiresAt': { N: String(expiresAt) }
    },
    ReturnValues: 'UPDATED_NEW'
  }))

  return Number(result.Attributes.count.N)
}

function makeLimiter({ max, prefix, keyFn }) {
  return async (req, res, next) => {
    try {
      const identifier = keyFn(req)
      const count = await incrementAndCheck(identifier, prefix)
      res.set('X-RateLimit-Limit', String(max))
      res.set('X-RateLimit-Remaining', String(Math.max(0, max - count)))

      if (count > max) {
        return res.status(429).json({ error: 'Límite de solicitudes por hora excedido' })
      }
      next()
    } catch (err) {
      // Si DynamoDB falla, no bloqueamos el tráfico real por un problema de infraestructura del limiter
      console.error('Error en rate limiter:', err.message)
      next()
    }
  }
}

const authenticatedLimiter = makeLimiter({
  max: Number(process.env.RATE_LIMIT_REQUESTS_PER_HOUR) || 60,
  prefix: 'auth',
  keyFn: (req) => req.organizationId || req.ip
})

const publicLimiter = makeLimiter({
  max: 10,
  prefix: 'public',
  keyFn: (req) => req.ip
})

const AUTHENTICATED_MAX = Number(process.env.RATE_LIMIT_REQUESTS_PER_HOUR) || 60

module.exports = { authenticatedLimiter, publicLimiter, incrementAndCheck, AUTHENTICATED_MAX }
