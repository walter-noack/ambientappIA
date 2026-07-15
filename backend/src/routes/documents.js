const express = require('express')
const fs = require('fs')
const path = require('path')
const jwt = require('jsonwebtoken')
const Organization = require('../models/Organization')
const Session = require('../models/Session')
const DocumentModel = require('../models/Document')
const auth = require('../middleware/auth')
const { generateDocumentContent, renderPDF, renderWord } = require('../services/docgen')

const router = express.Router()

const GENERATED_DIR = path.join(__dirname, '..', '..', 'generated')
const EXPIRATION_HOURS = 48
const PLANS_WITH_DOCS = ['pro', 'whitelabel']

function summarizeSession(session) {
  if (!session || !session.messages.length) return ''
  return session.messages
    .slice(-10)
    .map((m) => `${m.role}: ${m.content}`)
    .join('\n')
}

function signFileToken(documentId, fileType) {
  return jwt.sign({ documentId, fileType }, process.env.JWT_SECRET, {
    expiresIn: `${EXPIRATION_HOURS}h`
  })
}

router.post('/generate', auth, async (req, res) => {
  const { type, sessionId } = req.body
  if (!type) return res.status(400).json({ error: 'type es requerido' })

  const org = await Organization.findById(req.organizationId)
  if (!org) return res.status(404).json({ error: 'Organización no encontrada' })

  if (!PLANS_WITH_DOCS.includes(org.plan)) {
    return res.status(402).json({ error: 'upgrade_required' })
  }

  const session = sessionId ? await Session.findById(sessionId) : null
  const sessionSummary = summarizeSession(session)

  const contentMarkdown = await generateDocumentContent({ type, org, sessionSummary })
  const title = contentMarkdown.split('\n').find((l) => l.trim())?.replace(/^#+\s*/, '') || type

  const [pdfBuffer, wordBuffer] = await Promise.all([renderPDF(contentMarkdown), renderWord(contentMarkdown)])

  const expiresAt = new Date(Date.now() + EXPIRATION_HOURS * 60 * 60 * 1000)

  const doc = await DocumentModel.create({
    organizationId: org._id,
    sessionId: session?._id,
    type,
    title,
    contentMarkdown,
    expiresAt
  })

  fs.mkdirSync(GENERATED_DIR, { recursive: true })
  fs.writeFileSync(path.join(GENERATED_DIR, `${doc._id}.pdf`), pdfBuffer)
  fs.writeFileSync(path.join(GENERATED_DIR, `${doc._id}.docx`), wordBuffer)

  const pdfToken = signFileToken(doc._id.toString(), 'pdf')
  const wordToken = signFileToken(doc._id.toString(), 'docx')

  doc.pdfUrl = `/api/documents/${doc._id}/file?type=pdf&token=${pdfToken}`
  doc.wordUrl = `/api/documents/${doc._id}/file?type=docx&token=${wordToken}`
  await doc.save()

  res.status(201).json({
    documentId: doc._id,
    pdfUrl: doc.pdfUrl,
    wordUrl: doc.wordUrl,
    title: doc.title
  })
})

router.get('/:id', auth, async (req, res) => {
  const doc = await DocumentModel.findById(req.params.id)
  if (!doc) return res.status(404).json({ error: 'Documento no encontrado' })
  if (doc.organizationId.toString() !== req.organizationId) {
    return res.status(403).json({ error: 'No tienes acceso a este documento' })
  }
  res.json(doc)
})

router.get('/:id/file', async (req, res) => {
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
