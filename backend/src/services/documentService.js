const fs = require('fs')
const path = require('path')
const jwt = require('jsonwebtoken')
const DocumentModel = require('../models/Document')
const { generateDocumentContent, renderPDF, renderWord } = require('./docgen')

const GENERATED_DIR = path.join(__dirname, '..', '..', 'generated')
const EXPIRATION_HOURS = 48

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

function signFileToken(documentId, fileType) {
  return jwt.sign({ documentId, fileType }, process.env.JWT_SECRET, {
    expiresIn: `${EXPIRATION_HOURS}h`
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

  fs.mkdirSync(GENERATED_DIR, { recursive: true })
  fs.writeFileSync(path.join(GENERATED_DIR, `${doc._id}.pdf`), pdfBuffer)
  fs.writeFileSync(path.join(GENERATED_DIR, `${doc._id}.docx`), wordBuffer)

  const pdfToken = signFileToken(doc._id.toString(), 'pdf')
  const wordToken = signFileToken(doc._id.toString(), 'docx')

  doc.pdfUrl = `/api/documents/${doc._id}/file?type=pdf&token=${pdfToken}`
  doc.wordUrl = `/api/documents/${doc._id}/file?type=docx&token=${wordToken}`
  await doc.save()

  return doc
}

module.exports = { createDocument, GENERATED_DIR }
