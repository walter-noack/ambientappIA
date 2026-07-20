const express = require('express')
const Organization = require('../models/Organization')
const Session = require('../models/Session')
const auth = require('../middleware/auth')
const { authenticatedLimiter } = require('../middleware/rateLimit')
const { generateEmbedding } = require('../services/embedding')
const { retrieveChunks } = require('../services/rag')
const { buildPrompt } = require('../services/promptBuilder')
const { streamChat } = require('../services/anthropic')
const { createDocument } = require('../services/documentService')

const router = express.Router()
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

router.get('/sessions', auth, authenticatedLimiter, async (req, res) => {
  const sessions = await Session.find({ organizationId: req.organizationId })
    .sort({ updatedAt: -1 })
    .limit(50)
    .select('messages createdAt updatedAt')

  const summaries = sessions
    .filter((s) => s.messages.length > 0)
    .map((s) => {
      const firstUserMessage = s.messages.find((m) => m.role === 'user')
      const title = firstUserMessage
        ? firstUserMessage.content.slice(0, 60) + (firstUserMessage.content.length > 60 ? '…' : '')
        : 'Nueva conversación'
      return { id: s._id, title, updatedAt: s.updatedAt }
    })

  res.json(summaries)
})

router.get('/sessions/:id', auth, authenticatedLimiter, async (req, res) => {
  const session = await Session.findById(req.params.id)
  if (!session) return res.status(404).json({ error: 'Sesión no encontrada' })
  if (session.organizationId.toString() !== req.organizationId) {
    return res.status(403).json({ error: 'No tienes acceso a esta sesión' })
  }
  res.json(session)
})

router.delete('/sessions/:id', auth, authenticatedLimiter, async (req, res) => {
  const session = await Session.findById(req.params.id)
  if (!session) return res.status(404).json({ error: 'Sesión no encontrada' })
  if (session.organizationId.toString() !== req.organizationId) {
    return res.status(403).json({ error: 'No tienes acceso a esta sesión' })
  }
  await session.deleteOne()
  res.status(204).end()
})

router.post('/', auth, authenticatedLimiter, async (req, res) => {
  const { message, sessionId } = req.body
  if (!message) {
    return res.status(400).json({ error: 'message es requerido' })
  }

  const org = await Organization.findById(req.organizationId)
  if (!org) return res.status(404).json({ error: 'Organización no encontrada' })

  if (org.plan === 'free' && org.freeQuestionsUsed >= Number(process.env.FREE_QUESTIONS_LIMIT)) {
    return res.status(402).json({ error: 'free_limit_reached' })
  }

  let session = sessionId ? await Session.findById(sessionId) : null
  if (!session) {
    session = await Session.create({ organizationId: org._id, messages: [], identifiedObligations: [] })
  }

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive'
  })

  const documentType = detectDocumentTrigger(message)
  if (documentType) {
    if (!PLANS_WITH_DOCS.includes(org.plan)) {
      res.write(`data: ${JSON.stringify({ type: 'upgrade_required', documentType })}\n\n`)
      res.write(`data: ${JSON.stringify({ type: 'done', sessionId: session._id.toString() })}\n\n`)
      return res.end()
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

      res.write(`data: ${JSON.stringify({ type: 'document', documentId: doc._id, title: doc.title, pdfUrl: doc.pdfUrl, wordUrl: doc.wordUrl })}\n\n`)
      res.write(`data: ${JSON.stringify({ type: 'done', sessionId: session._id.toString() })}\n\n`)
    } catch (err) {
      res.write(`data: ${JSON.stringify({ type: 'error', message: 'Error generando el documento' })}\n\n`)
    }
    return res.end()
  }

  const queryEmbedding = await generateEmbedding(message)
  const chunks = await retrieveChunks(queryEmbedding, 5)
  const chunksUsed = chunks.map((c) => c._id?.toString()).filter(Boolean)

  const { system, messages } = buildPrompt({ org, session, chunks, userMessage: message })

  try {
    const fullText = await streamChat({
      system,
      messages,
      onChunk: (text) => {
        res.write(`data: ${JSON.stringify({ type: 'chunk', text })}\n\n`)
      },
      onComplete: () => {}
    })

    session.messages.push({ role: 'user', content: message, timestamp: new Date(), chunksUsed })
    session.messages.push({ role: 'assistant', content: fullText, timestamp: new Date(), chunksUsed })
    await session.save()

    if (org.plan === 'free') {
      org.freeQuestionsUsed += 1
      await org.save()
    }

    res.write(`data: ${JSON.stringify({ type: 'done', sessionId: session._id.toString() })}\n\n`)
    res.end()
  } catch (err) {
    res.write(`data: ${JSON.stringify({ type: 'error', message: 'Error generando la respuesta' })}\n\n`)
    res.end()
  }
})

module.exports = router
