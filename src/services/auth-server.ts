import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { getUserById } from '@/services/server-store';

export const SESSION_COOKIE = 'trackcct_session';
const DEV_SECRET = 'trackcct-local-preview-only-secret-2026';

type SessionPayload = { sub: string; iat: number; exp: number };

export function isSessionSecretConfigured() {
  if (process.env.NODE_ENV !== 'production') return true;
  const configured = process.env.AUTH_SECRET;
  return Boolean(configured && configured.length >= 32);
}

function sessionSecret() {
  const configured = process.env.AUTH_SECRET;
  if (!isSessionSecretConfigured()) {
    throw new Error('Set AUTH_SECRET to a random value of at least 32 characters in production.');
  }
  return configured || DEV_SECRET;
}

function signature(value: string) {
  return createHmac('sha256', sessionSecret()).update(value).digest('base64url');
}

export function createSessionToken(userId: string) {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = { sub: userId, iat: now, exp: now + 60 * 60 * 24 * 7 };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${body}.${signature(body)}`;
}

function parseSessionToken(token: string): SessionPayload | null {
  const [body, suppliedSignature] = token.split('.');
  if (!body || !suppliedSignature) return null;
  const expected = Buffer.from(signature(body));
  const supplied = Buffer.from(suppliedSignature);
  if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SessionPayload;
    if (!payload.sub || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  };
}

export async function getSessionUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const payload = parseSessionToken(token);
  if (!payload) return null;
  return getUserById(payload.sub);
}
