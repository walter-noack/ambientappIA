const serverless = require('serverless-http')
const mongoose = require('mongoose')
const app = require('./src/appFast')
const { connectDB } = require('./src/config/db')

// Reutiliza la conexión entre invocaciones calientes (warm starts)
let isConnected = false

async function ensureDB() {
  if (isConnected && mongoose.connection.readyState === 1) return
  await connectDB()
  isConnected = true
}

const serverlessApp = serverless(app)

exports.handler = async (event, context) => {
  context.callbackWaitsForEmptyEventLoop = false
  await ensureDB()
  return serverlessApp(event, context)
}
