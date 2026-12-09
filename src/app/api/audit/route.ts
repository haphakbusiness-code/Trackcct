import { NextResponse } from 'next/server';
import { getSessionUser } from '@/services/auth-server';
import { getAuditLogs } from '@/services/server-store';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  const logs = await getAuditLogs(user.countryCodes);
  return NextResponse.json({ logs });
}
