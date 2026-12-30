FROM node:22-slim

WORKDIR /app

ENV NODE_ENV=production

# Install production dependencies (better-sqlite3 uses prebuilds on Debian/glibc)
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Copy backend source and static fallback
COPY server.js ./
COPY server ./server
COPY public ./public

# Ensure SQLite data directory exists for persistent volume mounting
RUN mkdir -p /app/data

EXPOSE 3000

CMD ["node", "server.js"]
