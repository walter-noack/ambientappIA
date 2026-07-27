# Documentos generables — Especificación técnica
> Asistente IA de Cumplimiento Ambiental · AmbientApp · MVP

---

## Estrategia general de generación

Cada documento combina dos capas:
- **Estructura fija**: secciones, encabezados, pie de página con advertencia legal — definidas en plantilla
- **Contenido variable**: generado por el LLM en tiempo real usando el perfil de empresa + contexto de la sesión

El backend recibe la respuesta del LLM en Markdown estructurado, lo convierte
a PDF (Puppeteer) o Word (.docx via docx.js) y lo guarda en la colección
`documents` de MongoDB.

### Prompt de generación de documentos

Cuando el usuario solicita un documento (detectado por palabras clave o
comando explícito), el backend construye un prompt dedicado:

```
Genera [TIPO DE DOCUMENTO] para la siguiente empresa:
- Nombre: {{org.name}}
- Rubro: {{org.industry}}
- Región: {{org.region}}
- Tamaño: {{org.size}} empleados

Contexto de la sesión relevante: {{session.summary}}

Devuelve el documento completo en Markdown, siguiendo esta estructura:
[ESTRUCTURA DEL DOCUMENTO]

El documento debe estar listo para usar como borrador interno.
Al final incluye siempre: "Documento generado por AmbientApp Asistente IA.
Este es un borrador orientativo. Verificar con profesional ambiental antes
de uso formal."
```

---

## DOC 01 — Política ambiental corporativa
**Plan:** Pro y superior
**Trigger:** "genera una política ambiental", "quiero una política de medio ambiente"

### Estructura
```
# Política Ambiental
## [Nombre de la empresa]

### 1. Declaración de compromiso
   [Párrafo firmable por la dirección, personalizado por rubro]

### 2. Alcance
   [Actividades, procesos y ubicaciones que cubre]

### 3. Principios ambientales
   [5–7 principios adaptados al rubro y tamaño]

### 4. Compromisos específicos
   [Lista de compromisos concretos según normativa aplicable]
   - Cumplimiento legal (Ley REP si aplica, DS 30/2023, etc.)
   - Gestión de residuos
   - Eficiencia energética y recursos
   - Capacitación del equipo
   - Mejora continua

### 5. Responsabilidades
   [Quién es responsable en una empresa de este tamaño]

### 6. Revisión y actualización
   [Frecuencia de revisión]

---
Firma: ___________________    Cargo: ___________________
Fecha: ___________________
```

### Variables dinámicas
| Variable | Fuente |
|---|---|
| `org.name` | organizations |
| `org.industry` | organizations |
| `org.region` | organizations |
| `org.size` | organizations |
| Normativa aplicable | Detectada en sesión o inferida del rubro |
| Principios y compromisos | Generados por LLM según rubro |

### Notas de generación
- Los principios deben sonar reales para el rubro: una empresa de construcción
  tiene principios distintos a una empresa de alimentos
- Si en la sesión se identificaron obligaciones REP o DS 30, mencionarlas explícitamente
- Extensión objetivo: 1–2 páginas A4

---

## DOC 02 — Checklist Ley REP
**Plan:** Pro y superior
**Trigger:** "checklist REP", "qué debo cumplir con la Ley REP", "lista de verificación REP"

### Estructura
```
# Checklist de cumplimiento — Ley REP (Ley 20.920)
## [Nombre empresa] · [Fecha generación]

### Perfil regulatorio
   Tipo de obligado: [Productor / Importador / Distribuidor / No aplica]
   Decreto aplicable: [DS 12/2023 / DS 8/2021 / DS 9/2021 / DS 10/2021 / DS 11/2021]
   Umbral de obligación: [cantidad o criterio específico]

### Obligaciones de registro
   [ ] Inscripción en el RPGR (Registro de Productores y Gestores de Residuos)
   [ ] Plazo de inscripción: [fecha según decreto]
   [ ] Declaración anual de productos puestos en el mercado

### Obligaciones de gestión
   [ ] Adhesión a sistema de gestión colectiva O
   [ ] Implementación de sistema de gestión individual
   [ ] Contrato con gestor autorizado
   [ ] Cumplimiento de metas de recolección y valorización [% según año]

### Documentación requerida
   [ ] Registro de cantidades puestas en el mercado (mensual)
   [ ] Facturas de compra/importación de productos regulados
   [ ] Contratos con sistema de gestión
   [ ] Comprobantes de cumplimiento de metas

### Sanciones por incumplimiento
   [Resumen de multas aplicables según SMA]

### Próximos vencimientos
   [Fechas clave según el decreto aplicable]
```

