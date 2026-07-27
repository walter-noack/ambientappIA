FROM public.ecr.aws/lambda/nodejs:20

# No hace falta el Chromium completo de `puppeteer` dentro del contenedor —
# usamos @sparticuz/chromium (ver src/services/docgen.js)
ENV PUPPETEER_SKIP_DOWNLOAD=true

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY src ./src

CMD ["src/streamHandler.handler"]
