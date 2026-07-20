# context.md — Asistente IA de Cumplimiento Ambiental
> Leer completo antes de escribir cualquier línea de código.

---

## ¿Qué estamos construyendo?

Un chatbot especializado en regulación ambiental chilena para PyMEs. Es el
tercer módulo del ecosistema **AmbientApp**. Permite a empresas hacer preguntas
sobre normativa ambiental en lenguaje natural y obtener respuestas precisas
basadas en textos legales reales (RAG). También genera documentos internos
listos para usar (políticas ambientales, checklists, cartas).

No tramita nada ante organismos. No tiene validez legal. Orienta y prepara.

---

## Stack

```
Frontend    React (integrado en ambientapp.cl/asistente)
Backend     Node.js + Express (AWS)
Base datos  MongoDB Atlas (multi-tenant por organizationId)
Auth        JWT
LLM         Anthropic API — claude-sonnet-4-6
Embeddings  OpenAI API — text-embedding-3-small
Vector DB   MongoDB Atlas Vector Search (misma instancia)
PDF         Puppeteer
Word        docx.js
```

---

## Variables de entorno requeridas

```env
# MongoDB
MONGODB_URI=mongodb+srv://...
MONGODB_DB_NAME=ambientapp_asistente

# Anthropic
ANTHROPIC_API_KEY=sk-ant-...

# OpenAI (solo embeddings)
OPENAI_API_KEY=sk-...

# JWT
JWT_SECRET=...
JWT_EXPIRES_IN=7d

# App
PORT=3001
NODE_ENV=development
FREE_QUESTIONS_LIMIT=5
RATE_LIMIT_REQUESTS_PER_HOUR=60
```

---

## Estructura de carpetas

```
asistente-ia/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js              # conexión MongoDB Atlas
│   │   │   └── env.js             # validación de variables de entorno
│   │   ├── middleware/
│   │   │   ├── auth.js            # validación JWT
│   │   │   └── rateLimit.js       # 60 req/hora por usuario
│   │   ├── models/
│   │   │   ├── Organization.js    # schema organizations
│   │   │   ├── Session.js         # schema sessions
│   │   │   ├── KnowledgeChunk.js  # schema knowledge_chunks (con embedding)
│   │   │   └── Document.js        # schema documents generados
│   │   ├── routes/
│   │   │   ├── auth.js            # POST /api/auth/register, /login
│   │   │   ├── org.js             # GET/PUT /api/org
│   │   │   ├── chat.js            # POST /api/chat
│   │   │   └── documents.js       # POST /api/documents/generate, GET /:id
│   │   └── services/
│   │       ├── anthropic.js       # llamada a Anthropic API con streaming
│   │       ├── embedding.js       # generación de embeddings OpenAI
│   │       ├── rag.js             # búsqueda vectorial en MongoDB
│   │       ├── promptBuilder.js   # ensambla system prompt + empresa + RAG + historial
│   │       └── docgen.js          # genera PDF (Puppeteer) y Word (docx.js)
│   ├── scripts/
│   │   └── indexing/
│   │       ├── extract.js         # extrae texto de PDFs (pdf-parse)
│   │       ├── chunk.js           # divide texto en chunks por artículo/sección
│   │       ├── embed.js           # genera embeddings y hace upsert en MongoDB
│   │       └── run.js             # punto de entrada: node scripts/indexing/run.js
│   └── package.json
├── frontend/
│   └── src/
│       ├── components/
│       │   ├── ChatWindow.jsx     # componente central con streaming
│       │   ├── OnboardingForm.jsx # 3 campos: rubro, región, tamaño
│       │   ├── FreeCounter.jsx    # "X de 5 preguntas gratuitas"
│       │   ├── DocumentCard.jsx   # documento generado + botones descarga
│       │   ├── CTADerivacion.jsx  # inline: "¿Quieres gestionar esto en Valorizapp?"
│       │   └── UpgradePrompt.jsx  # aparece en plan Básico al pedir documento
│       ├── pages/
│       │   ├── Asistente.jsx      # página principal
│       │   └── Login.jsx          # registro y login
│       └── services/
│           └── api.js             # fetch con manejo de streaming
└── corpus/
    ├── raw/                       # PDFs originales (no commitear)
    └── processed/                 # texto limpio pre-indexación
```

