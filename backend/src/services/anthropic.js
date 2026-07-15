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

module.exports = { streamChat }
