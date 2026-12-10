import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { hash } from 'bcryptjs';
import { z } from 'zod';
import { COUNTRY_CODES } from '@/data/countries';
import { createProductionUser, getUserByEmail } from '@/services/server-store';
import { createSessionToken, isSessionSecretConfigured, SESSION_COOKIE, sessionCookieOptions } from '@/services/auth-server';
import { isRegistrationEnabled, matchesRegistrationInvite } from '@/services/registration-invite';
import { ROLES } from '@/types/domain';

export const runtime = 'nodejs';

const registrationSchema = z.object({
  invitationCode: z.string().min(1).max(256),
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  displayName: z.string().trim().min(2).max(100),
  password: z.string().min(12).max(72).refine((value) => Buffer.byteLength(value, 'utf8') <= 72),
  role: z.enum(ROLES),
  countryCode: z.enum(COUNTRY_CODES),
});

type RegistrationStage = 'lookup' | 'password_hash' | 'create_user';

function isDuplicateEmailError(error: unknown) {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002';
}

function safeErrorDetails(error: unknown) {
  if (typeof error !== 'object' || error === null) return { errorName: 'UnknownError' };
  const code = 'code' in error && typeof error.code === 'string' ? error.code : undefined;
  return { errorName: error instanceof Error ? error.name : 'UnknownError', ...(code ? { errorCode: code } : {}) };
}

export async function POST(request: Request) {
  const invitationCode = process.env.REGISTRATION_INVITE_CODE?.trim();
  if (!isRegistrationEnabled(process.env.VERCEL_ENV, invitationCode)) {
    return NextResponse.json({ error: 'registration_disabled' }, { status: 403 });
  }
  if (!isSessionSecretConfigured()) {
    return NextResponse.json({ error: 'session_configuration' }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid_input' }, { status: 400 });
  }

  const parsed = registrationSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'invalid_input' }, { status: 422 });
  if (!matchesRegistrationInvite(parsed.data.invitationCode, invitationCode)) {
    return NextResponse.json({ error: 'invalid_invite_code' }, { status: 403 });
  }

  const accountId = randomUUID();
  let sessionToken: string;
  try {
    sessionToken = createSessionToken(accountId);
  } catch {
    return NextResponse.json({ error: 'session_configuration' }, { status: 503 });
  }

  let stage: RegistrationStage = 'lookup';
  try {
    if (await getUserByEmail(parsed.data.email)) {
      return NextResponse.json({ error: 'email_exists' }, { status: 409 });
    }

    stage = 'password_hash';
    const passwordHash = await hash(parsed.data.password, 12);
    stage = 'create_user';
    const account = await createProductionUser({
      id: accountId,
      email: parsed.data.email,
      displayName: parsed.data.displayName,
      role: parsed.data.role,
      passwordHash,
      countryCodes: [parsed.data.countryCode],
    });
    const user = {
      id: account.id,
      email: account.email,
      displayName: account.displayName,
      role: account.role,
      countryCodes: [parsed.data.countryCode],
      assignedChurchIds: account.churchIds,
    };
    const response = NextResponse.json({ user }, { status: 201 });
    response.cookies.set(SESSION_COOKIE, sessionToken, sessionCookieOptions());
    return response;
  } catch (error) {
    if (isDuplicateEmailError(error)) {
      return NextResponse.json({ error: 'email_exists' }, { status: 409 });
    }
    console.error('TrackCCT account registration failed', { stage, ...safeErrorDetails(error) });
    const publicError = stage === 'lookup' || stage === 'create_user' ? 'database_unavailable' : 'registration_failed';
    return NextResponse.json({ error: publicError }, { status: 503 });
  }
}
