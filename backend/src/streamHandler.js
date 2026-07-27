require('dotenv').config()
const jwt = require('jsonwebtoken')
const { connectDB } = require('./config/db')
const Organization = require('./models/Organization')
const Session = require('./models/Session')
const { prepareChatSession, streamChatMessage, NotFoundError, FreeLimitError } = require('./services/chatService')
const { createDocument } = require('./services/documentService')
const { incrementAndCheck, AUTHENTICATED_MAX } = require('./middleware/rateLimit')
const { allowedOrigins } = require('./config/cors')

const PLANS_WITH_DOCS = ['pro', 'whitelabel']

function corsHeaders(origin) {
  const allowOrigin = allowedOrigins.includes(origin) ? origin : allowedOrigins[0]
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    // credentials:true — la cookie ambient_token viaja cross-origin desde
    // eria.ambientapp.cl hacia este Lambda Function URL.
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
  }
}

// event.cookies llega como array en el formato de evento de Function URL /
// payload v2 (ej. ["ambient_token=xxx", "otra=yyy"]) — no como header crudo.
function extractCookie(event, name) {
  const raw = event.cookies || (event.headers?.cookie ? event.headers.cookie.split('; ') : [])
  for (const pair of raw) {
    const idx = pair.indexOf('=')
    if (idx === -1) continue
    if (pair.slice(0, idx).trim() === name) return pair.slice(idx + 1).trim()
  }
  return null
}

const LOGIN_URL = 'https://ambientapp.cl/login'

// Valida la cookie ambient_token (SSO central) y resuelve la Organization
// local por email — mismo contrato que middleware/auth.js del API "rápida".
async function verifyAuth(event) {
  const token = extractCookie(event, 'ambient_token')
  if (!token) {
    const err = new Error('No autenticado')
    err.status = 401
    err.loginUrl = LOGIN_URL
    throw err
  }

  let hubUser
  try {
    hubUser = jwt.verify(token, process.env.JWT_SECRET)
  } catch {
    const err = new Error('Sesión inválida o expirada')
    err.status = 401
    err.loginUrl = LOGIN_URL
    throw err
  }

  if (!hubUser.apps?.includes('eria')) {
    const err = new Error('Tu plan no incluye acceso a Eria')
    err.status = 403
    throw err
  }

  const org = await Organization.findOne({ email: hubUser.email })
  if (!org) {
    const err = new Error('onboarding_required')
    err.status = 404
    throw err
  }

  return org._id.toString()
}

function writeJson(responseStream, metadataHeaders, statusCode, body) {
  const responseStreamWithMeta = awslambda.HttpResponseStream.from(responseStream, {
    statusCode,
    headers: { 'Content-Type': 'application/json', ...metadataHeaders }
  })
  responseStreamWithMeta.write(JSON.stringify(body))
  responseStreamWithMeta.end()
}

async function handleChat({ event, responseStream, organizationId, headers }) {
  const { message, sessionId } = JSON.parse(event.body || '{}')
  if (!message) return writeJson(responseStream, headers, 400, { error: 'message es requerido' })

  let org, session
  try {
    ;({ org, session } = await prepareChatSession({ organizationId, sessionId }))
  } catch (err) {
    if (err instanceof NotFoundError) return writeJson(responseStream, headers, 404, { error: 'Organización no encontrada' })
    if (err instanceof FreeLimitError) return writeJson(responseStream, headers, 402, { error: 'free_limit_reached' })
    return writeJson(responseStream, headers, 500, { error: 'Error interno del servidor' })
  }

  const sseStream = awslambda.HttpResponseStream.from(responseStream, {
    statusCode: 200,
    headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', ...headers }
  })

  await streamChatMessage({
    org,
    session,
    message,
    onEvent: (evt) => sseStream.write(`data: ${JSON.stringify(evt)}\n\n`)
  })

  sseStream.end()
}

async function handleGenerateDocument({ event, responseStream, organizationId, headers }) {
  const { type, sessionId } = JSON.parse(event.body || '{}')
  if (!type) return writeJson(responseStream, headers, 400, { error: 'type es requerido' })

  const org = await Organization.findById(organizationId)
  if (!org) return writeJson(responseStream, headers, 404, { error: 'Organización no encontrada' })

  if (!PLANS_WITH_DOCS.includes(org.plan)) {
    return writeJson(responseStream, headers, 402, { error: 'upgrade_required' })
  }

  const session = sessionId ? await Session.findById(sessionId) : null
  const doc = await createDocument({ org, session, type })

  return writeJson(responseStream, headers, 201, {
    documentId: doc._id,
    pdfUrl: doc.pdfUrl,
    wordUrl: doc.wordUrl,
    title: doc.title
  })
}

exports.handler = awslambda.streamifyResponse(async (event, responseStream, context) => {
  context.callbackWaitsForEmptyEventLoop = false

  const origin = event.headers?.origin || event.headers?.Origin || ''
  const headers = corsHeaders(origin)
  const method = event.requestContext?.http?.method
  const path = event.rawPath || ''

  if (method === 'OPTIONS') {
    return writeJson(responseStream, headers, 204, {})
  }

  try {
    await connectDB()
    const organizationId = await verifyAuth(event)

    const count = await incrementAndCheck(organizationId, 'auth').catch((e) => {
      console.error('Error en rate limiter:', e.message)
      return 0
    })
    if (count > AUTHENTICATED_MAX) {
      return writeJson(responseStream, headers, 429, { error: 'Límite de solicitudes por hora excedido' })
    }

    if (path.endsWith('/documents/generate')) {
      await handleGenerateDocument({ event, responseStream, organizationId, headers })
    } else {
      await handleChat({ event, responseStream, organizationId, headers })
    }
  } catch (err) {
    return writeJson(responseStream, headers, err.status || 500, { error: err.message || 'Error interno del servidor' })
  }
})
