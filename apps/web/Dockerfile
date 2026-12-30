FROM node:20-alpine
WORKDIR /app

COPY package*.json ./
COPY packages/shared-types ./packages/shared-types
COPY packages/database ./packages/database
COPY apps/web ./apps/web

RUN rm -f package-lock.json && (npm install --workspaces --if-present || npm install)
RUN cd packages/shared-types && npx tsc
RUN cd packages/database && npx tsc
RUN cd apps/web && npm run build

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["npm", "--workspace=apps/web", "run", "start"]
