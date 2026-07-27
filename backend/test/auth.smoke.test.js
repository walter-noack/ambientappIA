const test = require('node:test')
const assert = require('node:assert/strict')
const { MongoMemoryServer } = require('mongodb-memory-server')

process.env.JWT_SECRET = 'test_secret_shared_with_hub'
process.env.JWT_EXPIRES_IN = '7d'
process.env.MONGODB_DB_NAME = 'eria_test'
process.env.FREE_QUESTIONS_LIMIT = '5'
process.env.RATE_LIMIT_REQUESTS_PER_HOUR = '60'
process.env.CORS_ORIGINS = 'http://localhost:5173'
process.env.AWS_REGION = 'sa-east-1'

let mongod
let mongoose
let app
let Organization
let request
let jwt

test.before(async () => {
  mongod = await MongoMemoryServer.create()
  process.env.MONGODB_URI = mongod.getUri()

  mongoose = require('mongoose')
  await mongoose.connect(process.env.MONGODB_URI)

  app = require('../src/appFast')
  Organization = require('../src/models/Organization')
  request = require('supertest')
  jwt = require('jsonwebtoken')
})

test.after(async () => {
  await mongoose.disconnect()
  await mongod.stop()
})

function hubCookie({ email, apps }) {
  const token = jwt.sign({ userId: 'hub-user-id', email, role: 'user', apps }, process.env.JWT_SECRET, {
    expiresIn: '7d'
  })
  return `ambient_token=${token}`
}

test('sin cookie -> 401', async () => {
  const res = await request(app).get('/api/org')
  assert.equal(res.status, 401)
})

test('cookie válida pero sin acceso a eria -> 403', async () => {
  const cookie = hubCookie({ email: 'nadie@test.cl', apps: ['valorizapp'] })
  const res = await request(app).get('/api/org').set('Cookie', cookie)
  assert.equal(res.status, 403)
})

test('cookie válida + acceso, sin Organization local -> 404 onboarding_required', async () => {
  const cookie = hubCookie({ email: 'nuevo@test.cl', apps: ['eria'] })
  const res = await request(app).get('/api/org').set('Cookie', cookie)
  assert.equal(res.status, 404)
  assert.equal(res.body.error, 'onboarding_required')
})

test('onboarding crea Organization, y luego /api/org funciona', async () => {
  const cookie = hubCookie({ email: 'empresa@test.cl', apps: ['eria'] })

  const onboardingRes = await request(app)
    .post('/api/auth/onboarding')
    .set('Cookie', cookie)
    .send({ name: 'Empresa Test SpA', industry: 'Manufactura', region: 'Metropolitana' })

  assert.equal(onboardingRes.status, 201)
  assert.equal(onboardingRes.body.email, 'empresa@test.cl')
  assert.equal(onboardingRes.body.plan, 'free')

  const orgRes = await request(app).get('/api/org').set('Cookie', cookie)
  assert.equal(orgRes.status, 200)
  assert.equal(orgRes.body.email, 'empresa@test.cl')

  // Onboarding repetido para el mismo email debe rechazarse.
  const dupRes = await request(app)
    .post('/api/auth/onboarding')
    .set('Cookie', cookie)
    .send({ name: 'Otra' })
  assert.equal(dupRes.status, 409)
})

test('JWT inválido limpia la cookie y responde 401', async () => {
  const res = await request(app).get('/api/org').set('Cookie', 'ambient_token=no-es-un-jwt-valido')
  assert.equal(res.status, 401)
  assert.match(res.headers['set-cookie']?.[0] || '', /ambient_token=;/)
})

test('requireAdmin bloquea a organizaciones sin isAdmin', async () => {
  await Organization.create({ name: 'Org Normal', email: 'normal@test.cl', isAdmin: false })
  await Organization.create({ name: 'Org Admin', email: 'admin-org@test.cl', isAdmin: true })

  const normalCookie = hubCookie({ email: 'normal@test.cl', apps: ['eria'] })
  const adminCookie = hubCookie({ email: 'admin-org@test.cl', apps: ['eria'] })

  const asNormal = await request(app).get('/api/admin/organizations').set('Cookie', normalCookie)
  const asAdmin = await request(app).get('/api/admin/organizations').set('Cookie', adminCookie)

  assert.equal(asNormal.status, 403)
  assert.notEqual(asAdmin.status, 403)
})
