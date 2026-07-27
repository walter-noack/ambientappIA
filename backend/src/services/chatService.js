const Organization = require('../models/Organization')
const Session = require('../models/Session')
const CarbonContext = require('../models/CarbonContext')
const { generateEmbedding } = require('./embedding')
const { retrieveChunks } = require('./rag')
const { buildPrompt } = require('./promptBuilder')
const { streamChat } = require('./anthropic')
const { createDocument } = require('./documentService')

const PLANS_WITH_DOCS = ['pro', 'whitelabel']

const DOC_TRIGGERS = {
  politica: ['política ambiental', 'política de medio ambiente'],
  checklist_rep: ['checklist rep', 'checklist ley rep', 'lista rep'],
  checklist_ds30: ['checklist residuos', 'checklist ds30', 'obligaciones residuos'],
  declaracion: ['declaración de residuos', 'registro de residuos'],
  minuta: ['minuta de capacitación', 'capacitación ambiental'],
  carta: ['carta para la seremi', 'carta para la sma', 'carta de consulta'],
  prefiscalizacion: ['fiscalización', 'visita sma', 'me van a fiscalizar']
}

function detectDocumentTrigger(message) {
  const lower = message.toLowerCase()
  for (const [type, phrases] of Object.entries(DOC_TRIGGERS)) {
    if (phrases.some((phrase) => lower.includes(phrase))) return type
  }
  return null
}

class NotFoundError extends Error {}
class FreeLimitError extends Error {}

// Valida organización y sesión antes de comprometerse a un transporte de
// respuesta (SSE vs JSON de error) — el caller decide qué headers mandar
// según si esto lanza o no.
async function prepareChatSession({ organizationId, sessionId }) {
  const org = await Organization.findById(organizationId)
  if (!org) throw new NotFoundError('Organización no encontrada')

  if (org.plan === 'free' && org.freeQuestionsUsed >= Number(process.env.FREE_QUESTIONS_LIMIT)) {
    throw new FreeLimitError('free_limit_reached')
  }

  let session = sessionId ? await Session.findById(sessionId) : null
  if (!session) {
    session = await Session.create({ organizationId: org._id, messages: [], identifiedObligations: [] })
  }

  return { org, session }
}

// Ejecuta el turno de chat (detección de documento o RAG + streaming) y
// emite eventos vía onEvent — el caller traduce cada evento al formato SSE
// de su transporte real (Express res.write, o un Lambda responseStream).
async function streamChatMessage({ org, session, message, onEvent }) {
  const documentType = detectDocumentTrigger(message)

  if (documentType) {
    if (!PLANS_WITH_DOCS.includes(org.plan)) {
      onEvent({ type: 'upgrade_required', documentType })
      onEvent({ type: 'done', sessionId: session._id.toString() })
      return
    }

    try {
      session.messages.push({ role: 'user', content: message, timestamp: new Date(), chunksUsed: [] })
      const doc = await createDocument({ org, session, type: documentType })
      session.messages.push({
        role: 'assistant',
        content: `Generé el documento "${doc.title}". Puedes descargarlo desde el enlace de abajo.`,
        timestamp: new Date(),
        chunksUsed: []
      })
      await session.save()

      onEvent({ type: 'document', documentId: doc._id, title: doc.title, pdfUrl: doc.pdfUrl, wordUrl: doc.wordUrl })
      onEvent({ type: 'done', sessionId: session._id.toString() })
    } catch (err) {
      onEvent({ type: 'error', message: 'Error generando el documento' })
    }
    return
  }

  const queryEmbedding = await generateEmbedding(message)
  const chunks = await retrieveChunks(queryEmbedding, 5)
  const chunksUsed = chunks.map((c) => c._id?.toString()).filter(Boolean)

  // Contexto de huella de carbono empujado por CarbonApp, si existe (el más
  // reciente que la organización haya completado). No bloquea el chat si no hay.
  const carbonContext = org.email
    ? await CarbonContext.findOne({ email: org.email.toLowerCase() }).sort({ year: -1 })
    : null

  const { system, messages } = buildPrompt({ org, session, chunks, userMessage: message, carbonContext })

  try {
    const fullText = await streamChat({
      system,
      messages,
      onChunk: (text) => onEvent({ type: 'chunk', text }),
      onComplete: () => {}
    })

    session.messages.push({ role: 'user', content: message, timestamp: new Date(), chunksUsed })
    session.messages.push({ role: 'assistant', content: fullText, timestamp: new Date(), chunksUsed })
    await session.save()

    if (org.plan === 'free') {
      org.freeQuestionsUsed += 1
      await org.save()
    }

    onEvent({ type: 'done', sessionId: session._id.toString() })
  } catch (err) {
    onEvent({ type: 'error', message: 'Error generando la respuesta' })
  }
}

module.exports = { prepareChatSession, streamChatMessage, NotFoundError, FreeLimitError }
