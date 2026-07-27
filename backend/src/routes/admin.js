const express = require('express')
const Organization = require('../models/Organization')
const auth = require('../middleware/auth')
const requireAdmin = require('../middleware/requireAdmin')

const router = express.Router()

const VALID_PLANS = ['free', 'basic', 'pro', 'whitelabel']

router.get('/organizations', auth, requireAdmin, async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1)
  const limit = Math.min(Number(req.query.limit) || 50, 200)

  const [organizations, total] = await Promise.all([
    Organization.find()
      .select('email plan industry region size freeQuestionsUsed createdAt')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Organization.countDocuments()
  ])

  res.json({ organizations, total, page, limit })
})

router.patch('/organizations/:id', auth, requireAdmin, async (req, res) => {
  const { plan } = req.body
  if (!VALID_PLANS.includes(plan)) return res.status(400).json({ error: 'Plan inválido' })

  const org = await Organization.findByIdAndUpdate(req.params.id, { plan }, { new: true })
    .select('email plan industry region size freeQuestionsUsed createdAt')
  if (!org) return res.status(404).json({ error: 'Organización no encontrada' })
  res.json(org)
})

router.delete('/organizations/:id', auth, requireAdmin, async (req, res) => {
  if (req.params.id === req.organizationId) {
    return res.status(400).json({ error: 'No puedes eliminar tu propia cuenta' })
  }
  const org = await Organization.findByIdAndDelete(req.params.id)
  if (!org) return res.status(404).json({ error: 'Organización no encontrada' })
  res.status(204).end()
})

module.exports = router
