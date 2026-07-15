const fs = require('fs')
const pdf = require('pdf-parse')

async function extractText(pdfPath) {
  const buffer = fs.readFileSync(pdfPath)
  const data = await pdf(buffer)

  let text = data.text

  // Elimina encabezados repetidos tipo "Biblioteca del Congreso Nacional de Chile - www.leychile.cl..."
  text = text
    .split('\n')
    .filter((line) => !/biblioteca del congreso nacional|www\.leychile\.cl|documento generado el/i.test(line))
    .join('\n')

  // Elimina numeración de página tipo "página 1 de 26"
  text = text.replace(/p[aá]gina\s+\d+\s+de\s+\d+/gi, '')

  // Colapsa líneas vacías múltiples
  text = text.replace(/\n{3,}/g, '\n\n')

  return text.trim()
}

module.exports = { extractText }
