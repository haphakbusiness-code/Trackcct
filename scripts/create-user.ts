import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { hash } from 'bcryptjs';
import type { Role } from '@/types/domain';

const prisma = new PrismaClient({ adapter: new PrismaPg(process.env.DATABASE_URL ?? 'postgresql://trackcct:trackcct@localhost:5432/trackcct?schema=public') });
const validRoles: Role[] = ['trainer', 'facilitator', 'church_leader', 'field_collector', 'country_me_focal', 'regional_validator'];

async function main() {
  if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL before creating a user.');
  if (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 32) throw new Error('Set AUTH_SECRET to a random value of at least 32 characters.');
  const email = process.env.NEW_USER_EMAIL?.trim().toLowerCase();
  const displayName = process.env.NEW_USER_NAME?.trim();
  const role = process.env.NEW_USER_ROLE as Role | undefined;
  const password = process.env.NEW_USER_PASSWORD;
  const countryCodes = (process.env.NEW_USER_COUNTRIES ?? '').split(',').map((value) => value.trim().toUpperCase()).filter(Boolean);
  const churchIds = (process.env.NEW_USER_CHURCH_IDS ?? '').split(',').map((value) => value.trim()).filter(Boolean);
  if (!email || !displayName || !role || !validRoles.includes(role) || !password || password.length < 12 || Buffer.byteLength(password, 'utf8') > 72 || countryCodes.length === 0) {
    throw new Error('Set NEW_USER_EMAIL, NEW_USER_NAME, a valid NEW_USER_ROLE, a 12+ character NEW_USER_PASSWORD of at most 72 UTF-8 bytes, and comma-separated NEW_USER_COUNTRIES.');
  }
  const passwordHash = await hash(password, 12);
  const user = await prisma.user.create({
    data: {
      email, displayName, role, passwordHash, churchIds,
      scopes: { create: [...new Set(countryCodes)].map((countryCode) => ({ countryCode })) },
    },
  });
  console.info(`Created ${user.role} account ${user.email}. Password was not printed.`);
}

main().catch((error) => {
  console.error('User creation failed:', error instanceof Error ? error.message : 'Unknown error.');
  process.exitCode = 1;
}).finally(async () => prisma.$disconnect());
