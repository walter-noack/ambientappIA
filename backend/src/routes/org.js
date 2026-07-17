const express = require('express')
const Organization = require('../models/Organization')
const auth = require('../middleware/auth')
const { authenticatedLimiter } = require('../middleware/rateLimit')

const router = express.Router()

router.get('/', auth, authenticatedLimiter, async (req, res) => {
  const org = await Organization.findById(req.organizationId).select('-passwordHash')
  if (!org) return res.status(404).json({ error: 'Organización no encontrada' })
  res.json(org)
})

router.put('/', auth, authenticatedLimiter, async (req, res) => {
  const { name, industry, ciiu, region, size } = req.body
  const org = await Organization.findByIdAndUpdate(
    req.organizationId,
    { name, industry, ciiu, region, size },
    { new: true }
  ).select('-passwordHash')

  if (!org) return res.status(404).json({ error: 'Organización no encontrada' })
  res.json(org)
})

module.exports = router
