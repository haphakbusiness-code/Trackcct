import { NextResponse } from 'next/server';
import { z } from 'zod';
import { ROLES } from '@/types/domain';
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions } from '@/services/auth-server';
import { getDemoUser } from '@/services/server-store';

const bodySchema = z.object({ role: z.enum(ROLES) });

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== 'development' || process.env.DEMO_AUTH_ENABLED === 'false') {
    return NextResponse.json({ error: 'Demo sign-in is available only in development.' }, { status: 403 });
  }
  try {
    const body = bodySchema.parse(await request.json());
    const user = await getDemoUser(body.role);
    if (!user) return NextResponse.json({ error: 'Demo user not found. Run the development seed.' }, { status: 404 });
    const response = NextResponse.json({ user });
    response.cookies.set(SESSION_COOKIE, createSessionToken(user.id), sessionCookieOptions());
    return response;
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Invalid request.' }, { status: 400 });
  }
}
