const Anthropic = require('@anthropic-ai/sdk')

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

async function streamChat({ system, messages, onChunk, onComplete }) {
  const stream = anthropic.messages.stream({
    model: 'claude-sonnet-4-6',
    max_tokens: 2048,
    temperature: 0.3,
    system,
    messages
  })

  let fullText = ''

  stream.on('text', (text) => {
    fullText += text
    onChunk(text)
  })

  await stream.finalMessage()
  onComplete(fullText)

  return fullText
}

// Llamada síncrona, sin streaming — usada para generaciones puntuales cortas
// (ej. consejos proactivos) donde no hay un cliente esperando SSE.
async function generateInsight({ system, messages }) {
  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 300,
    temperature: 0.3,
    system,
    messages
  })

  return response.content
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('')
    .trim()
}

module.exports = { streamChat, generateInsight }
