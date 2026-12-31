FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci --no-audit --no-fund; else npm install --no-audit --no-fund; fi

FROM deps AS dev
COPY . .
CMD ["sh", "-c", "node scripts/migrate.mjs && npm run dev"]

FROM deps AS test
COPY . .
CMD ["sh", "-c", "npm run typecheck && npm test"]

FROM deps AS build
COPY . .
ARG SITE_URL
ARG RENDER_EXTERNAL_URL
ARG NEXT_PUBLIC_DEMO_MODE
ENV NEXT_PUBLIC_DEMO_MODE=$NEXT_PUBLIC_DEMO_MODE SITE_URL=$SITE_URL RENDER_EXTERNAL_URL=$RENDER_EXTERNAL_URL NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:24-alpine AS app
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/scripts ./scripts
COPY --from=build --chown=node:node /app/db ./db
# The standalone trace can omit parts of pg that only the scripts need.
COPY --from=build --chown=node:node /app/node_modules/pg ./node_modules/pg
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s CMD wget -qO- http://127.0.0.1:$PORT/api/health || exit 1
CMD ["sh", "-c", "node scripts/migrate.mjs && node server.js"]
