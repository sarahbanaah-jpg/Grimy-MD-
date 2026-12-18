# grimy MD - WhatsApp bot
# Debian (not Alpine) so sharp and ffmpeg-static ship working prebuilt binaries.
FROM node:22-bookworm-slim

ENV NODE_ENV=production \
    LOG_PRETTY=false

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY . .

# Keep login session and settings outside the image
RUN mkdir -p /app/session /app/data /app/logs && chown -R node:node /app/session /app/data /app/logs
USER node

VOLUME ["/app/session", "/app/data"]

CMD ["node", "index.js"]
