import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionUser } from '@/services/auth-server';
import { canTransition, isRecordInUserScope } from '@/services/permissions';
import { getRecord, getRecords, isEntityType, updateWorkflowStatus } from '@/services/server-store';

export const runtime = 'nodejs';
const bodySchema = z.object({ nextStatus: z.enum(['submitted','changes_requested','country_validated','regional_validated']), comment: z.string().max(1000).optional(), expectedVersion: z.number().int().nonnegative().optional() });

export async function POST(request: Request, context: { params: Promise<{ entity: string; id: string }> }) {
  const { entity, id } = await context.params;
  if (!isEntityType(entity)) return NextResponse.json({ error: 'Unknown entity.' }, { status: 404 });
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  try {
    const input = bodySchema.parse(await request.json());
    const current = await getRecord(entity, id);
    if (!current) return NextResponse.json({ error: 'Record not found.' }, { status: 404 });
    if (!isRecordInUserScope(user, entity, current)) return NextResponse.json({ error: 'Outside assigned country scope.' }, { status: 403 });
    if (!canTransition(user.role, current.status, input.nextStatus)) return NextResponse.json({ error: 'Transition is not permitted.' }, { status: 403 });
    if (input.expectedVersion !== undefined && input.expectedVersion !== current.version) return NextResponse.json({ error: 'Version conflict.', current }, { status: 409 });
    if (input.nextStatus === 'changes_requested' && !input.comment?.trim()) return NextResponse.json({ error: 'A comment is required.' }, { status: 422 });
    if (current.reportingDate) {
      const periods = await getRecords('reportingPeriods');
      const locked = periods.some((period) => period.countryCode === current.countryCode && period.isLocked === true && String(current.reportingDate) >= String(period.startDate) && String(current.reportingDate) <= String(period.endDate));
      if (locked) return NextResponse.json({ error: 'Reporting period is locked.' }, { status: 423 });
    }
    const saved = await updateWorkflowStatus(entity, id, input.nextStatus, user, input.comment);
    return NextResponse.json({ record: saved });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: 'Invalid request.', issues: error.issues }, { status: 422 });
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Workflow update failed.' }, { status: 500 });
  }
}
