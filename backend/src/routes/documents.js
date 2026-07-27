const express = require('express')
const Organization = require('../models/Organization')
const Session = require('../models/Session')
const auth = require('../middleware/auth')
const { authenticatedLimiter } = require('../middleware/rateLimit')
const { createDocument } = require('../services/documentService')
const documentsMeta = require('./documentsMeta')

const router = express.Router()
const PLANS_WITH_DOCS = ['pro', 'whitelabel']

router.use('/', documentsMeta)

router.post('/generate', auth, authenticatedLimiter, async (req, res) => {
  const { type, sessionId } = req.body
  if (!type) return res.status(400).json({ error: 'type es requerido' })

  const org = await Organization.findById(req.organizationId)
  if (!org) return res.status(404).json({ error: 'Organización no encontrada' })

  if (!PLANS_WITH_DOCS.includes(org.plan)) {
    return res.status(402).json({ error: 'upgrade_required' })
  }

  const session = sessionId ? await Session.findById(sessionId) : null
  const doc = await createDocument({ org, session, type })

  res.status(201).json({
    documentId: doc._id,
    pdfUrl: doc.pdfUrl,
    wordUrl: doc.wordUrl,
    title: doc.title
  })
})

module.exports = router
