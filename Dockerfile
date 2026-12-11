# --- build stage ---
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build
# Script CLI (migrasi & kelola user) di-bundle jadi file mandiri, tanpa butuh node_modules
RUN npx esbuild scripts/migrate.ts scripts/users.ts \
      --bundle --platform=node --format=esm --target=node22 \
      --outdir=dist-scripts --out-extension:.js=.mjs --log-level=warning \
      "--banner:js=import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);"

# --- runtime stage ---
FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000 \
    NUXT_UPLOAD_DIR=/data/receipts
COPY --from=build /app/.output ./.output
COPY --from=build /app/dist-scripts ./scripts
COPY --from=build /app/drizzle ./drizzle
RUN mkdir -p /data/receipts && chown node:node /data/receipts
USER node
EXPOSE 3000
# Terapkan migrasi yang belum jalan, lalu start server
CMD ["sh", "-c", "node scripts/migrate.mjs && exec node .output/server/index.mjs"]
