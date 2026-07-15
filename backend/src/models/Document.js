const mongoose = require('mongoose')

const documentSchema = new mongoose.Schema(
  {
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization' },
    sessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Session' },
    type: {
      type: String,
      enum: [
        'politica',
        'checklist_rep',
        'checklist_ds30',
        'declaracion',
        'minuta',
        'carta',
        'prefiscalizacion'
      ]
    },
    title: String,
    contentMarkdown: String,
    pdfUrl: String,
    wordUrl: String,
    expiresAt: Date
  },
  { timestamps: true, collection: 'documents' }
)

module.exports = mongoose.model('Document', documentSchema)
