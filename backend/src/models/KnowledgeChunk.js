const mongoose = require('mongoose')

const knowledgeChunkSchema = new mongoose.Schema(
  {
    chunkId: { type: String, unique: true },
    source: String,
    documentTitle: String,
    year: Number,
    article: String,
    section: String,
    topic: [String],
    rubroRelevante: [String],
    obligadoTipo: [String],
    vigente: { type: Boolean, default: true },
    ultimaRevision: Date,
    text: String,
    // Índice vectorial creado manualmente en Atlas (vector_index), no en Mongoose
    embedding: [Number]
  },
  { collection: 'knowledge_chunks' }
)

module.exports = mongoose.model('KnowledgeChunk', knowledgeChunkSchema)