### Variables dinámicas
| Variable | Fuente |
|---|---|
| Tipo de obligado | Determinado en sesión o inferido del rubro |
| Decreto aplicable | Inferido del tipo de producto/actividad |
| Umbrales y plazos | RAG (textos legales indexados) |
| Metas vigentes | RAG (actualizadas manualmente) |

### Notas de generación
- Si el tipo de obligado no está claro, el LLM debe preguntar antes de generar
- Los % de metas cambian cada año — marcar como "verificar vigencia" si el RAG
  no tiene el dato actualizado
- Incluir nota: "Las metas y plazos deben verificarse en el RPGR vigente"

---

## DOC 03 — Checklist DS 30/2023
**Plan:** Pro y superior
**Trigger:** "checklist residuos", "qué debo hacer con mis residuos", "obligaciones DS 30"

### Estructura
```
# Checklist de cumplimiento — DS 30/2023
## Gestión de residuos no peligrosos
## [Nombre empresa] · [Fecha generación]

### Clasificación del generador
   Categoría: [Grande / Mediano / Pequeño generador]
   Criterio: [toneladas/año según umbrales DS 30]

### Obligaciones según categoría
   [ ] Caracterización de residuos generados (tipos y cantidades)
   [ ] Registro interno de residuos (libro o sistema digital)
   [ ] Contrato con gestor autorizado para cada tipo de residuo
   [ ] Uso de documento de seguimiento (DS) en cada despacho
   [ ] Declaración anual en plataforma MMA [si aplica según categoría]

### Residuos identificados en tu actividad
   [Lista de residuos típicos del rubro con su clasificación]

### Gestores autorizados
   [Instrucción para buscar en el RETC/MMA — no listar nombres específicos]

### Documentación a mantener
   [ ] Registros de despacho con documentos de seguimiento
   [ ] Contratos vigentes con gestores
   [ ] Registros de caracterización
   Período de conservación: 5 años

### Fiscalización
   Organismo competente: SMA / SEREMI de Salud (según tipo de residuo)
```

### Variables dinámicas
| Variable | Fuente |
|---|---|
| Categoría de generador | Inferida del tamaño y rubro |
| Residuos típicos del rubro | Generados por LLM según industria |
| Umbrales de categoría | RAG (DS 30/2023) |

---

## DOC 04 — Declaración interna de residuos
**Plan:** Pro y superior
**Trigger:** "declaración de residuos", "registro de residuos", "formato de residuos"

### Estructura
```
# Declaración Interna de Residuos
## [Nombre empresa] · Período: [mes/año]

### Datos de la empresa
   Razón social: _______________
   RUT: _______________
   Dirección establecimiento: _______________
   Responsable ambiental: _______________

### Tabla de residuos generados
   | Tipo de residuo | Clasificación | Cantidad (kg/ton) | Gestor | N° documento seguimiento |
   |---|---|---|---|---|
   | [Residuo 1] | [No peligroso/Peligroso] | | | |
   | [Residuo 2] | | | | |

### Declaración
   El suscrito declara que la información contenida en este registro
   es verídica y corresponde a los residuos generados en el período indicado.

Firma: ___________________
Cargo: ___________________
Fecha: ___________________
```

### Notas de generación
- Documento principalmente de estructura fija — el LLM prellenará la tabla
  con los tipos de residuos típicos del rubro como punto de partida
- El usuario completa cantidades y datos de gestor manualmente
- Ideal para que el LLM proponga los residuos típicos según el rubro

---

## DOC 05 — Minuta de capacitación ambiental
**Plan:** Pro y superior
**Trigger:** "capacitación ambiental", "minuta de capacitación", "cómo capacitar a mi equipo"

### Estructura
```
# Minuta de Capacitación Ambiental
## [Nombre empresa] · [Fecha]

### Datos de la sesión
   Duración estimada: [45–90 minutos según contenido]
   Modalidad: Presencial / Online
   Facilitador: _______________
   Participantes: _______________

### Objetivo
   [Adaptado al rubro y obligaciones identificadas]

### Agenda
   1. [00:00–00:10] Introducción — ¿Por qué gestión ambiental?
   2. [00:10–00:25] Normativa aplicable a [rubro]
      - [Ley REP si aplica]
      - [DS 30/2023 si aplica]
      - [Otra normativa relevante]
   3. [00:25–00:45] Nuestras obligaciones concretas como empresa
   4. [00:45–00:60] Procedimientos internos (separación, registro, despacho)
   5. [00:60–00:75] Preguntas y compromisos del equipo
   6. [00:75–00:90] Cierre y firma de asistencia

### Contenidos sugeridos por sección
   [Puntos clave para cada bloque de la agenda]

### Registro de asistencia
   | Nombre | Cargo | Firma |
   |---|---|---|
   | | | |
```

---

