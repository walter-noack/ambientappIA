const { SYSTEM_PROMPT } = require('./promptBuilder')

// Modo "consejo breve": misma persona/reglas de Eria, pero acotado a generar
// un único mensaje corto y accionable disparado por un evento puntual de
// Valorizapp (cierre mensual, gestor por vencer) — no una conversación, por
// lo que no lleva historial ni bloque de normativa RAG (mantiene latencia y
// costo bajos en un flujo síncrono de backend).
const INSIGHT_MODE_SUFFIX = `

MODO CONSEJO BREVE (activo para este mensaje):
Responde en 1-2 frases, tono directo y cercano, sin encabezados ni listas.
No repitas datos que ya te dieron en el evento — interprétalos y da UNA
recomendación concreta y accionable. No agregues el disclaimer de "consulta
a un profesional" salvo que el consejo involucre un plazo legal específico.
Este mensaje se muestra como notificación DENTRO de Valorizapp — nunca agregues
la sugerencia de derivación "usa Valorizapp dentro de AmbientApp" (el usuario
ya está ahí). La derivación a CarbonApp sigue aplicando si corresponde.`

const TRIGGER_LABELS = {
  cierre_mensual: 'Cierre mensual de una corriente REP',
  gestor_vencimiento: 'Autorización de un gestor de residuos vencida o por vencer'
}

function buildEventBlock({ orgName, trigger, corriente, cierre, gestor }) {
  const lines = [`Evento: ${TRIGGER_LABELS[trigger] || trigger}`]
  if (orgName) lines.push(`Empresa: ${orgName}`)
  if (corriente) lines.push(`Corriente: ${corriente}`)

  if (trigger === 'cierre_mensual' && cierre) {
    lines.push(`Estado del cierre: ${cierre.estado}`)
    lines.push(`Tasa de valorización actual: ${(cierre.tasaValorizacion * 100).toFixed(1)}%`)
    lines.push(`Meta acumulada al mes: ${(cierre.metaAcumulada * 100).toFixed(1)}%`)
    lines.push(`Brecha: ${(cierre.brecha * 100).toFixed(1)} puntos porcentuales`)
  }

  if (trigger === 'gestor_vencimiento' && gestor) {
    lines.push(`Gestor: ${gestor.razonSocial}`)
    lines.push(
      gestor.diasRestantes < 0
        ? `Autorización SMA vencida hace ${Math.abs(gestor.diasRestantes)} día(s)`
        : `Autorización SMA vence en ${gestor.diasRestantes} día(s)`
    )
  }

  return `[EVENTO]\n${lines.join('\n')}\n[/EVENTO]`
}

function buildInsightPrompt({ orgName, trigger, corriente, cierre, gestor }) {
  const eventBlock = buildEventBlock({ orgName, trigger, corriente, cierre, gestor })

  const messages = [
    { role: 'user', content: eventBlock },
    { role: 'assistant', content: 'Entendido. Estoy listo para ayudarte.' },
    { role: 'user', content: 'Dame tu consejo para este evento.' }
  ]

  return { system: SYSTEM_PROMPT + INSIGHT_MODE_SUFFIX, messages }
}

module.exports = { buildInsightPrompt }
