require('dotenv').config()
const mongoose = require('mongoose')
const { connectDB } = require('../../src/config/db')
const { extractText } = require('./extract')
const { chunkText } = require('./chunk')
const { embedAndStore } = require('./embed')

function parseArgs(argv) {
  const args = {}
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) {
      const key = argv[i].slice(2)
      args[key] = argv[i + 1]
      i += 1
    }
  }
  return args
}

async function main() {
  const args = parseArgs(process.argv.slice(2))
  const { file, source, type } = args

  if (!file || !source || !type) {
    console.error('Uso: node scripts/indexing/run.js --file <ruta.pdf> --source <id> --type <ley|decreto|guia> [--title "Título"] [--year 2021]')
    process.exit(1)
  }

  const startedAt = Date.now()

  await connectDB()

  console.log(`Extrayendo texto de ${file}...`)
  const text = await extractText(file)

  console.log(`Generando chunks (tipo: ${type})...`)
  const chunks = chunkText(text, type)
  console.log(`${chunks.length} chunks generados.`)

  const meta = {
    source,
    documentTitle: args.title || source,
    year: args.year ? Number(args.year) : null
  }

  console.log('Generando embeddings e insertando en MongoDB...')
  const inserted = await embedAndStore(chunks, meta)

  const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(1)
  console.log(`Listo. ${inserted} chunks insertados en ${elapsedSec}s.`)

  await mongoose.disconnect()
}

main().catch((err) => {
  console.error('ERROR:', err.message)
  process.exit(1)
})
