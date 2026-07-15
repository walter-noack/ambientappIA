# tasks.md — Asistente IA de Cumplimiento Ambiental
> Ejecutar en orden. Leer context.md antes de comenzar cualquier tarea.
> Marcar cada tarea como completada antes de pasar a la siguiente.

---

## FASE 0 — Preparación del entorno
*Prerequisitos: completar antes de escribir código*

- [ ] **0.1** Crear carpeta del proyecto con la estructura definida en context.md
- [ ] **0.2** Inicializar `package.json` en `/backend` con los siguientes paquetes:
  ```
  express mongoose dotenv jsonwebtoken bcryptjs
  @anthropic-ai/sdk openai pdf-parse puppeteer docx
  express-rate-limit cors helmet morgan
  ```
- [ ] **0.3** Crear archivo `.env` en `/backend` con todas las variables de context.md
- [ ] **0.4** Crear `.gitignore` que excluya: `.env`, `corpus/`, `node_modules/`, archivos PDF generados
- [ ] **0.5** Verificar conexión a MongoDB Atlas: script simple que conecte y loguee "OK"
- [ ] **0.6** Descargar los 10 documentos PDF listados en context.md y guardarlos en `/corpus/raw/`

---

## FASE 1 — Base de datos e indexación

### 1A — Schemas Mongoose

- [ ] **1.1** Crear `src/models/Organization.js` con el schema completo de context.md
- [ ] **1.2** Crear `src/models/Session.js` con el schema completo de context.md
- [ ] **1.3** Crear `src/models/KnowledgeChunk.js` con el schema completo de context.md.
  El campo `embedding` debe ser `[Number]` sin índice en Mongoose
  (el índice vectorial se crea en Atlas, no en el schema).
- [ ] **1.4** Crear `src/models/Document.js` con el schema completo de context.md
- [ ] **1.5** Crear `src/config/db.js` que conecte a MongoDB Atlas usando `MONGODB_URI`
  y exporte la función `connectDB()`

### 1B — Índice vectorial en MongoDB Atlas

- [ ] **1.6** Desde la UI de Atlas: ir a la colección `knowledge_chunks` →
  Atlas Search → Create Index → usar la definición JSON de context.md.
  Nombre del índice: `vector_index`. Esperar a que el estado sea "Active".

### 1C — Pipeline de indexación

- [ ] **1.7** Crear `scripts/indexing/extract.js`:
  - Recibe ruta de un PDF
  - Usa `pdf-parse` para extraer texto plano
  - Limpia: elimina encabezados repetidos por página, numeración automática,
    líneas vacías múltiples
  - Retorna el texto limpio como string

- [ ] **1.8** Crear `scripts/indexing/chunk.js`:
  - Recibe texto limpio + tipo de documento (`'ley'` | `'decreto'` | `'guia'`)
  - Para leyes y decretos: divide por artículo (detectar "Artículo N°" o "Art. N°")
  - Para guías: divide por sección (detectar encabezados)
  - Target: 800–1.200 tokens por chunk, overlap de 150 tokens
  - Retorna array de objetos `{ chunkId, text, article, section }`

- [ ] **1.9** Crear `scripts/indexing/embed.js`:
  - Recibe array de chunks
  - Para cada chunk: llama a OpenAI `text-embedding-3-small`
  - Hace upsert en MongoDB `knowledge_chunks` usando `chunkId` como clave
  - Loguea progreso: "Chunk 1/80 — ley20920_art01 ✓"
  - Incluye delay de 100ms entre llamadas para respetar rate limit de OpenAI

- [ ] **1.10** Crear `scripts/indexing/run.js`:
  - Punto de entrada: `node scripts/indexing/run.js --file corpus/raw/ley20920.pdf --source ley20920 --type ley`
  - Orquesta extract → chunk → embed
  - Al finalizar: loguea N° de chunks insertados y tiempo total

