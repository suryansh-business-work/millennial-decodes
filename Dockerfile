# The site is built before this image is made (see .github/workflows/deploy.yml), so the server only pulls and starts it.
FROM node:24-alpine
LABEL app=millennialdecodes org.opencontainers.image.source=https://github.com/suryansh-business-work/millennial-decodes
RUN apk add --no-cache ffmpeg tini
WORKDIR /app
ENV NODE_ENV=production ASTRO_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund && npm cache clean --force
COPY assets ./assets
# Changes once a month, so it sits below the site.
COPY geo ./geo
COPY dist ./dist
ARG COMMIT=local
ENV APP_COMMIT=$COMMIT
USER node
EXPOSE 4330
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --start-interval=2s CMD wget -qO- http://127.0.0.1:4330/healthz || exit 1
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["nice", "-n", "5", "node", "--max-old-space-size=384", "dist/server/entry.mjs"]
