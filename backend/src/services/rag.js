const KnowledgeChunk = require('../models/KnowledgeChunk')

async function retrieveChunks(queryEmbedding, limit = 5) {
  const results = await KnowledgeChunk.aggregate([
    {
      $search: {
        index: 'vector_index',
        knnBeta: {
          vector: queryEmbedding,
          path: 'embedding',
          k: limit * 3,
          filter: { equals: { path: 'vigente', value: true } }
        }
      }
    },
    { $limit: limit * 3 },
    {
      $project: {
        text: 1,
        documentTitle: 1,
        source: 1,
        article: 1,
        section: 1,
        score: { $meta: 'searchScore' }
      }
    }
  ])

  // Re-ranking: si dos chunks del mismo artículo/fuente aparecen, mantener solo el de mayor score
  const bestByArticle = new Map()
  for (const chunk of results) {
    const key = `${chunk.source}_${chunk.article || chunk.section || chunk._id}`
    const existing = bestByArticle.get(key)
    if (!existing || chunk.score > existing.score) {
      bestByArticle.set(key, chunk)
    }
  }

  return [...bestByArticle.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
}

module.exports = { retrieveChunks }
