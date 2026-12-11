# --- build stage ---
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# --- runtime stage ---
FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000 \
    NUXT_UPLOAD_DIR=/data/receipts
COPY --from=build /app/.output ./.output
RUN mkdir -p /data/receipts && chown -R node:node /data /app
USER node
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
