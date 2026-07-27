const mongoose = require('mongoose')

const whiteLabelConfigSchema = new mongoose.Schema(
  {
    logo: String,
    primaryColor: String,
    assistantName: String
  },
  { _id: false }
)

const organizationSchema = new mongoose.Schema(
  {
    name: String,
    email: String,
    passwordHash: String,
    plan: {
      type: String,
      enum: ['free', 'basic', 'pro', 'whitelabel'],
      default: 'free'
    },
    industry: String,
    ciiu: String,
    region: String,
    size: String,
    freeQuestionsUsed: {
      type: Number,
      default: 0
    },
    isAdmin: {
      type: Boolean,
      default: false
    },
    whiteLabelConfig: whiteLabelConfigSchema
  },
  { timestamps: true, collection: 'organizations' }
)

module.exports = mongoose.model('Organization', organizationSchema)
