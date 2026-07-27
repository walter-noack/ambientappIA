// En desarrollo local quedan vacías (rutas relativas vía el proxy de Vite).
// En producción, frontend (cPanel) y backend (AWS Lambda) viven en dominios
// distintos, así que hace falta apuntar a la URL absoluta de cada uno.
const API_URL = import.meta.env.VITE_API_URL || ''
const STREAM_URL = import.meta.env.VITE_STREAM_URL || ''

export const AMBIENTAPP_LOGIN_URL = 'https://ambientapp.cl/login'
export const AMBIENTAPP_REGISTER_URL = 'https://ambientapp.cl/register'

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

// La sesión viaja en la cookie ambient_token compartida con AmbientApp
// (credentials:'include' la adjunta en cada request cross-origin).
async function onboarding(payload) {
  const response = await fetch(`${API_URL}/api/auth/onboarding`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  })
  return parseJsonOrThrow(response)
}

async function getOrg() {
  const response = await fetch(`${API_URL}/api/org`, { credentials: 'include' })
  return parseJsonOrThrow(response)
}

async function updateOrg(data) {
  const response = await fetch(`${API_URL}/api/org`, {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
  return parseJsonOrThrow(response)
}

async function sendMessage(message, sessionId) {
  const response = await fetch(`${STREAM_URL}/api/chat`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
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
  const response = await fetch(`${STREAM_URL}/api/documents/generate`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, sessionId })
  })
  return parseJsonOrThrow(response)
}

async function listSessions() {
  const response = await fetch(`${API_URL}/api/chat/sessions`, { credentials: 'include' })
  return parseJsonOrThrow(response)
}

async function getSession(sessionId) {
  const response = await fetch(`${API_URL}/api/chat/sessions/${sessionId}`, { credentials: 'include' })
  return parseJsonOrThrow(response)
}

async function deleteSession(sessionId) {
  const response = await fetch(`${API_URL}/api/chat/sessions/${sessionId}`, {
    method: 'DELETE',
    credentials: 'include'
  })
  if (!response.ok) {
    const data = await response.json().catch(() => ({}))
    const error = new Error(data.error || 'Error de red')
    error.status = response.status
    throw error
  }
}

async function listOrganizations(page = 1) {
  const response = await fetch(`${API_URL}/api/admin/organizations?page=${page}`, { credentials: 'include' })
  return parseJsonOrThrow(response)
}

async function updateOrganizationPlan(id, plan) {
  const response = await fetch(`${API_URL}/api/admin/organizations/${id}`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ plan })
  })
  return parseJsonOrThrow(response)
}

async function deleteOrganization(id) {
  const response = await fetch(`${API_URL}/api/admin/organizations/${id}`, {
    method: 'DELETE',
    credentials: 'include'
  })
  if (!response.ok) {
    const data = await response.json().catch(() => ({}))
    const error = new Error(data.error || 'Error de red')
    error.status = response.status
    throw error
  }
}

export {
  onboarding,
  getOrg,
  updateOrg,
  sendMessage,
  generateDocument,
  listSessions,
  getSession,
  deleteSession,
  listOrganizations,
  updateOrganizationPlan,
  deleteOrganization
}
