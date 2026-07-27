const express = require('express')
const CarbonContext = require('../models/CarbonContext')
const WasteContext = require('../models/WasteContext')
const internalAuth = require('../middleware/internalAuth')
const { generateInsight } = require('../services/anthropic')
const { buildInsightPrompt } = require('../services/insightPromptBuilder')

const router = express.Router()
router.use(internalAuth)

// POST /api/internal/carbon-context
// CarbonApp empuja acá el resumen del período apenas lo completa. Upsert por
// email+year: si el usuario recompleta el mismo año, se reemplaza el contexto.
router.post('/carbon-context', async (req, res) => {
  try {
    const {
      email, year, orgName, totals, topSources,
      nonEvaluatedCategories, intensities, previousPeriodComparison
    } = req.body

    if (!email || !year || !totals) {
      return res.status(400).json({ error: 'email, year y totals son requeridos' })
    }

    const context = await CarbonContext.findOneAndUpdate(
      { email: email.toLowerCase(), year },
      { orgName, totals, topSources, nonEvaluatedCategories, intensities, previousPeriodComparison },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    )

    res.status(200).json({ ok: true, id: context._id })
  } catch (err) {
    res.status(500).json({ error: err.message || 'Error guardando el contexto' })
  }
})

// POST /api/internal/waste-context
// Valorizapp empuja acá el resumen de cumplimiento REP apenas cierra un mes
// o detecta un evento relevante. Upsert por email+year, igual que carbon-context.
router.post('/waste-context', async (req, res) => {
  try {
    const { email, year, orgName, corrientesActivas, cierres, gestoresProximosVencer } = req.body

    if (!email || !year) {
      return res.status(400).json({ error: 'email y year son requeridos' })
    }

    const context = await WasteContext.findOneAndUpdate(
      { email: email.toLowerCase(), year },
      { orgName, corrientesActivas, cierres, gestoresProximosVencer },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    )

    res.status(200).json({ ok: true, id: context._id })
  } catch (err) {
    res.status(500).json({ error: err.message || 'Error guardando el contexto' })
  }
})

// POST /api/internal/waste-insights
// Valorizapp llama esto puntualmente ante un evento (cierre mensual en
// riesgo/cumplido, gestor por vencer) para obtener un consejo corto generado
// por Eria. No es una conversación — no persiste sesión, respuesta síncrona.
router.post('/waste-insights', async (req, res) => {
  try {
    const { email, orgName, trigger, corriente, cierre, gestor } = req.body

    if (!email || !trigger) {
      return res.status(400).json({ error: 'email y trigger son requeridos' })
    }

    const { system, messages } = buildInsightPrompt({ orgName, trigger, corriente, cierre, gestor })
    const mensaje = await generateInsight({ system, messages })

    res.status(200).json({ mensaje })
  } catch (err) {
    res.status(500).json({ error: err.message || 'Error generando el consejo' })
  }
})

module.exports = router
