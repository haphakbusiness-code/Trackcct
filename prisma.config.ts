import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    // The fallback is only for client generation during install. Database commands still
    // require a real DATABASE_URL in .env or the process environment.
    url: process.env.DATABASE_URL ?? 'postgresql://trackcct:trackcct@localhost:5432/trackcct?schema=public',
  },
});