- [ ] **1.11** Ejecutar el script para cada uno de los 10 documentos de prioridad Alta.
  Verificar en Atlas que `knowledge_chunks` tiene ~570 documentos con el campo
  `embedding` como array de 1536 números.

---

## FASE 2 — Backend core

### 2A — Infraestructura base

- [ ] **2.1** Crear `src/config/env.js`: valida que todas las variables de entorno
  requeridas existen al iniciar. Si falta alguna, lanza error con el nombre de
  la variable faltante.

- [ ] **2.2** Crear `src/middleware/auth.js`:
  - Verifica JWT del header `Authorization: Bearer {token}`
  - Agrega `req.organizationId` al request
  - Si el token es inválido: 401 con mensaje claro

- [ ] **2.3** Crear `src/middleware/rateLimit.js`:
  - Usar `express-rate-limit`
  - 60 requests por hora por IP para usuarios autenticados
  - 10 requests por hora por IP para usuarios no autenticados

- [ ] **2.4** Crear `app.js` con express, cors, helmet, morgan y las rutas base.
  Iniciar servidor en el puerto de `.env`. Verificar que responde en `/health`.

### 2B — Autenticación

- [ ] **2.5** Crear `src/routes/auth.js`:

  `POST /api/auth/register`
  - Recibe: `{ email, password }`
  - Hashea password con bcryptjs (salt 12)
  - Crea documento en `organizations` con plan `'free'` y `freeQuestionsUsed: 0`
  - Retorna JWT firmado con `organizationId`

  `POST /api/auth/login`
  - Recibe: `{ email, password }`
  - Verifica password, retorna JWT

- [ ] **2.6** Probar ambos endpoints en Postman o Thunder Client.
  Guardar el JWT para usarlo en los siguientes endpoints.

### 2C — Organización (onboarding)

- [ ] **2.7** Crear `src/routes/org.js`:

  `GET /api/org` (requiere auth)
  - Retorna el perfil completo de la organización

  `PUT /api/org` (requiere auth)
  - Recibe: `{ name, industry, ciiu, region, size }`
  - Actualiza el documento en `organizations`
  - Retorna el perfil actualizado

- [ ] **2.8** Probar GET y PUT con el JWT obtenido en 2.6.

### 2D — Servicios core

- [ ] **2.9** Crear `src/services/embedding.js`:
  - Función `generateEmbedding(text)` → llama OpenAI, retorna vector [Number]
  - Manejar errores de la API con retry (máximo 3 intentos)

- [ ] **2.10** Crear `src/services/rag.js`:
  - Función `retrieveChunks(queryEmbedding, limit = 5)` → ejecuta la
    aggregate de MongoDB Vector Search definida en context.md
  - Retorna array de chunks con `{ text, documentTitle, article, section, score }`
  - Aplicar re-ranking: si dos chunks del mismo artículo aparecen, mantener
    solo el de mayor score

- [ ] **2.11** Crear `src/services/promptBuilder.js`:
  - Función `buildPrompt({ org, session, chunks, userMessage })`
  - Retorna objeto `{ system, messages }` listo para enviar a Anthropic
  - El historial se trunca a los últimos 10 turnos (20 mensajes)
  - Inyectar bloque [EMPRESA] y [NORMATIVA RELEVANTE] según context.md

- [ ] **2.12** Crear `src/services/anthropic.js`:
  - Función `streamChat({ system, messages, onChunk, onComplete })`
  - Usa `@anthropic-ai/sdk` con `stream: true`, `temperature: 0.3`,
    `model: 'claude-sonnet-4-6'`, `max_tokens: 2048`
  - `onChunk(text)`: callback que se llama por cada token recibido
  - `onComplete(fullText)`: callback al finalizar

### 2E — Endpoint principal de chat

