import { useEffect, useRef, useState } from 'react'
import { sendMessage } from '../services/api'
import { useAuth } from '../context/AuthContext'
import CTADerivacion from './CTADerivacion'
import UpgradePrompt from './UpgradePrompt'
import DocumentCard from './DocumentCard'
import { renderMarkdown } from '../utils/markdown'
import { TypewriterQueue } from '../utils/typewriter'

async function consumeStream(stream, { onChunk, onDone, onError, onDocument }) {
  const reader = stream.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })

    const events = buffer.split('\n\n')
    buffer = events.pop()

    for (const event of events) {
      const line = event.split('\n').find((l) => l.startsWith('data: '))
      if (!line) continue
      const payload = JSON.parse(line.slice(6))
      if (payload.type === 'chunk') onChunk(payload.text)
      else if (payload.type === 'document') onDocument(payload)
      else if (payload.type === 'done') onDone(payload)
      else if (payload.type === 'upgrade_required') onError({ upgradeRequired: true, documentType: payload.documentType })
      else if (payload.type === 'error') onError({ message: payload.message })
    }
  }
}

function renderMessageContent(content) {
  if (content.includes('💡 Para gestionar tus obligaciones REP')) {
    const [before] = content.split('💡')
    return (
      <>
        {renderMarkdown(before.trim())}
        <CTADerivacion variant="valorizapp" />
      </>
    )
  }
  if (content.includes('💡 Para calcular tu huella de carbono')) {
    const [before] = content.split('💡')
    return (
      <>
        {renderMarkdown(before.trim())}
        <CTADerivacion variant="carbonapp" />
      </>
    )
  }
  return renderMarkdown(content)
}

function ChatWindow() {
  const { org, refreshOrg } = useAuth()
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [sessionId, setSessionId] = useState(null)
  const [sending, setSending] = useState(false)
  const [limitReached, setLimitReached] = useState(false)
  const [showUpgrade, setShowUpgrade] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'auto' })
  }, [messages])

  const handleSend = async (e) => {
    e.preventDefault()
    const text = input.trim()
    if (!text || sending) return

    setMessages((prev) => [...prev, { role: 'user', content: text }])
    setInput('')
    setSending(true)
    setShowUpgrade(false)

    let assistantIndex
    setMessages((prev) => {
      assistantIndex = prev.length
      return [...prev, { role: 'assistant', content: '' }]
    })

    const typewriter = new TypewriterQueue((piece) => {
      setMessages((prev) => {
        const next = [...prev]
        next[assistantIndex] = { ...next[assistantIndex], content: next[assistantIndex].content + piece }
        return next
      })
    })

    try {
      const stream = await sendMessage(text, sessionId)
      await consumeStream(stream, {
        onChunk: (chunk) => {
          typewriter.push(chunk)
        },
        onDocument: (payload) => {
          setMessages((prev) => {
            const next = [...prev]
            next[assistantIndex] = {
              ...next[assistantIndex],
              document: { title: payload.title, pdfUrl: payload.pdfUrl, wordUrl: payload.wordUrl }
            }
            return next
          })
        },
        onDone: (payload) => {
          setSessionId(payload.sessionId)
          refreshOrg()
        },
        onError: (err) => {
          if (err.upgradeRequired) setShowUpgrade(true)
          setMessages((prev) => {
            const next = [...prev]
            next[assistantIndex] = { ...next[assistantIndex], content: err.message || 'Necesitas un plan superior para generar este documento.' }
            return next
          })
        }
      })
    } catch (err) {
      if (err.status === 402 && err.payload?.error === 'free_limit_reached') {
        setLimitReached(true)
        setMessages((prev) => prev.slice(0, -1))
        refreshOrg()
      } else {
        setMessages((prev) => {
          const next = [...prev]
          next[assistantIndex] = { ...next[assistantIndex], content: 'Ocurrió un error, intenta de nuevo.' }
          return next
        })
      }
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="chat-window">
      <div className="chat-messages">
        {messages.map((m, i) => (
          <div key={i} className={`chat-message chat-message-${m.role}`}>
            {m.document ? <DocumentCard {...m.document} /> : renderMessageContent(m.content)}
          </div>
        ))}
        {showUpgrade && <UpgradePrompt />}
        <div ref={bottomRef} />
      </div>

      {limitReached ? (
        <div className="chat-limit-modal">
          <p>Alcanzaste el límite de preguntas gratuitas de tu plan.</p>
          <a href="https://ambientapp.cl/precios" target="_blank" rel="noreferrer">Ver planes</a>
        </div>
      ) : (
        <form className="chat-input-form" onSubmit={handleSend}>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Escribe tu pregunta sobre normativa ambiental..."
            disabled={sending}
          />
          <button type="submit" disabled={sending || !input.trim()}>
            {sending ? 'Enviando...' : 'Enviar'}
          </button>
        </form>
      )}
    </div>
  )
}

export default ChatWindow
