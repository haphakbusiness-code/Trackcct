import { NextResponse } from 'next/server';
import { hash } from 'bcryptjs';
import { z } from 'zod';
import { COUNTRY_CODES } from '@/data/countries';
import { ROLES } from '@/types/domain';
import { createProductionUser, getUserByEmail } from '@/services/server-store';
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions } from '@/services/auth-server';
import { isRegistrationInviteConfigured, matchesRegistrationInvite } from '@/services/registration-invite';

export const runtime = 'nodejs';

const registrationSchema = z.object({
  invitationCode: z.string().min(1).max(256),
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  displayName: z.string().trim().min(2).max(100),
  password: z.string().min(12).max(72).refine((value) => Buffer.byteLength(value, 'utf8') <= 72),
  role: z.enum(ROLES),
  countryCode: z.enum(COUNTRY_CODES),
});

function isDuplicateEmailError(error: unknown) {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002';
}

export async function POST(request: Request) {
  const invitationCode = process.env.REGISTRATION_INVITE_CODE?.trim();
  if (!isRegistrationInviteConfigured(invitationCode)) {
    return NextResponse.json({ error: 'registration_disabled' }, { status: 403 });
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

  try {
    if (await getUserByEmail(parsed.data.email)) {
      return NextResponse.json({ error: 'email_exists' }, { status: 409 });
    }

    const passwordHash = await hash(parsed.data.password, 12);
    const account = await createProductionUser({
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
    response.cookies.set(SESSION_COOKIE, createSessionToken(user.id), sessionCookieOptions());
    return response;
  } catch (error) {
    if (isDuplicateEmailError(error)) {
      return NextResponse.json({ error: 'email_exists' }, { status: 409 });
    }
    return NextResponse.json({ error: 'registration_failed' }, { status: 503 });
  }
}
