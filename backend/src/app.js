require('dotenv').config()

const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const morgan = require('morgan')

const { validateEnv } = require('./config/env')
const { connectDB } = require('./config/db')
const { authenticatedLimiter, publicLimiter } = require('./middleware/rateLimit')

const authRoutes = require('./routes/auth')
const orgRoutes = require('./routes/org')
const chatRoutes = require('./routes/chat')
const documentsRoutes = require('./routes/documents')

validateEnv()

const app = express()

const allowedOrigins = process.env.NODE_ENV === 'production'
  ? ['https://ambientapp.cl']
  : ['https://ambientapp.cl', 'http://localhost:3000', 'http://localhost:5173']

app.use(helmet())
app.use(cors({ origin: allowedOrigins }))
app.use(morgan('dev'))
app.use(express.json())

app.get('/health', (req, res) => res.json({ status: 'ok' }))

app.use('/api/auth', publicLimiter, authRoutes)
app.use('/api/org', authenticatedLimiter, orgRoutes)
app.use('/api/chat', authenticatedLimiter, chatRoutes)
app.use('/api/documents', authenticatedLimiter, documentsRoutes)

app.use((err, req, res, next) => {
  console.error(err)
  res.status(500).json({ error: 'Error interno del servidor' })
})

const PORT = process.env.PORT

connectDB()
  .then(() => {
    app.listen(PORT, () => console.log(`Servidor escuchando en puerto ${PORT}`))
  })
  .catch((err) => {
    console.error('No se pudo conectar a MongoDB:', err.message)
    process.exit(1)
  })

module.exports = app