## DOC 06 — Borrador de carta de consulta (SEREMI / SMA)
**Plan:** Pro y superior
**Trigger:** "carta para la SEREMI", "consultar a la SMA", "cómo preguntarle a la autoridad"

### Estructura
```
[Ciudad], [Fecha]

[Organismo destinatario]
[Dirección]

REF.: Consulta sobre [materia específica]

De mi consideración:

Por medio de la presente, [Nombre empresa], RUT [___], con domicilio
en [dirección], del rubro [rubro], se dirige a [organismo] con el fin
de realizar la siguiente consulta:

[Desarrollo de la consulta en 2–3 párrafos, redactado en tono formal
y específico según la duda que surgió en la sesión]

En virtud de lo anterior, solicito a [organismo] indicar:
1. [Pregunta específica 1]
2. [Pregunta específica 2]

Sin otro particular, saluda atentamente,

_______________
[Nombre y cargo]
[Empresa]
[Teléfono / Email]
```

### Notas de generación
- El LLM debe usar el contexto de la sesión para redactar la consulta real
  del usuario — no una carta genérica
- Advertir explícitamente que el usuario debe completar RUT, dirección
  y datos de contacto antes de enviar
- Incluir nota: "Esta carta es un borrador. El usuario es responsable
  de su envío y contenido final."

---

## DOC 07 — Checklist pre-fiscalización SMA
**Plan:** Pro y superior
**Trigger:** "me van a fiscalizar", "visita de la SMA", "checklist fiscalización"

### Estructura
```
# Checklist pre-fiscalización
## Superintendencia del Medio Ambiente (SMA)
## [Nombre empresa] · [Fecha preparación]

### Documentación a tener disponible
   [ ] RCA vigente (si aplica) y cumplimiento de condiciones
   [ ] Registros de residuos últimos 5 años (documentos de seguimiento)
   [ ] Contratos con gestores autorizados vigentes
   [ ] Registros de monitoreo ambiental (emisiones, efluentes si aplica)
   [ ] Plan de manejo de residuos peligrosos (si aplica DS 148)
   [ ] Reportes anuales presentados ante organismos
   [ ] Declaraciones Ley REP (si aplica)
   [ ] Registros de capacitación ambiental del personal
   [ ] Permisos sectoriales vigentes

### Verificación in situ
   [ ] Señalética de residuos instalada y legible
   [ ] Zonas de almacenamiento de residuos correctamente delimitadas
   [ ] Residuos peligrosos almacenados con medidas de contención
   [ ] Acceso expedito para inspectores a todas las áreas

### Personas a designar
   [ ] Responsable ambiental disponible durante la visita
   [ ] Persona que acompañará al inspector
   [ ] Contacto de asesor externo (si tienen)

### Si hay hallazgos
   [ ] Solicitar copia del acta de fiscalización
   [ ] Plazo para responder descargos: [típicamente 5–10 días hábiles]
   [ ] Documentar estado actual de cada observación

### Notas de la empresa
   [Espacio para que el usuario agregue sus propias notas]
```

---

## Resumen técnico de generación

| Documento | Generación LLM | Plantilla fija | Plan |
|---|---|---|---|
| Política ambiental | Alta (contenido completo) | Estructura y firma | Pro |
| Checklist Ley REP | Media (perfil obligado) | Ítems base + plazos RAG | Pro |
| Checklist DS 30/2023 | Media (residuos del rubro) | Ítems base | Pro |
| Declaración de residuos | Baja (solo prellenado tabla) | Estructura completa | Pro |
| Minuta de capacitación | Alta (agenda y contenidos) | Estructura y registro | Pro |
| Carta de consulta | Alta (redacción específica) | Formato carta formal | Pro |
| Checklist pre-fiscalización | Baja (personalización menor) | Ítems base completos | Pro |

## Stack de exportación

```
Markdown (LLM output)
  ↓
Backend Node.js
  ↓
┌─────────────────┬──────────────────┐
│   PDF (default) │   Word (.docx)   │
│   Puppeteer     │   docx.js        │
│   A4, márgenes  │   Editable,      │
│   estándar      │   con estilos    │
└─────────────────┴──────────────────┘
  ↓
Guardado en MongoDB (documents)
URL firmada para descarga
```

## Detección de intención en el chat

El backend detecta solicitud de documento mediante:
1. **Palabras clave explícitas**: "genera", "crea", "redacta", "hazme un/una", "necesito un"
2. **Sustantivos de documento**: "política", "checklist", "declaración", "minuta", "carta"
3. **Contexto**: si no hay coincidencia clara, el asistente pregunta
   "¿Quieres que genere [tipo de documento] para [Empresa]?"

Si el plan del usuario es Básico, el asistente responde:
"Puedo generar ese documento. La generación de documentos está disponible
en el plan Pro. ¿Quieres conocer cómo activarlo?"
