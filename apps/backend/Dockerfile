FROM node:20-alpine
WORKDIR /app

COPY package*.json ./
COPY packages/shared-types ./packages/shared-types
COPY packages/database ./packages/database
COPY apps/backend ./apps/backend

RUN npm install --workspaces --if-present --omit=dev || npm install --omit=dev
RUN cd packages/shared-types && npx tsc || true
RUN cd packages/database && npx tsc || true
RUN cd apps/backend && npx tsc || true

ENV NODE_ENV=production
ENV PORT=4000
EXPOSE 4000

CMD ["node", "apps/backend/dist/server.js"]
