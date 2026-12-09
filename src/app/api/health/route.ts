import { NextResponse } from 'next/server';
import { checkStorage } from '@/services/server-store';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const storage = await checkStorage();
    const ready = storage !== 'unavailable';
    return NextResponse.json({
      status: ready ? 'ok' : 'degraded',
      storage,
      database: storage === 'postgres' ? 'ready' : 'not_configured',
      timestamp: new Date().toISOString(),
    }, { status: ready ? 200 : 503 });
  } catch {
    return NextResponse.json({ status: 'degraded', storage: 'postgres', database: 'unavailable', timestamp: new Date().toISOString() }, { status: 503 });
  }
}
