# Multi-stage build for SaleManager
FROM node:24-alpine AS builder

WORKDIR /app

# Copy dependency specifications for optimal layer caching
COPY package*.json ./
COPY client/package*.json ./client/
COPY server/package*.json ./server/
COPY shared ./shared

RUN npm install

# Copy source trees
COPY client ./client
COPY server ./server

# Build production assets
RUN npm run build

# Production Runner Stage
FROM node:24-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3001

COPY package*.json ./
COPY server/package*.json ./server/
COPY shared ./shared

RUN npm install --omit=dev --workspace=server && npm install -g tsx

COPY --from=builder /app/client/dist ./client/dist
COPY --from=builder /app/server/dist ./server/dist
COPY --from=builder /app/server/src ./server/src

EXPOSE 3001

CMD ["npx", "tsx", "server/src/index.ts"]
