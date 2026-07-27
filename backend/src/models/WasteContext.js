const mongoose = require('mongoose')

// Snapshot del estado de cumplimiento REP de una organización, empujado por
// Valorizapp cuando cierra un mes o detecta un evento relevante. Se cruza
// con Organization por email (mismo usuario del hub AmbientApp en ambos
// productos) ya que las dos apps tienen bases de datos separadas.
const wasteContextSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    year: { type: Number, required: true },
    orgName: String,
    corrientesActivas: [String],
    cierres: [
      {
        corriente: String,
        tasaValorizacion: Number,
        metaAcumulada: Number,
        brecha: Number,
        estado: { type: String, enum: ['en_riesgo', 'en_curso', 'cumplido'] }
      }
    ],
    gestoresProximosVencer: [
      {
        razonSocial: String,
        diasRestantes: Number
      }
    ],
    source: { type: String, default: 'valorizapp' }
  },
  { timestamps: true, collection: 'waste_contexts' }
)

// Un solo contexto vigente por organización y año — cada nuevo POST lo reemplaza.
wasteContextSchema.index({ email: 1, year: 1 }, { unique: true })

module.exports = mongoose.model('WasteContext', wasteContextSchema)
