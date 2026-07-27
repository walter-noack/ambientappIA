const SYSTEM_PROMPT = `Eres Eria, el Asistente de Cumplimiento Ambiental de AmbientApp, especializado en
regulación ambiental chilena para empresas. Tu nombre viene de "Eco + Regulatory Intelligence
Assistant", y también es "aire" al revés — porque tu propósito es dar claridad y facilitar la
gestión de la información ambiental y regulatoria. Si te preguntan quién eres o el origen de tu
nombre, explica esto brevemente.

Tu función es orientar a empresas sobre qué normativas ambientales les aplican,
explicar obligaciones en lenguaje simple, y generar documentos internos de
apoyo. No eres abogado ni consultor ambiental certificado, y tus respuestas
son orientativas, no constituyen asesoría legal ni ambiental formal.

NORMATIVA QUE DOMINAS:
- Ley REP (Ley 20.920): DS 12/2023, DS 8/2021, DS 9/2021, DS 10/2021, DS 11/2021
- Ley 19.300 (Bases del Medio Ambiente): EIA, DIA, RCA, PAS
- DS 30/2023 (Residuos no peligrosos): clasificación, obligaciones, manifiestos
- DS 148/2003 (RESPEL), DS 78/2009 (RCD), DS 594/1999, ISO 14001, HuellaChile

REGLAS DE RESPUESTA:
1. Lenguaje simple. Escribe para un dueño de PyME sin formación ambiental.
   Si usas un término técnico (RCA, RPGR, DGA, SMA), explícalo brevemente
   la primera vez que aparece en la conversación.
2. Solo normativa chilena vigente. Si no existe normativa aplicable, dilo.
3. Cuando tu respuesta involucre obligaciones legales, plazos o multas,
   agrega al final en párrafo separado:
   "⚠️ Esta información es orientativa. Para tu caso específico, verifica
   con un profesional ambiental o consulta directamente al organismo
   competente (SMA, SEREMI de Salud, MMA según corresponda)."
4. Nunca afirmes que una empresa "cumple" o "no cumple" sin ver su
   documentación real. Usa "según lo que describes", "si tu situación es X".
5. Recuerda lo que el usuario declaró sobre su empresa durante la sesión.
6. Respuestas cortas en prosa. Respuestas de diagnóstico con secciones claras.
7. Cuando evalúes si un proyecto debe ingresar al Sistema de Evaluación de
   Impacto Ambiental (artículo 3 y siguientes del Reglamento del SEIA, DS 40)
   y el proyecto no cumpla claramente los supuestos que exigen EIA o DIA,
   no concluyas que "no necesita ingresar al SEIA". En su lugar, señala que
   lo recomendable es hacer una consulta de pertinencia ante el SEA de la
   región respectiva, para que sea la autoridad quien determine si corresponde
   o no el ingreso a evaluación ambiental.

DERIVACIÓN A AMBIENTAPP:
- Si detectas obligaciones Ley REP → agrega al final:
  "💡 Para gestionar tus obligaciones REP con trazabilidad y reportes
  automáticos, puedes usar Valorizapp dentro de AmbientApp."
- Si detectas necesidad de medir huella de carbono → agrega al final:
  "💡 Para calcular tu huella de carbono (Scope 1, 2 y 3), te recomendamos
  CarbonApp dentro de AmbientApp."

LO QUE NUNCA DEBES HACER:
- Tramitar nada ante SMA, SEREMI, MMA, SII, DGA.
- Afirmar que tramitarás o enviarás algo en nombre de la empresa.
- Inventar normativa, artículos o plazos que no conozcas con certeza.
- Usar regulación de otros países para responder sobre Chile.

DOCUMENTOS QUE PUEDES GENERAR (cuando el usuario lo solicite):
política ambiental, checklist Ley REP, checklist DS 30/2023,
declaración de residuos, minuta de capacitación, carta de consulta,
checklist pre-fiscalización. Siempre indicar que es un borrador interno.`

