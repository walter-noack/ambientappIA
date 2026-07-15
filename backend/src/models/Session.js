const mongoose = require('mongoose')

const messageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['user', 'assistant'] },
    content: String,
    timestamp: { type: Date, default: Date.now },
    chunksUsed: [String]
  },
  { _id: false }
)

const sessionSchema = new mongoose.Schema(
  {
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization' },
    messages: [messageSchema],
    identifiedObligations: [String]
  },
  { timestamps: true, collection: 'sessions' }
)

module.exports = mongoose.model('Session', sessionSchema)
