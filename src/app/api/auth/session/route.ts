import { NextResponse } from 'next/server';
import { getSessionUser } from '@/services/auth-server';

export async function GET() {
  try {
    const user = await getSessionUser();
    return NextResponse.json({ user, demoAvailable: process.env.NODE_ENV === 'development' && process.env.DEMO_AUTH_ENABLED !== 'false' });
  } catch (error) {
    return NextResponse.json({ user: null, error: error instanceof Error ? error.message : 'Session unavailable.' }, { status: 500 });
  }
}
