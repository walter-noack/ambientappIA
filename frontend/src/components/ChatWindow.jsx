import { useEffect, useRef, useState } from 'react'
import { sendMessage, getSession } from '../services/api'
import { useAuth } from '../context/AuthContext'
import CTADerivacion from './CTADerivacion'
import UpgradePrompt from './UpgradePrompt'
import DocumentCard from './DocumentCard'
import { renderMarkdown } from '../utils/markdown'
import { TypewriterQueue } from '../utils/typewriter'

const SUGGESTIONS = [
  {
    icon: 'recycling',
    title: 'Ley REP',
    desc: '¿Qué obligaciones tengo bajo la Ley REP?',
    prompt: '¿Qué obligaciones tengo bajo la Ley REP según mi rubro?'
  },
  {
    icon: 'fact_check',
    title: 'Evaluación Ambiental',
    desc: '¿Necesito una RCA para mi proyecto?',
    prompt: '¿Necesito una RCA o entrar al SEIA para mi proyecto?'
  },
  {
    icon: 'delete',
    title: 'Gestión de Residuos',
    desc: 'Documentos que necesito para mis residuos',
    prompt: '¿Qué documentos necesito para gestionar mis residuos correctamente?'
  }
]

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

function ChatWindow({ initialSessionId = null, onSessionCreated }) {
  const { org, refreshOrg } = useAuth()
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [sessionId, setSessionId] = useState(initialSessionId)
  const [sending, setSending] = useState(false)
  const [limitReached, setLimitReached] = useState(false)
  const [showUpgrade, setShowUpgrade] = useState(false)
  const [loadingHistory, setLoadingHistory] = useState(Boolean(initialSessionId))
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'auto' })
  }, [messages])

  useEffect(() => {
    if (!initialSessionId) return
    getSession(initialSessionId)
      .then((session) => {
        setMessages(session.messages.map((m) => ({ role: m.role, content: m.content })))
      })
      .catch(() => {})
      .finally(() => setLoadingHistory(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const sendText = async (text) => {
    if (!text || sending) return
    const wasNewSession = !sessionId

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
          if (wasNewSession) onSessionCreated?.(payload.sessionId)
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

  const handleSubmit = (e) => {
    e.preventDefault()
    sendText(input.trim())
  }

  const isEmpty = messages.length === 0 && !loadingHistory

  return (
    <div className="chat-window">
      <div className="chat-scroll">
        <div className="chat-scroll-inner">
          {isEmpty && (
            <>
              <div className="chat-welcome">
                <div className="chat-welcome-icon">
                  <img src="/logo-eria-icon.png" alt="Eria" />
                </div>
                <h2>Hola, soy Eria.</h2>
                <p className="chat-welcome-subtitle">
                  Eco + Regulatory Intelligence Assistant. Mi nombre también es "aire" al revés,
                  porque busco dar claridad y facilitar la gestión de la información ambiental y regulatoria.
                </p>
              </div>
              <div className="suggestion-grid">
                {SUGGESTIONS.map((s) => (
                  <button key={s.title} className="glass-panel suggestion-card" onClick={() => sendText(s.prompt)} type="button">
                    <div className="suggestion-card-icon">
                      <span className="material-symbols-outlined" style={{ fontSize: 20 }}>{s.icon}</span>
                    </div>
                    <p className="suggestion-card-title">{s.title}</p>
                    <p className="suggestion-card-desc">{s.desc}</p>
                  </button>
                ))}
              </div>
            </>
          )}

          {messages.map((m, i) => (
            <div key={i} className={`chat-message-row role-${m.role}`}>
              {m.role === 'assistant' && (
                <div className="chat-avatar">
                  <img src="/logo-eria-icon.png" alt="Eria" />
                </div>
              )}
              <div className={m.role === 'user' ? 'chat-message-user' : 'chat-message-assistant glass-panel'}>
                {m.document ? <DocumentCard {...m.document} /> : renderMessageContent(m.content)}
              </div>
            </div>
          ))}
          {showUpgrade && <UpgradePrompt />}
          <div ref={bottomRef} />
        </div>
      </div>

      <div className="chat-input-dock">
        <div className="chat-input-dock-inner">
          {limitReached ? (
            <div className="chat-limit-modal glass-panel">
              <p>Alcanzaste el límite de preguntas gratuitas de tu plan.</p>
              <a href="https://ambientapp.cl/precios" target="_blank" rel="noreferrer">Ver planes</a>
            </div>
          ) : (
            <>
              <form className="chat-input-form glass-panel" onSubmit={handleSubmit}>
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Pregúntale a Eria sobre normativa ambiental..."
                  disabled={sending}
                />
                <button type="submit" disabled={sending || !input.trim()}>
                  <span className="material-symbols-outlined" style={{ fontSize: 20 }}>
                    {sending ? 'hourglass_empty' : 'send'}
                  </span>
                </button>
              </form>
              <p className="chat-input-disclaimer">Eria puede cometer errores. Verifica la información importante.</p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default ChatWindow
