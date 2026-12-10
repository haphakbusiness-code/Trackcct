import { createHash, timingSafeEqual } from 'node:crypto';

export const MIN_REGISTRATION_INVITE_LENGTH = 32;

export function isRegistrationInviteConfigured(code: string | undefined | null = process.env.REGISTRATION_INVITE_CODE) {
  return typeof code === 'string' && code.trim().length >= MIN_REGISTRATION_INVITE_LENGTH;
}

export function isRegistrationEnabled(
  environment: string | undefined = process.env.VERCEL_ENV,
  code: string | undefined | null = process.env.REGISTRATION_INVITE_CODE,
) {
  return environment !== 'production' && isRegistrationInviteConfigured(code);
}

export function matchesRegistrationInvite(candidate: string, expected: string | undefined | null = process.env.REGISTRATION_INVITE_CODE) {
  if (!isRegistrationInviteConfigured(expected)) return false;
  const candidateDigest = createHash('sha256').update(candidate, 'utf8').digest();
  const expectedDigest = createHash('sha256').update(expected!.trim(), 'utf8').digest();
  return timingSafeEqual(candidateDigest, expectedDigest);
}
