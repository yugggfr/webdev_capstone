# Stage 1: Build React frontend
FROM node:22-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: Run Express backend + serve static frontend
FROM node:22-alpine AS production
WORKDIR /app/backend
ENV NODE_ENV=production
ENV SERVE_FRONTEND=true
ENV PORT=5000

COPY backend/package*.json ./
RUN npm ci --omit=dev
COPY backend/ ./
COPY --from=frontend-builder /app/frontend/dist /app/frontend/dist

EXPOSE 5000
CMD ["node", "src/server.js"]
