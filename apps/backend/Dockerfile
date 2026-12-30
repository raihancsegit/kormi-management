FROM node:20-alpine
WORKDIR /app

COPY package*.json ./
COPY packages/shared-types ./packages/shared-types
COPY packages/database ./packages/database
COPY apps/backend ./apps/backend

RUN npm install --workspaces --if-present || npm install
RUN cd packages/shared-types && npx tsc
RUN cd packages/database && npx tsc
RUN cd apps/backend && npx tsc

ENV NODE_ENV=production
ENV PORT=4000
EXPOSE 4000

CMD ["node", "apps/backend/dist/server.js"]
