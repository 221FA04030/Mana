# One image: the API, which also serves the built client. See DEPLOY.md.
FROM node:24-slim AS client
WORKDIR /app
COPY package.json package-lock.json ./
COPY client/package.json client/
COPY server/package.json server/
RUN npm ci -w client --no-audit --no-fund
COPY client client
RUN npm run build -w client

FROM node:24-slim
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
COPY client/package.json client/
COPY server/package.json server/
RUN npm ci -w server --omit=dev --no-audit --no-fund && npm cache clean --force
COPY server/src server/src
COPY server/scripts server/scripts
COPY --from=client /app/client/dist client/dist
USER node
EXPOSE 4100
CMD ["node", "server/src/server.js"]
