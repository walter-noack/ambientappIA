require('dotenv').config()

const express = require('express')
const cors = require('cors')
const cookieParser = require('cookie-parser')
const helmet = require('helmet')
const morgan = require('morgan')

const { validateEnv } = require('./config/env')
const { connectDB } = require('./config/db')
const { allowedOrigins } = require('./config/cors')
const { publicLimiter } = require('./middleware/rateLimit')

const authRoutes = require('./routes/auth')
const orgRoutes = require('./routes/org')
const chatRoutes = require('./routes/chat')
const documentsRoutes = require('./routes/documents')
const adminRoutes = require('./routes/admin')
const internalRoutes = require('./routes/internal')

validateEnv()

const app = express()

// Detrás de API Gateway/Lambda siempre hay un proxy delante — sin esto,
// express-rate-limit no puede confiar en X-Forwarded-For y lanza error.
app.set('trust proxy', 1)

app.use(helmet())
// credentials:true es obligatorio para que el navegador adjunte la cookie
// ambient_token compartida con AmbientApp (origin no puede ser '*').
app.use(cors({ origin: allowedOrigins, credentials: true }))
app.use(cookieParser())
app.use(morgan('dev'))
app.use(express.json())

app.get('/health', (req, res) => res.json({ status: 'ok' }))

app.use('/api/auth', publicLimiter, authRoutes)
app.use('/api/org', orgRoutes)
app.use('/api/chat', chatRoutes)
app.use('/api/documents', documentsRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/internal', internalRoutes)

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
