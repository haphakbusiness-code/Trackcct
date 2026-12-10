import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionUser } from '@/services/auth-server';
import { canCreate, canEdit, canTransition, isRecordInUserScope } from '@/services/permissions';
import { getRecord, getRecords, isEntityType, updateWorkflowStatus, upsertRecord, VersionConflictError } from '@/services/server-store';
import type { EntityType, TrackRecord } from '@/types/domain';

export const runtime = 'nodejs';
const operationSchema = z.object({
  operationId: z.string().min(1),
  entityType: z.string(),
  recordId: z.string().min(1),
  operation: z.enum(['upsert', 'transition']),
  expectedVersion: z.number().int().nonnegative(),
  payload: z.record(z.string(), z.unknown()),
  createdAt: z.string().optional(),
});
const bodySchema = z.object({ operations: z.array(operationSchema).max(100) });

async function isLocked(record: TrackRecord) {
  if (!record.reportingDate) return false;
  const periods = await getRecords('reportingPeriods');
  return periods.some((period) => period.countryCode === record.countryCode && period.isLocked === true && String(record.reportingDate) >= String(period.startDate) && String(record.reportingDate) <= String(period.endDate));
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  try {
    const input = bodySchema.parse(await request.json());
    const results: Array<{ operationId: string; ok: boolean; record?: TrackRecord; error?: string; current?: TrackRecord }> = [];
    for (const operation of input.operations) {
      const operationId = operation.operationId;
      if (!isEntityType(operation.entityType)) {
        results.push({ operationId, ok: false, error: 'Unknown entity.' });
        continue;
      }
      const entityType = operation.entityType as EntityType;
      const payload = operation.payload as TrackRecord;
      const current = await getRecord(entityType, operation.recordId);
      const countryCode = String(payload.countryCode ?? current?.countryCode ?? '').toUpperCase();
      if (!isRecordInUserScope(user, entityType, { ...payload, id: operation.recordId, countryCode })) {
        results.push({ operationId, ok: false, error: 'Outside assigned country scope.' });
        continue;
      }
      if (await isLocked({ ...payload, countryCode })) {
        results.push({ operationId, ok: false, error: 'Reporting period is locked.' });
        continue;
      }
      if (operation.operation === 'transition') {
        const nextStatus = payload.status;
        const comment = typeof payload.comment === 'string' ? payload.comment : '';
        if (!current || !nextStatus || !canTransition(user.role, current.status, nextStatus)) {
          results.push({ operationId, ok: false, error: 'Transition is not permitted.' });
          continue;
        }
        if (Number(current.version ?? 1) !== operation.expectedVersion) {
          results.push({ operationId, ok: false, error: 'Version conflict.', current });
          continue;
        }
        if (nextStatus === 'changes_requested' && !comment.trim()) {
          results.push({ operationId, ok: false, error: 'A comment is required.' });
          continue;
        }
        const saved = await updateWorkflowStatus(entityType, operation.recordId, nextStatus, user, comment);
        results.push({ operationId, ok: Boolean(saved), record: saved ?? undefined, error: saved ? undefined : 'Record not found.' });
        continue;
      }
      if (current ? !canEdit(user.role, entityType, current) : !canCreate(user.role, entityType)) {
        results.push({ operationId, ok: false, error: 'Role cannot write this entity.' });
        continue;
      }
      if (current && current.status !== payload.status) {
        results.push({ operationId, ok: false, error: 'Change validation status through a workflow operation.' });
        continue;
      }
      const record: TrackRecord = {
        ...payload,
        id: operation.recordId,
        countryCode,
        status: ['reportingPeriods', 'baselineMetrics'].includes(entityType) ? undefined : current?.status ?? 'draft',
        version: operation.expectedVersion,
        createdById: current?.createdById ?? user.id,
      };
      try {
        const saved = await upsertRecord(entityType, record, user);
        results.push({ operationId, ok: true, record: saved });
      } catch (error) {
        if (error instanceof VersionConflictError) results.push({ operationId, ok: false, error: 'Version conflict.', current: error.current });
        else results.push({ operationId, ok: false, error: error instanceof Error ? error.message : 'Unable to sync.' });
      }
    }
    return NextResponse.json({ results });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: 'Invalid sync payload.', issues: error.issues }, { status: 422 });
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Sync failed.' }, { status: 400 });
  }
}
