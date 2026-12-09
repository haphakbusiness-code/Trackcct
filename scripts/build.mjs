import { spawnSync } from 'node:child_process';

const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const shouldGenerate = Boolean(process.env.DATABASE_URL) || process.env.PRISMA_GENERATE === 'true';

if (shouldGenerate) {
  const generated = spawnSync(npx, ['prisma', 'generate'], { stdio: 'inherit', env: process.env });
  if (generated.status !== 0) process.exit(generated.status ?? 1);
} else {
  console.warn('DATABASE_URL is not set; building the local/demo app without generating the PostgreSQL Prisma client. Set DATABASE_URL and run `npm run db:generate` before deploying with PostgreSQL.');
}

const built = spawnSync(npx, ['next', 'build'], { stdio: 'inherit', env: process.env });
process.exit(built.status ?? 1);