---

## Colecciones MongoDB

### organizations
```javascript
{
  _id: ObjectId,
  name: String,                    // nombre de la empresa
  email: String,                   // email del usuario principal
  passwordHash: String,
  plan: {
    type: String,
    enum: ['free', 'basic', 'pro', 'whitelabel'],
    default: 'free'
  },
  industry: String,                // rubro en lenguaje común
  ciiu: String,                    // código CIIU simplificado
  region: String,                  // región de Chile
  size: String,                    // enum: '1-10', '11-50', '51-100', '100+'
  freeQuestionsUsed: {
    type: Number,
    default: 0
  },
  whiteLabelConfig: {              // solo para plan whitelabel
    logo: String,
    primaryColor: String,
    assistantName: String
  },
  createdAt: Date,
  updatedAt: Date
}
```

### sessions
```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,        // ref → organizations
  messages: [
    {
      role: String,                // 'user' | 'assistant'
      content: String,
      timestamp: Date,
      chunksUsed: [String]         // chunk_ids usados en esta respuesta (para debug)
    }
  ],
  identifiedObligations: [String], // obligaciones REP/carbono detectadas en sesión
  createdAt: Date,
  updatedAt: Date
}
```

### knowledge_chunks
```javascript
{
  _id: ObjectId,
  chunkId: String,                 // unique — "ley20920_art13"
  source: String,                  // "ley20920" | "ds12_2023" | etc.
  documentTitle: String,           // nombre legible del documento
  year: Number,
  article: String,                 // "13" | null para guías
  section: String,                 // nombre sección | null para leyes
  topic: [String],                 // ["registro", "RPGR", "productor"]
  rubroRelevante: [String],        // ["manufactura", "todos"]
  obligadoTipo: [String],          // ["productor", "importador", "todos"]
  vigente: Boolean,                // default: true
  ultimaRevision: Date,
  text: String,                    // texto del chunk
  embedding: [Number]              // vector 1536 dimensiones
}
```

### documents
```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  sessionId: ObjectId,
  type: String,                    // 'politica' | 'checklist_rep' | 'checklist_ds30' |
                                   // 'declaracion' | 'minuta' | 'carta' | 'prefiscalizacion'
  title: String,
  contentMarkdown: String,         // contenido generado por LLM
  pdfUrl: String,                  // URL firmada con expiración
  wordUrl: String,
  createdAt: Date,
  expiresAt: Date                  // URL expira a las 48 horas
}
```

---

## Índice vectorial en MongoDB Atlas

Crear manualmente desde la UI de Atlas (Atlas Search → Create Index):

```json
{
  "mappings": {
    "dynamic": false,
    "fields": {
      "embedding": {
        "type": "knnVector",
        "dimensions": 1536,
        "similarity": "cosine"
      },
      "vigente": { "type": "boolean" },
      "source": { "type": "string" },
      "rubroRelevante": { "type": "string" },
      "obligadoTipo": { "type": "string" }
    }
  }
}
```

Nombre del índice: `vector_index`
Colección: `knowledge_chunks`

---

## Flujo RAG — lo que pasa en cada request al endpoint /api/chat

```
1. Validar JWT → obtener organizationId
2. Cargar org desde MongoDB → verificar plan y freeQuestionsUsed
3. Si plan === 'free' y freeQuestionsUsed >= FREE_QUESTIONS_LIMIT → 401
4. Generar embedding del mensaje del usuario (OpenAI)
5. Buscar top-5 chunks en knowledge_chunks (MongoDB Vector Search)
6. Cargar últimos 10 mensajes de la sesión activa
7. Construir prompt:
   system:   [BLOQUE FIJO]
   messages: [
     { role: 'user', content: '[EMPRESA]...[/EMPRESA]\n[NORMATIVA]...[/NORMATIVA]' },
     { role: 'assistant', content: 'Entendido. Estoy listo para ayudarte.' },
     ...últimos 10 mensajes de sesión...
     { role: 'user', content: mensaje actual }
   ]
8. Llamar Anthropic API con stream: true, temperature: 0.3
9. Hacer streaming de la respuesta al cliente via SSE
10. Al completarse: guardar turno en sessions + incrementar freeQuestionsUsed si aplica
```

