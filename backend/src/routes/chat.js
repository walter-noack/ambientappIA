const express = require('express')
const auth = require('../middleware/auth')
const { authenticatedLimiter } = require('../middleware/rateLimit')
const { prepareChatSession, streamChatMessage, NotFoundError, FreeLimitError } = require('../services/chatService')
const chatSessions = require('./chatSessions')

const router = express.Router()

router.use('/', chatSessions)

router.post('/', auth, authenticatedLimiter, async (req, res) => {
  const { message, sessionId } = req.body
  if (!message) {
    return res.status(400).json({ error: 'message es requerido' })
  }

  let org, session
  try {
    ;({ org, session } = await prepareChatSession({ organizationId: req.organizationId, sessionId }))
  } catch (err) {
    if (err instanceof NotFoundError) return res.status(404).json({ error: 'Organización no encontrada' })
    if (err instanceof FreeLimitError) return res.status(402).json({ error: 'free_limit_reached' })
    return res.status(500).json({ error: 'Error interno del servidor' })
  }

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive'
  })

  await streamChatMessage({
    org,
    session,
    message,
    onEvent: (event) => res.write(`data: ${JSON.stringify(event)}\n\n`)
  })

  res.end()
})

module.exports = router
