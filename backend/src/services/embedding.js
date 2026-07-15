const OpenAI = require('openai')

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
const MAX_RETRIES = 3

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function generateEmbedding(text) {
  let lastError
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await openai.embeddings.create({
        model: 'text-embedding-3-small',
        input: text
      })
      return response.data[0].embedding
    } catch (err) {
      lastError = err
      if (attempt < MAX_RETRIES) await sleep(200 * attempt)
    }
  }
  throw lastError
}

module.exports = { generateEmbedding }
