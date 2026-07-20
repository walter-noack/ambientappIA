let token = null

function setToken(newToken) {
  token = newToken
}

function getToken() {
  return token
}

function authHeaders() {
  return token ? { Authorization: `Bearer ${token}` } : {}
}

async function parseJsonOrThrow(response) {
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new Error(data.error || 'Error de red')
    error.status = response.status
    error.payload = data
    throw error
  }
  return data
}

async function register(email, password) {
  const response = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  })
  const data = await parseJsonOrThrow(response)
  setToken(data.token)
  return data
}

async function login(email, password) {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  })
  const data = await parseJsonOrThrow(response)
  setToken(data.token)
  return data
}

async function getOrg() {
  const response = await fetch('/api/org', { headers: authHeaders() })
  return parseJsonOrThrow(response)
}

async function updateOrg(data) {
  const response = await fetch('/api/org', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(data)
  })
  return parseJsonOrThrow(response)
}

async function sendMessage(message, sessionId) {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ message, sessionId })
  })

  if (!response.ok) {
    const data = await response.json().catch(() => ({}))
    const error = new Error(data.error || 'Error de red')
    error.status = response.status
    error.payload = data
    throw error
  }

  return response.body
}

async function generateDocument(type, sessionId) {
  const response = await fetch('/api/documents/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ type, sessionId })
  })
  return parseJsonOrThrow(response)
}

async function listSessions() {
  const response = await fetch('/api/chat/sessions', { headers: authHeaders() })
  return parseJsonOrThrow(response)
}

async function getSession(sessionId) {
  const response = await fetch(`/api/chat/sessions/${sessionId}`, { headers: authHeaders() })
  return parseJsonOrThrow(response)
}

async function deleteSession(sessionId) {
  const response = await fetch(`/api/chat/sessions/${sessionId}`, {
    method: 'DELETE',
    headers: authHeaders()
  })
  if (!response.ok) {
    const data = await response.json().catch(() => ({}))
    const error = new Error(data.error || 'Error de red')
    error.status = response.status
    throw error
  }
}

export {
  register,
  login,
  getOrg,
  updateOrg,
  sendMessage,
  generateDocument,
  listSessions,
  getSession,
  deleteSession,
  getToken,
  setToken
}
