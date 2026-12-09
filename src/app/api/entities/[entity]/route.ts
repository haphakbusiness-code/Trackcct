import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionUser } from '@/services/auth-server';
import { canCreate, canEdit, canRead, isRecordInUserScope } from '@/services/permissions';
import { getRecord, getRecords, isEntityType, upsertRecord, VersionConflictError } from '@/services/server-store';
import type { EntityType, TrackRecord } from '@/types/domain';

export const runtime = 'nodejs';
const inputSchema = z.object({ record: z.record(z.string(), z.unknown()) });
const countFields = ['male','female','total','estimatedMembership','directParticipantsCount','widerCommunityBeneficiaries','totalMemberChurches','activeCctChurches','associatedDenominationsCount','activeDenominationsInCct','activeChurchesInCct','annualStudentsCount','cctTrainedStudentsCount','churchesReachedByGraduates','mobilizedChurchesCount','attendanceMale','attendanceFemale'];

function isInScope(countryCode: string, countryCodes: string[]) {
  return countryCodes.includes(countryCode.toUpperCase());
}

function validateCounts(record: TrackRecord) {
  for (const key of countFields) {
    const value = record[key];
    if (value !== undefined && value !== null && (!Number.isInteger(Number(value)) || Number(value) < 0)) return false;
  }
  if ('male' in record && 'female' in record && Number(record.total ?? 0) !== Number(record.male ?? 0) + Number(record.female ?? 0)) return false;
  return true;
}

export async function GET(request: Request, context: { params: Promise<{ entity: string }> }) {
  const { entity } = await context.params;
  if (!isEntityType(entity)) return NextResponse.json({ error: 'Unknown entity.' }, { status: 404 });
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  if (!canRead(user.role, entity)) return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
  const url = new URL(request.url);
  const all = await getRecords(entity);
  const scoped = all.filter((record) => isRecordInUserScope(user, entity, record));
  const status = url.searchParams.get('status');
  const query = (url.searchParams.get('q') ?? '').toLowerCase();
  const records = scoped.filter((record) => (!status || record.status === status) && (!query || JSON.stringify(record).toLowerCase().includes(query)));
  return NextResponse.json({ records });
}

export async function POST(request: Request, context: { params: Promise<{ entity: string }> }) {
  const { entity } = await context.params;
  if (!isEntityType(entity)) return NextResponse.json({ error: 'Unknown entity.' }, { status: 404 });
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  try {
    const body = inputSchema.parse(await request.json());
    const raw = body.record as TrackRecord;
    const id = typeof raw.id === 'string' && raw.id ? raw.id : crypto.randomUUID();
    const existing = await getRecord(entity, id);
    if (existing ? !canEdit(user.role, entity, existing) : !canCreate(user.role, entity)) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }
    if (!isInScope(String(raw.countryCode ?? existing?.countryCode ?? ''), user.countryCodes)) {
      return NextResponse.json({ error: 'Record is outside your assigned country scope.' }, { status: 403 });
    }
    if (existing && existing.status !== raw.status) return NextResponse.json({ error: 'Use the workflow endpoint to change validation status.' }, { status: 422 });
    if (!existing && raw.status && raw.status !== 'draft') return NextResponse.json({ error: 'New records must start as drafts.' }, { status: 422 });
    if (!validateCounts(raw)) return NextResponse.json({ error: 'Counts must be non-negative integers and total must equal male plus female.' }, { status: 422 });
    const record: TrackRecord = {
      ...raw,
      id,
      countryCode: String(raw.countryCode ?? existing?.countryCode).toUpperCase(),
      reportingDate: String(raw.reportingDate ?? new Date().toISOString().slice(0, 10)),
      createdById: existing?.createdById ?? user.id,
      status: ['reportingPeriods', 'baselineMetrics'].includes(entity) ? undefined : existing?.status ?? 'draft',
      version: Number(existing?.version ?? raw.version ?? 0),
    };
    if (!isRecordInUserScope(user, entity, record)) return NextResponse.json({ error: 'Record is outside your assigned entity scope.' }, { status: 403 });
    const periodLocked = entity !== 'reportingPeriods' && (await getRecords('reportingPeriods')).some((period) => period.countryCode === record.countryCode && period.isLocked === true && record.reportingDate && String(record.reportingDate) >= String(period.startDate) && String(record.reportingDate) <= String(period.endDate));
    if (periodLocked) return NextResponse.json({ error: 'The reporting period is locked.' }, { status: 423 });
    const saved = await upsertRecord(entity as EntityType, record, user);
    return NextResponse.json({ record: saved }, { status: existing ? 200 : 201 });
  } catch (error) {
    if (error instanceof VersionConflictError) return NextResponse.json({ error: 'Version conflict.', current: error.current }, { status: 409 });
    if (error instanceof z.ZodError) return NextResponse.json({ error: 'Invalid input.', issues: error.issues }, { status: 422 });
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to save record.' }, { status: 500 });
  }
}