- [ ] **2.13** Crear `src/routes/chat.js`:

  `POST /api/chat` (requiere auth)
  - Recibe: `{ message, sessionId? }`
  - Ejecutar flujo RAG completo según context.md (pasos 1–10)
  - Responder con SSE (Server-Sent Events):
    ```
    Content-Type: text/event-stream
    Cache-Control: no-cache
    Connection: keep-alive

    data: {"type":"chunk","text":"Hola"}\n\n
    data: {"type":"chunk","text":", según"}\n\n
    data: {"type":"done","sessionId":"..."}\n\n
    ```
  - Al completarse: guardar turno en `sessions`, incrementar
    `freeQuestionsUsed` si el plan es `'free'`
  - Si `freeQuestionsUsed >= FREE_QUESTIONS_LIMIT` y plan es `'free'`:
    retornar 402 con `{ error: 'free_limit_reached' }`

- [ ] **2.14** Probar el endpoint de chat en Postman con streaming activado.
  Verificar que:
  - La respuesta llega en chunks progresivos
  - El turno se guarda correctamente en `sessions`
  - El contador de preguntas gratuitas se incrementa

### 2F — Generación de documentos

- [ ] **2.15** Crear `src/services/docgen.js`:

  Función `generateDocumentContent({ type, org, sessionSummary })`
  - Construye prompt específico por tipo de documento
  - Llama a Anthropic API (sin streaming, max_tokens: 4096)
  - Retorna el contenido en Markdown

  Función `renderPDF(markdownContent)` → usa Puppeteer, retorna Buffer
  Función `renderWord(markdownContent)` → usa docx.js, retorna Buffer

- [ ] **2.16** Crear `src/routes/documents.js`:

  `POST /api/documents/generate` (requiere auth)
  - Recibe: `{ type, sessionId }`
  - Verificar que el plan permite generación (pro o whitelabel)
  - Si plan no permite: retornar 402 con `{ error: 'upgrade_required' }`
  - Generar contenido Markdown con `generateDocumentContent`
  - Renderizar PDF y Word
  - Guardar en MongoDB con URLs de descarga
  - Retornar `{ documentId, pdfUrl, wordUrl, title }`

  `GET /api/documents/:id` (requiere auth)
  - Retorna metadata del documento
  - Verificar que el documento pertenece a la organización del JWT

- [ ] **2.17** Probar generación de los 7 tipos de documento.
  Verificar que el PDF y Word se generan sin errores y el contenido
  está personalizado con el perfil de la organización.

---

## FASE 3 — Frontend React

- [ ] **3.1** Crear `services/api.js`:
  - `login(email, password)` → POST /api/auth/login, guarda JWT en memoria
  - `register(email, password)` → POST /api/auth/register
  - `getOrg()` → GET /api/org
  - `updateOrg(data)` → PUT /api/org
  - `sendMessage(message, sessionId)` → POST /api/chat con streaming
    Retorna un ReadableStream para consumir con el patrón de context.md
  - `generateDocument(type, sessionId)` → POST /api/documents/generate

- [ ] **3.2** Crear `components/OnboardingForm.jsx`:
  - 3 campos: rubro (select con ~15 opciones), región (select), tamaño (select)
  - Al enviar: llama `updateOrg`, redirige al chat
  - Aparece solo si `org.industry` está vacío

- [ ] **3.3** Crear `components/FreeCounter.jsx`:
  - Recibe `used` y `limit` como props
  - Muestra barra de progreso y texto "X de 5 preguntas gratuitas usadas"
  - Oculto cuando el plan no es `'free'`

- [ ] **3.4** Crear `components/ChatWindow.jsx`:
  - Lista de mensajes con scroll automático al último
  - Input de texto + botón enviar
  - Al enviar: llama `api.sendMessage`, consume el stream token a token,
    actualiza el mensaje en curso en el estado local
  - Detectar `{ error: 'free_limit_reached' }` → mostrar modal de registro
  - Detectar `{ error: 'upgrade_required' }` → mostrar `<UpgradePrompt />`
  - Si la respuesta contiene "💡 Para gestionar" → renderizar `<CTADerivacion />`

