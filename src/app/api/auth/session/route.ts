import { NextResponse } from 'next/server';
import { getSessionUser } from '@/services/auth-server';
import { isRegistrationInviteConfigured } from '@/services/registration-invite';

export async function GET() {
  try {
    const user = await getSessionUser();
    return NextResponse.json({
      user,
      demoAvailable: process.env.NODE_ENV === 'development' && process.env.DEMO_AUTH_ENABLED !== 'false',
      registrationAvailable: isRegistrationInviteConfigured(),
    });
  } catch (error) {
    return NextResponse.json({ user: null, error: error instanceof Error ? error.message : 'Session unavailable.' }, { status: 500 });
  }
}
