const express = require('express')
const DocumentModel = require('../models/Document')
const auth = require('../middleware/auth')
const { authenticatedLimiter } = require('../middleware/rateLimit')

const router = express.Router()

router.get('/:id', auth, authenticatedLimiter, async (req, res) => {
  const doc = await DocumentModel.findById(req.params.id)
  if (!doc) return res.status(404).json({ error: 'Documento no encontrado' })
  if (doc.organizationId.toString() !== req.organizationId) {
    return res.status(403).json({ error: 'No tienes acceso a este documento' })
  }
  res.json(doc)
})

module.exports = router
