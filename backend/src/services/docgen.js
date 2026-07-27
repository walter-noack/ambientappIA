const { Document, Packer, Paragraph, HeadingLevel, TextRun } = require('docx')
const Anthropic = require('@anthropic-ai/sdk')

// En Lambda usamos el Chromium liviano de @sparticuz/chromium (la app corre
// en un contenedor, sin el navegador completo que trae `puppeteer`). En
// local seguimos con `puppeteer` normal, que ya trae su propio Chromium.
async function launchBrowser() {
  if (process.env.AWS_LAMBDA_FUNCTION_NAME) {
    const chromium = require('@sparticuz/chromium')
    const puppeteer = require('puppeteer-core')
    return puppeteer.launch({
      args: chromium.args,
      executablePath: await chromium.executablePath(),
      headless: chromium.headless
    })
  }
  const puppeteer = require('puppeteer')
  return puppeteer.launch({ headless: true, args: ['--no-sandbox'] })
}

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

const DOC_PROMPTS = {
  politica: 'Redacta una política ambiental interna para la empresa, en formato Markdown, cubriendo compromiso de la dirección, cumplimiento normativo, gestión de residuos y mejora continua.',
  checklist_rep: 'Redacta un checklist en Markdown de las obligaciones de la empresa bajo la Ley REP (Ley 20.920) según su rubro.',
  checklist_ds30: 'Redacta un checklist en Markdown de las obligaciones de la empresa bajo el DS 30/2023 de residuos no peligrosos.',
  declaracion: 'Redacta un borrador de declaración de residuos en Markdown, con los campos típicos que debe completar la empresa.',
  minuta: 'Redacta una minuta de capacitación ambiental interna en Markdown para los trabajadores de la empresa.',
  carta: 'Redacta una carta de consulta formal en Markdown dirigida al organismo competente (SMA o SEREMI), explicando la duda ambiental de la empresa.',
  prefiscalizacion: 'Redacta un checklist de preparación pre-fiscalización en Markdown, cubriendo los documentos y registros que la empresa debería tener listos.'
}

async function generateDocumentContent({ type, org, sessionSummary }) {
  const instruction = DOC_PROMPTS[type]
  if (!instruction) throw new Error(`Tipo de documento desconocido: ${type}`)

  const prompt = `${instruction}

Datos de la empresa:
- Nombre: ${org.name}
- Rubro: ${org.industry}
- Región: ${org.region}
- Tamaño: ${org.size} empleados

Contexto de la conversación con el usuario:
${sessionSummary || 'Sin contexto adicional.'}

Indica siempre al inicio que este es un borrador interno, no un documento con validez legal.`

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 4096,
    temperature: 0.3,
    messages: [{ role: 'user', content: prompt }]
  })

  return response.content
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('\n')
}

function markdownToHtml(markdown) {
  const lines = markdown.split('\n')
  const htmlParts = []
  let inList = false

  for (const rawLine of lines) {
    const line = rawLine.trim()

    if (/^###\s+/.test(line)) {
      if (inList) { htmlParts.push('</ul>'); inList = false }
      htmlParts.push(`<h3>${line.replace(/^###\s+/, '')}</h3>`)
    } else if (/^##\s+/.test(line)) {
      if (inList) { htmlParts.push('</ul>'); inList = false }
      htmlParts.push(`<h2>${line.replace(/^##\s+/, '')}</h2>`)
    } else if (/^#\s+/.test(line)) {
      if (inList) { htmlParts.push('</ul>'); inList = false }
      htmlParts.push(`<h1>${line.replace(/^#\s+/, '')}</h1>`)
    } else if (/^[-*]\s+/.test(line)) {
      if (!inList) { htmlParts.push('<ul>'); inList = true }
      htmlParts.push(`<li>${line.replace(/^[-*]\s+/, '')}</li>`)
    } else if (line === '') {
      if (inList) { htmlParts.push('</ul>'); inList = false }
    } else {
      if (inList) { htmlParts.push('</ul>'); inList = false }
      const bolded = line.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      htmlParts.push(`<p>${bolded}</p>`)
    }
  }
  if (inList) htmlParts.push('</ul>')

  return htmlParts.join('\n')
}

async function renderPDF(markdownContent) {
  const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
body { font-family: Arial, sans-serif; padding: 40px; line-height: 1.5; }
h1 { font-size: 20px; } h2 { font-size: 16px; } h3 { font-size: 14px; }
</style></head><body>${markdownToHtml(markdownContent)}</body></html>`

  const browser = await launchBrowser()
  try {
    const page = await browser.newPage()
    await page.setContent(html, { waitUntil: 'networkidle0' })
    const buffer = await page.pdf({ format: 'A4', printBackground: true, margin: { top: '20mm', bottom: '20mm', left: '15mm', right: '15mm' } })
    return buffer
  } finally {
    await browser.close()
  }
}

async function renderWord(markdownContent) {
  const lines = markdownContent.split('\n')
  const paragraphs = []

  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (line === '') continue

    if (/^###\s+/.test(line)) {
      paragraphs.push(new Paragraph({ text: line.replace(/^###\s+/, ''), heading: HeadingLevel.HEADING_3 }))
    } else if (/^##\s+/.test(line)) {
      paragraphs.push(new Paragraph({ text: line.replace(/^##\s+/, ''), heading: HeadingLevel.HEADING_2 }))
    } else if (/^#\s+/.test(line)) {
      paragraphs.push(new Paragraph({ text: line.replace(/^#\s+/, ''), heading: HeadingLevel.HEADING_1 }))
    } else if (/^[-*]\s+/.test(line)) {
      paragraphs.push(new Paragraph({ text: line.replace(/^[-*]\s+/, ''), bullet: { level: 0 } }))
    } else {
      paragraphs.push(new Paragraph({ children: [new TextRun(line.replace(/\*\*/g, ''))] }))
    }
  }

  const doc = new Document({ sections: [{ children: paragraphs }] })
  return Packer.toBuffer(doc)
}

module.exports = { generateDocumentContent, renderPDF, renderWord }
