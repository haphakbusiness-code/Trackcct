import { NextResponse } from 'next/server';
import { compare } from 'bcryptjs';
import { z } from 'zod';
import { getUserByEmail } from '@/services/server-store';
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions } from '@/services/auth-server';

const loginSchema = z.object({ email: z.string().email().max(254), password: z.string().min(1).max(200) });

export async function POST(request: Request) {
  try {
    const input = loginSchema.parse(await request.json());
    const account = await getUserByEmail(input.email);
    if (!account?.passwordHash || !(await compare(input.password, account.passwordHash))) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }
    const user = { id: account.id, email: account.email, displayName: account.displayName, role: account.role, countryCodes: account.countryCodes, assignedChurchIds: account.assignedChurchIds };
    const response = NextResponse.json({ user });
    response.cookies.set(SESSION_COOKIE, createSessionToken(user.id), sessionCookieOptions());
    return response;
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Invalid request.' }, { status: 400 });
  }
}
