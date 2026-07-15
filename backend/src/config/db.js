const mongoose = require('mongoose')

async function connectDB() {
  await mongoose.connect(process.env.MONGODB_URI, {
    dbName: process.env.MONGODB_DB_NAME
  })
  console.log('OK — MongoDB conectado')
}

module.exports = { connectDB }
