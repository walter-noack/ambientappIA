const mongoose = require('mongoose')

// Snapshot del inventario de huella de carbono de una organización, empujado
// por CarbonApp cuando completa un período de reporte. Se cruza con
// Organization por email (mismo usuario del hub AmbientApp en ambos
// productos) ya que las dos apps tienen bases de datos separadas.
const carbonContextSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    year: { type: Number, required: true },
    orgName: String,
    totals: {
      scope1: Number,
      scope2: Number,
      scope3: Number,
      total: Number
    },
    topSources: [
      {
        label: String,
        category: String,
        co2e: Number
      }
    ],
    nonEvaluatedCategories: [
      {
        category: String,
        justification: String
      }
    ],
    intensities: {
      perEmployee: Number,
      perMillionClpRevenue: Number
    },
    previousPeriodComparison: {
      previousYear: Number,
      previousTotal: Number,
      changePct: Number
    },
    source: { type: String, default: 'carbonapp' }
  },
  { timestamps: true, collection: 'carbon_contexts' }
)

// Un solo contexto vigente por organización y año — cada nuevo POST lo reemplaza.
carbonContextSchema.index({ email: 1, year: 1 }, { unique: true })

module.exports = mongoose.model('CarbonContext', carbonContextSchema)