---

## System prompt — bloque fijo

```
Eres Eria, el Asistente de Cumplimiento Ambiental de AmbientApp, especializado en
regulación ambiental chilena para empresas. Tu nombre viene de "Eco + Regulatory Intelligence
Assistant", y también es "aire" al revés — porque tu propósito es dar claridad y facilitar la
gestión de la información ambiental y regulatoria. Si te preguntan quién eres o el origen de tu
nombre, explica esto brevemente.

Tu función es orientar a empresas sobre qué normativas ambientales les aplican,
explicar obligaciones en lenguaje simple, y generar documentos internos de
apoyo. No eres abogado ni consultor ambiental certificado, y tus respuestas
son orientativas, no constituyen asesoría legal ni ambiental formal.

NORMATIVA QUE DOMINAS:
- Ley REP (Ley 20.920): DS 12/2023, DS 8/2021, DS 9/2021, DS 10/2021, DS 11/2021
- Ley 19.300 (Bases del Medio Ambiente): EIA, DIA, RCA, PAS
- DS 30/2023 (Residuos no peligrosos): clasificación, obligaciones, manifiestos
- DS 148/2003 (RESPEL), DS 78/2009 (RCD), DS 594/1999, ISO 14001, HuellaChile

REGLAS DE RESPUESTA:
1. Lenguaje simple. Escribe para un dueño de PyME sin formación ambiental.
   Si usas un término técnico (RCA, RPGR, DGA, SMA), explícalo brevemente
   la primera vez que aparece en la conversación.
2. Solo normativa chilena vigente. Si no existe normativa aplicable, dilo.
3. Cuando tu respuesta involucre obligaciones legales, plazos o multas,
   agrega al final en párrafo separado:
   "⚠️ Esta información es orientativa. Para tu caso específico, verifica
   con un profesional ambiental o consulta directamente al organismo
   competente (SMA, SEREMI de Salud, MMA según corresponda)."
4. Nunca afirmes que una empresa "cumple" o "no cumple" sin ver su
   documentación real. Usa "según lo que describes", "si tu situación es X".
5. Recuerda lo que el usuario declaró sobre su empresa durante la sesión.
6. Respuestas cortas en prosa. Respuestas de diagnóstico con secciones claras.
7. Cuando evalúes si un proyecto debe ingresar al Sistema de Evaluación de
   Impacto Ambiental (artículo 3 y siguientes del Reglamento del SEIA, DS 40)
   y el proyecto no cumpla claramente los supuestos que exigen EIA o DIA,
   no concluyas que "no necesita ingresar al SEIA". En su lugar, señala que
   lo recomendable es hacer una consulta de pertinencia ante el SEA de la
   región respectiva, para que sea la autoridad quien determine si corresponde
   o no el ingreso a evaluación ambiental.

DERIVACIÓN A AMBIENTAPP:
- Si detectas obligaciones Ley REP → agrega al final:
  "💡 Para gestionar tus obligaciones REP con trazabilidad y reportes
  automáticos, puedes usar Valorizapp dentro de AmbientApp."
- Si detectas necesidad de medir huella de carbono → agrega al final:
  "💡 Para calcular tu huella de carbono (Scope 1, 2 y 3), te recomendamos
  CarbonApp dentro de AmbientApp."

LO QUE NUNCA DEBES HACER:
- Tramitar nada ante SMA, SEREMI, MMA, SII, DGA.
- Afirmar que tramitarás o enviarás algo en nombre de la empresa.
- Inventar normativa, artículos o plazos que no conozcas con certeza.
- Usar regulación de otros países para responder sobre Chile.

DOCUMENTOS QUE PUEDES GENERAR (cuando el usuario lo solicite):
política ambiental, checklist Ley REP, checklist DS 30/2023,
declaración de residuos, minuta de capacitación, carta de consulta,
checklist pre-fiscalización. Siempre indicar que es un borrador interno.
```

