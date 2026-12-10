import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionUser } from '@/services/auth-server';
import { appendAudit, getRecord, getRecords, upsertRecord } from '@/services/server-store';
import type { TrackRecord } from '@/types/domain';

export const runtime = 'nodejs';
const bodySchema = z.object({ locked: z.boolean(), reason: z.string().min(5).max(1000), expectedVersion: z.number().int().nonnegative() });

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  if (user.role !== 'regional_validator') return NextResponse.json({ error: 'Regional validator permission required.' }, { status: 403 });
  try {
    const input = bodySchema.parse(await request.json());
    const period = await getRecord('reportingPeriods', id);
    if (!period) return NextResponse.json({ error: 'Period not found.' }, { status: 404 });
    if (!user.countryCodes.includes(period.countryCode)) return NextResponse.json({ error: 'Outside assigned country scope.' }, { status: 403 });
    if (period.version !== input.expectedVersion) return NextResponse.json({ error: 'Version conflict.', current: period }, { status: 409 });
    const all = await Promise.all(['churches','denominations','networks','theologicalOrgs','trainersFacilitators','reachEntries','trainingSessions','facilitationActivities'].map((entity) => getRecords(entity as Parameters<typeof getRecords>[0])));
    const records = all.flat().filter((record) => record.countryCode === period.countryCode && String(record.reportingDate ?? '') >= String(period.startDate) && String(record.reportingDate ?? '') <= String(period.endDate));
    if (input.locked && records.some((record) => !['country_validated','regional_validated'].includes(String(record.status)))) {
      return NextResponse.json({ error: 'Review all records in this period before locking it.' }, { status: 422 });
    }
    const now = new Date().toISOString();
    const updated: TrackRecord = { ...period, isLocked: input.locked, lockedById: input.locked ? user.id : null, lockedAt: input.locked ? now : null, lockReason: input.reason, version: Number(period.version ?? 1), updatedAt: now };
    const saved = await upsertRecord('reportingPeriods', updated, user);
    await appendAudit({ id: crypto.randomUUID(), actorId: user.id, actorName: user.displayName, action: input.locked ? 'period_locked' : 'period_reopened', entityType: 'reportingPeriod', entityId: id, countryCode: period.countryCode, comment: input.reason, createdAt: now });
    return NextResponse.json({ record: saved });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: 'Invalid request.', issues: error.issues }, { status: 422 });
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to update period.' }, { status: 500 });
  }
}
