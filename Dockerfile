FROM node:22-bookworm-slim AS app
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package*.json ./
RUN npm ci
COPY . .
# Prisma generation uses the schema but does not connect to this placeholder database.
ENV DATABASE_URL="postgresql://trackcct:build-only@127.0.0.1:5432/trackcct?schema=public"
RUN npx prisma generate
RUN npm run build
EXPOSE 3000
ENV NODE_ENV=production
CMD ["sh", "-c", "npx prisma migrate deploy && npm start"]
