const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3')
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner')
const { GetObjectCommand } = require('@aws-sdk/client-s3')
const DocumentModel = require('../models/Document')
const { generateDocumentContent, renderPDF, renderWord } = require('./docgen')

const EXPIRATION_HOURS = 48

// Credenciales propias (no las reservadas AWS_*, que Lambda no permite declarar
// como variables de entorno propias) — necesarias para que las URLs firmadas
// duren las 48h completas. Con el rol de ejecución de Lambda la firma quedaría
// limitada a la duración de las credenciales temporales (unas pocas horas).
const s3 = new S3Client({
  region: process.env.S3_REGION,
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY_ID,
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY
  }
})

function summarizeSession(session) {
  if (!session || !session.messages.length) return ''
  return session.messages
    .slice(-10)
    .map((m) => `${m.role}: ${m.content}`)
    .join('\n')
}

function extractTitle(contentMarkdown, fallback) {
  const titleLines = contentMarkdown.split('\n').map((l) => l.trim())
  return (
    titleLines.find((l) => /^#+\s/.test(l) && !/aviso|borrador interno|no constituye asesor/i.test(l))
      ?.replace(/^#+\s*/, '')
    || titleLines.find((l) => l && !/^[-*=\s]+$/.test(l) && !/aviso|borrador interno|no constituye asesor/i.test(l))
    || fallback
  )
}

async function uploadAndSign(key, buffer, contentType) {
  await s3.send(new PutObjectCommand({
    Bucket: process.env.S3_BUCKET,
    Key: key,
    Body: buffer,
    ContentType: contentType
  }))

  return getSignedUrl(s3, new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key }), {
    expiresIn: EXPIRATION_HOURS * 60 * 60
  })
}

async function createDocument({ org, session, type }) {
  const sessionSummary = summarizeSession(session)
  const contentMarkdown = await generateDocumentContent({ type, org, sessionSummary })
  const title = extractTitle(contentMarkdown, type)

  const [pdfBuffer, wordBuffer] = await Promise.all([renderPDF(contentMarkdown), renderWord(contentMarkdown)])

  const expiresAt = new Date(Date.now() + EXPIRATION_HOURS * 60 * 60 * 1000)

  const doc = await DocumentModel.create({
    organizationId: org._id,
    sessionId: session?._id,
    type,
    title,
    contentMarkdown,
    expiresAt
  })

  const [pdfUrl, wordUrl] = await Promise.all([
    uploadAndSign(`${doc._id}.pdf`, pdfBuffer, 'application/pdf'),
    uploadAndSign(`${doc._id}.docx`, wordBuffer, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')
  ])

  doc.pdfUrl = pdfUrl
  doc.wordUrl = wordUrl
  await doc.save()

  return doc
}

module.exports = { createDocument }
