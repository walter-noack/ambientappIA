const Organization = require('../models/Organization')

async function requireAdmin(req, res, next) {
  const org = await Organization.findById(req.organizationId).select('isAdmin')
  if (!org?.isAdmin) return res.status(403).json({ error: 'No autorizado' })
  next()
}

module.exports = requireAdmin
