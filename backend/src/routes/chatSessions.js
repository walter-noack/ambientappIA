const express = require('express')
const Session = require('../models/Session')
const auth = require('../middleware/auth')
const { authenticatedLimiter } = require('../middleware/rateLimit')

const router = express.Router()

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

module.exports = router
