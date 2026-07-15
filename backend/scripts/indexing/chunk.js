const TARGET_TOKENS_MIN = 800
const TARGET_TOKENS_MAX = 1200
const OVERLAP_TOKENS = 150

// Aproximación simple: ~4 caracteres por token (suficiente para chunking, no para billing)
function estimateTokens(text) {
  return Math.ceil(text.length / 4)
}

function charsForTokens(tokens) {
  return tokens * 4
}

function splitBySize(text, label) {
  const maxChars = charsForTokens(TARGET_TOKENS_MAX)
  const overlapChars = charsForTokens(OVERLAP_TOKENS)

  if (estimateTokens(text) <= TARGET_TOKENS_MAX) {
    return [{ text, label }]
  }

  const parts = []
  let start = 0
  let index = 1
  while (start < text.length) {
    const end = Math.min(start + maxChars, text.length)
    parts.push({ text: text.slice(start, end), label: `${label}_p${index}` })
    if (end >= text.length) break
    start = end - overlapChars
    index += 1
  }
  return parts
}

function chunkLeyODecreto(text) {
  // Divide por encabezados reales de artículo ("Artículo 1º." al inicio de línea).
  // No usar un regex "suelto": el texto legal está lleno de referencias inline a
  // otros artículos ("conforme al artículo 3° de la ley") que no son encabezados
  // y generaban chunkIds duplicados que se sobrescribían entre sí en el upsert.
  const articleRegex = /^[ \t]*Art[íi]culo\s+\d+[°º]?\.-?\s/gm
  const matches = [...text.matchAll(articleRegex)]

  if (matches.length === 0) {
    return splitBySize(text, 'sin_articulo').map((c, i) => ({
      chunkId: `${c.label}`,
      text: c.text.trim(),
      article: null,
      section: null
    }))
  }

  const chunks = []
  const occurrences = {}
  for (let i = 0; i < matches.length; i++) {
    const start = matches[i].index
    const end = i + 1 < matches.length ? matches[i + 1].index : text.length
    const articleText = text.slice(start, end).trim()
    const articleNumber = matches[i][0].replace(/[^\d]/g, '')

    // Leyes y decretos suelen reiniciar la numeración en "disposiciones
    // transitorias" u otras secciones — desambiguar por número de ocurrencia
    // en vez de asumir que "Artículo N" es único en todo el documento.
    occurrences[articleNumber] = (occurrences[articleNumber] || 0) + 1
    const occurrence = occurrences[articleNumber]
    const label = occurrence === 1 ? `art${articleNumber}` : `art${articleNumber}_occ${occurrence}`

    const parts = splitBySize(articleText, label)
    for (const part of parts) {
      chunks.push({
        chunkId: part.label,
        text: part.text.trim(),
        article: articleNumber,
        section: null
      })
    }
  }
  return chunks
}

function chunkGuia(text) {
  // Divide por encabezados: líneas cortas en mayúsculas o numeradas ("1. Introducción")
  const headingRegex = /^(?:\d+\.\s+.{3,80}|[A-ZÁÉÍÓÚÑ][A-ZÁÉÍÓÚÑ\s]{5,80})$/gm
  const matches = [...text.matchAll(headingRegex)]

  if (matches.length === 0) {
    return splitBySize(text, 'seccion').map((c) => ({
      chunkId: c.label,
      text: c.text.trim(),
      article: null,
      section: null
    }))
  }

  const chunks = []
  for (let i = 0; i < matches.length; i++) {
    const start = matches[i].index
    const end = i + 1 < matches.length ? matches[i + 1].index : text.length
    const sectionTitle = matches[i][0].trim()
    const sectionText = text.slice(start, end).trim()

    const parts = splitBySize(sectionText, sectionTitle.slice(0, 30).replace(/\s+/g, '_').toLowerCase())
    for (const part of parts) {
      chunks.push({
        chunkId: part.label,
        text: part.text.trim(),
        article: null,
        section: sectionTitle
      })
    }
  }
  return chunks
}

function chunkText(text, type) {
  if (type === 'ley' || type === 'decreto') {
    return chunkLeyODecreto(text)
  }
  if (type === 'guia') {
    return chunkGuia(text)
  }
  throw new Error(`Tipo de documento desconocido: ${type}`)
}

module.exports = { chunkText }
