const OpenAI = require('openai')
const KnowledgeChunk = require('../../src/models/KnowledgeChunk')

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

const DELAY_MS = 100
const MAX_RETRIES = 3

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function generateEmbeddingWithRetry(text) {
  let lastError
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await openai.embeddings.create({
        model: 'text-embedding-3-small',
        input: text
      })
      return response.data[0].embedding
    } catch (err) {
      lastError = err
      if (attempt < MAX_RETRIES) await sleep(DELAY_MS * attempt)
    }
  }
  throw lastError
}

async function embedAndStore(chunks, meta) {
  const total = chunks.length
  let inserted = 0

  for (let i = 0; i < total; i++) {
    const chunk = chunks[i]
    const chunkId = `${meta.source}_${chunk.chunkId}`

    const embedding = await generateEmbeddingWithRetry(chunk.text)

    await KnowledgeChunk.findOneAndUpdate(
      { chunkId },
      {
        chunkId,
        source: meta.source,
        documentTitle: meta.documentTitle,
        year: meta.year,
        article: chunk.article,
        section: chunk.section,
        topic: meta.topic || [],
        rubroRelevante: meta.rubroRelevante || ['todos'],
        obligadoTipo: meta.obligadoTipo || ['todos'],
        vigente: true,
        ultimaRevision: new Date(),
        text: chunk.text,
        embedding
      },
      { upsert: true, new: true }
    )

    inserted += 1
    console.log(`Chunk ${inserted}/${total} — ${chunkId} ✓`)

    if (i < total - 1) await sleep(DELAY_MS)
  }

  return inserted
}

module.exports = { embedAndStore }
