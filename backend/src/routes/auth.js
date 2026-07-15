const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const Organization = require('../models/Organization')

const router = express.Router()

function signToken(organizationId) {
  return jwt.sign({ organizationId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN
  })
}

router.post('/register', async (req, res) => {
  const { email, password } = req.body
  if (!email || !password) {
    return res.status(400).json({ error: 'email y password son requeridos' })
  }

  const existing = await Organization.findOne({ email })
  if (existing) {
    return res.status(409).json({ error: 'El email ya está registrado' })
  }

  const passwordHash = await bcrypt.hash(password, 12)
  const org = await Organization.create({
    email,
    passwordHash,
    plan: 'free',
    freeQuestionsUsed: 0
  })

  const token = signToken(org._id.toString())
  res.status(201).json({ token })
})

router.post('/login', async (req, res) => {
  const { email, password } = req.body
  if (!email || !password) {
    return res.status(400).json({ error: 'email y password son requeridos' })
  }

  const org = await Organization.findOne({ email })
  if (!org) {
    return res.status(401).json({ error: 'Credenciales inválidas' })
  }

  const valid = await bcrypt.compare(password, org.passwordHash)
  if (!valid) {
    return res.status(401).json({ error: 'Credenciales inválidas' })
  }

  const token = signToken(org._id.toString())
  res.json({ token })
})

module.exports = router