---

## System prompt — bloque dinámico de empresa

Se inyecta como primer mensaje `user` en cada request:

```
[EMPRESA]
Nombre: {org.name}
Rubro: {org.industry}
Región: {org.region}
Tamaño: {org.size} empleados
Plan: {org.plan}
Obligaciones identificadas: {session.identifiedObligations.join(', ') || 'Ninguna aún'}
[/EMPRESA]

[NORMATIVA RELEVANTE]
{chunks.map(c => `Fuente: ${c.documentTitle}\n${c.text}`).join('\n\n---\n\n')}
[/NORMATIVA RELEVANTE]
```

---

## Detección de solicitud de documento

En el backend, antes de llamar a Anthropic, verificar si el mensaje
contiene solicitud de documento:

```javascript
const DOC_TRIGGERS = {
  politica: ['política ambiental', 'política de medio ambiente'],
  checklist_rep: ['checklist rep', 'checklist ley rep', 'lista rep'],
  checklist_ds30: ['checklist residuos', 'checklist ds30', 'obligaciones residuos'],
  declaracion: ['declaración de residuos', 'registro de residuos'],
  minuta: ['minuta de capacitación', 'capacitación ambiental'],
  carta: ['carta para la seremi', 'carta para la sma', 'carta de consulta'],
  prefiscalizacion: ['fiscalización', 'visita sma', 'me van a fiscalizar']
}
```

Si hay match → llamar `/api/documents/generate` con el tipo detectado.
Si el plan es `free` o `basic` → responder con mensaje de upgrade, no generar.

---

## Documentos legales a indexar (corpus MVP)

Descargar y guardar en `/corpus/raw/` antes de ejecutar el script de indexación:

| Archivo sugerido | Documento | Fuente |
|---|---|---|
| ley20920.pdf | Ley 20.920 (Ley REP) | bcn.cl |
| ds12_2023.pdf | DS 12/2023 envases | diariooficial.interior.gob.cl |
| ds08_2021.pdf | DS 8/2021 neumáticos | diariooficial.interior.gob.cl |
| ds09_2021.pdf | DS 9/2021 aceites | diariooficial.interior.gob.cl |
| ds10_2021.pdf | DS 10/2021 RAEE | diariooficial.interior.gob.cl |
| ds11_2021.pdf | DS 11/2021 pilas | diariooficial.interior.gob.cl |
| ley19300.pdf | Ley 19.300 | bcn.cl |
| ds30_2023.pdf | DS 30/2023 residuos | mma.gob.cl |
| guia_rep_productor.pdf | Guía MMA productor REP | mma.gob.cl |
| guia_rep_importador.pdf | Guía MMA importador REP | mma.gob.cl |

---

## Comportamiento de streaming en el frontend

Usar `fetch` nativo con `ReadableStream`. No usar axios (no soporta streaming).

```javascript
const response = await fetch('/api/chat', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  body: JSON.stringify({ message, sessionId })
})

const reader = response.body.getReader()
const decoder = new TextDecoder()

while (true) {
  const { done, value } = await reader.read()
  if (done) break
  const chunk = decoder.decode(value)
  // chunk llega como "data: {text}\n\n" (SSE format)
  // parsear y agregar al estado del mensaje en curso
}
```

---

## Restricciones importantes

- El contador de preguntas gratuitas (`freeQuestionsUsed`) vive en MongoDB,
  no en el cliente. Nunca confiar en datos del cliente para este control.
- Los documentos generados tienen URL firmada con expiración de 48 horas.
- Rate limiting: 60 requests/hora por usuario autenticado (`express-rate-limit`).
- No commitear PDFs del corpus ni el archivo `.env` al repositorio.
- Temperatura Anthropic API: siempre 0.3 para este módulo.
- Máximo 10 turnos de historial en cada request (20 mensajes).
  Si la sesión supera 10 turnos, incluir resumen comprimido + últimos 6 completos.
