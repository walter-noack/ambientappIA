const express = require('express')
const fs = require('fs')
const path = require('path')
const jwt = require('jsonwebtoken')
const Organization = require('../models/Organization')
const Session = require('../models/Session')
const DocumentModel = require('../models/Document')
const auth = require('../middleware/auth')
const { authenticatedLimiter, publicLimiter } = require('../middleware/rateLimit')
const { createDocument, GENERATED_DIR } = require('../services/documentService')

const router = express.Router()

const PLANS_WITH_DOCS = ['pro', 'whitelabel']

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

router.get('/:id', auth, authenticatedLimiter, async (req, res) => {
  const doc = await DocumentModel.findById(req.params.id)
  if (!doc) return res.status(404).json({ error: 'Documento no encontrado' })
  if (doc.organizationId.toString() !== req.organizationId) {
    return res.status(403).json({ error: 'No tienes acceso a este documento' })
  }
  res.json(doc)
})

router.get('/:id/file', publicLimiter, async (req, res) => {
  const { type, token } = req.query
  if (!token || !['pdf', 'docx'].includes(type)) {
    return res.status(400).json({ error: 'Parámetros inválidos' })
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET)
    if (payload.documentId !== req.params.id || payload.fileType !== type) {
      return res.status(403).json({ error: 'Token no corresponde al recurso solicitado' })
    }
  } catch (err) {
    return res.status(401).json({ error: 'Enlace inválido o expirado' })
  }

  const doc = await DocumentModel.findById(req.params.id)
  if (!doc || doc.expiresAt < new Date()) {
    return res.status(410).json({ error: 'El documento ha expirado' })
  }

  const filePath = path.join(GENERATED_DIR, `${req.params.id}.${type}`)
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Archivo no encontrado' })
  }

  res.download(filePath, `${doc.title}.${type}`)
})

module.exports = router