- [ ] **3.5** Crear `components/DocumentCard.jsx`:
  - Recibe `{ title, pdfUrl, wordUrl }` como props
  - Botones "Descargar PDF" y "Descargar Word"
  - Nota inferior: "Este es un borrador interno. Verificar con profesional."

- [ ] **3.6** Crear `components/CTADerivacion.jsx`:
  - Componente inline (no modal) con ícono, texto y botón
  - Dos variantes: Valorizapp y CarbonApp
  - Link al módulo correspondiente en ambientapp.cl

- [ ] **3.7** Crear `components/UpgradePrompt.jsx`:
  - Mensaje amigable explicando que la generación de documentos requiere plan Pro
  - Botón "Ver planes" → link a la página de precios

- [ ] **3.8** Crear `pages/Login.jsx`:
  - Tabs: "Iniciar sesión" / "Registrarse"
  - Formulario mínimo (email + contraseña)
  - Guarda JWT en estado global (Context o Zustand)

- [ ] **3.9** Crear `pages/Asistente.jsx`:
  - Layout principal que orquesta todos los componentes
  - Si no hay JWT: mostrar chat público con `<FreeCounter />`
  - Si hay JWT y onboarding incompleto: mostrar `<OnboardingForm />`
  - Si todo listo: mostrar `<ChatWindow />` completo

---

## FASE 4 — Pruebas y ajuste

- [ ] **4.1** Pruebas del flujo completo de usuario nuevo:
  - Acceder sin cuenta → hacer 5 preguntas → verificar que la 6ª pide registro
  - Registrarse → completar onboarding → hacer pregunta → verificar respuesta personalizada

- [ ] **4.2** Pruebas de calidad del RAG (hacer estas preguntas y verificar respuestas):
  - "¿Qué es la Ley REP y aplica a mi empresa?"
  - "¿Cuándo necesito una RCA?"
  - "¿Qué documentos necesito para gestionar mis residuos?"
  - "¿Cuál es la diferencia entre una EIA y una DIA?"
  - "¿Me pueden multar si no cumplo con el DS 30?"
  - Loguear qué chunks se usaron en cada respuesta y verificar que son relevantes

- [ ] **4.3** Pruebas de generación de documentos — generar uno de cada tipo:
  - Verificar que el contenido está personalizado con el rubro de la org de prueba
  - Verificar que el PDF se renderiza correctamente
  - Verificar que el Word es editable

- [ ] **4.4** Pruebas de seguridad:
  - Intentar acceder a documentos de otra organización con JWT propio → debe dar 403
  - Intentar manipular `freeQuestionsUsed` desde el cliente → debe ignorarse
  - Verificar que el rate limiting funciona (61 requests en 1 hora → 429)

- [ ] **4.5** Ajustar el system prompt según lo observado en 4.2:
  - ¿Las respuestas son demasiado largas? Agregar instrucción de extensión máxima.
  - ¿El tono es demasiado formal? Ajustar instrucción de lenguaje simple.
  - ¿La advertencia de verificación aparece donde no corresponde? Afinar la condición.

- [ ] **4.6** Verificar costos reales de API tras las pruebas:
  - Revisar dashboard de Anthropic y OpenAI
  - Comparar con la estimación de context.md (~$0.026 USD por request)
  - Ajustar si hay diferencias significativas

---

## CHECKLIST FINAL ANTES DE SUBIR A PRODUCCIÓN

- [ ] Variables de entorno configuradas en AWS (no en `.env` del repo)
- [ ] `.gitignore` verificado: sin `.env`, sin PDFs del corpus, sin `node_modules`
- [ ] Rate limiting activo y probado
- [ ] URLs de documentos generados con expiración de 48 horas
- [ ] Todos los endpoints devuelven mensajes de error claros (no stack traces)
- [ ] CORS configurado solo para `ambientapp.cl` y `localhost` en desarrollo
- [ ] El contador de preguntas gratuitas no es manipulable desde el cliente
- [ ] System prompt validado externamente (abogado o consultor ambiental)