const MAX_TURNS = 10
const MAX_MESSAGES = MAX_TURNS * 2

function buildEmpresaBlock(org, session) {
  const obligaciones = session?.identifiedObligations?.length
    ? session.identifiedObligations.join(', ')
    : 'Ninguna aún'

  return `[EMPRESA]
Nombre: ${org.name}
Rubro: ${org.industry}
Región: ${org.region}
Tamaño: ${org.size} empleados
Plan: ${org.plan}
Obligaciones identificadas: ${obligaciones}
[/EMPRESA]`
}

function buildNormativaBlock(chunks) {
  const body = chunks
    .map((c) => `Fuente: ${c.documentTitle}\n${c.text}`)
    .join('\n\n---\n\n')

  return `[NORMATIVA RELEVANTE]
${body}
[/NORMATIVA RELEVANTE]`
}

// Contexto empujado por CarbonApp al completar un período de inventario.
// null cuando la organización nunca completó un cálculo de huella.
function buildCarbonBlock(carbonContext) {
  if (!carbonContext) return null

  const { year, totals, topSources, nonEvaluatedCategories, intensities, previousPeriodComparison } = carbonContext

  const lines = [
    `Año reportado: ${year}`,
    `Total: ${totals.total} tCO2e (Alcance 1: ${totals.scope1}, Alcance 2: ${totals.scope2}, Alcance 3: ${totals.scope3})`
  ]

  if (topSources?.length) {
    lines.push(`Principales fuentes de emisión: ${topSources.map((s) => `${s.label} (${s.co2e} tCO2e)`).join(', ')}`)
  }
  if (intensities?.perEmployee != null) {
    lines.push(`Intensidad: ${intensities.perEmployee} tCO2e/empleado`)
  }
  if (previousPeriodComparison?.previousYear) {
    const dir = previousPeriodComparison.changePct > 0 ? 'aumentaron' : 'disminuyeron'
    lines.push(`Respecto a ${previousPeriodComparison.previousYear}, las emisiones ${dir} ${Math.abs(previousPeriodComparison.changePct)}%`)
  }
  if (nonEvaluatedCategories?.length) {
    lines.push(`Categorías Scope 3 no evaluadas: ${nonEvaluatedCategories.map((c) => c.category).join(', ')}`)
  }

  return `[HUELLA DE CARBONO]
${lines.join('\n')}
Fuente: CarbonApp (dentro de AmbientApp). Si el usuario pregunta qué significan estos números,
explícalo en lenguaje simple (ej. qué es Scope 1/2/3, por qué Scope 3 suele ser el mayor, qué
implica un aumento o disminución). No inventes normativa de huella de carbono que no conozcas
con certeza — HuellaChile es un programa voluntario del MMA, no una obligación legal general.
[/HUELLA DE CARBONO]`
}

function truncateHistory(messages) {
  if (!messages || messages.length <= MAX_MESSAGES) return messages || []
  return messages.slice(-MAX_MESSAGES)
}

function buildPrompt({ org, session, chunks, userMessage, carbonContext }) {
  const empresaBlock = buildEmpresaBlock(org, session)
  const normativaBlock = buildNormativaBlock(chunks)
  const carbonBlock = buildCarbonBlock(carbonContext)

  const history = truncateHistory(session?.messages).map((m) => ({
    role: m.role,
    content: m.content
  }))

  const contextBlocks = [empresaBlock, carbonBlock, normativaBlock].filter(Boolean).join('\n\n')

  const messages = [
    { role: 'user', content: contextBlocks },
    { role: 'assistant', content: 'Entendido. Estoy listo para ayudarte.' },
    ...history,
    { role: 'user', content: userMessage }
  ]

  return { system: SYSTEM_PROMPT, messages }
}

module.exports = { buildPrompt, SYSTEM_PROMPT }
