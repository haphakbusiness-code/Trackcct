import 'server-only';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { createDemoSnapshot, DEMO_USERS } from '@/data/demo';
import { ENTITY_TYPES, type AuditEntry, type EntityType, type Role, type SessionUser, type TrackRecord } from '@/types/domain';

interface StoredUser extends SessionUser {
  passwordHash?: string | null;
  isActive?: boolean;
}

interface DevState {
  users: StoredUser[];
  records: Record<EntityType, TrackRecord[]>;
  auditLogs: AuditEntry[];
}

const modelNames: Record<EntityType, string> = {
  churches: 'church',
  denominations: 'denomination',
  networks: 'churchNetwork',
  theologicalOrgs: 'theologicalOrg',
  trainersFacilitators: 'trainerFacilitator',
  reachEntries: 'reachSamplingEntry',
  reportingPeriods: 'reportingPeriod',
  baselineMetrics: 'baselineMetric',
  trainingSessions: 'trainingSession',
  facilitationActivities: 'facilitationActivity',
  participantGroups: 'participantGroup',
  initiatives: 'initiative',
};

const prismaFields: Record<EntityType, string[]> = {
  churches: ['id','countryCode','reportingDate','name','province','district','communityName','locationType','estimatedMembership','affiliationType','affiliationId','affiliationNameSnapshot','activeWithTfSupport','catalysedOrInfluencedByTf','ccmpStageReached','yearBeganEngagement','directParticipantsCount','initiativesSummary','widerCommunityBeneficiaries','storyOfChangeUrl','trackProjectNumber','notes','ccmpStagesAndInitiatives','status','createdById','validatedByCountryId','validatedByRegionId','version','deviceId','createdAt','updatedAt'],
  denominations: ['id','countryCode','reportingDate','name','totalMemberChurches','activeCctChurches','fundedByTearfund','selfFundedScaling','yearBeganEngagement','trackProjectNumber','notes','status','createdById','validatedByCountryId','validatedByRegionId','version','deviceId','createdAt','updatedAt'],
  networks: ['id','countryCode','reportingDate','name','associatedDenominationsCount','activeDenominationsInCct','activeChurchesInCct','fundedByTearfund','selfFundedScaling','yearBeganEngagement','trackProjectNumber','notes','status','createdById','validatedByCountryId','validatedByRegionId','version','deviceId','createdAt','updatedAt'],
  theologicalOrgs: ['id','countryCode','reportingDate','name','level','region','country','district','locationType','annualStudentsCount','cctTrainedStudentsCount','churchesReachedByGraduates','fundedByTearfund','selfFundedScaling','engagedIntegralMissionOnly','teachesCctInCurriculum','yearBeganEngagement','trackProjectNumber','notes','status','createdById','validatedByCountryId','validatedByRegionId','version','deviceId','createdAt','updatedAt'],
  trainersFacilitators: ['id','countryCode','reportingDate','fullName','gender','mobilizedChurchesNames','mobilizedChurchesCount','affiliatedOrgType','affiliationNameSnapshot','roleType','activeWithTfSupport','catalysedByTf','isActiveLast12Months','yearBeganEngagement','otherCps','otherThematicAreas','trackProjectNumber','notes','status','createdById','validatedByCountryId','validatedByRegionId','version','deviceId','createdAt','updatedAt'],
  reachEntries: ['id','countryCode','reportingDate','reportingPeriodId','indicatorType','churchId','churchNameSnapshot','facilitatorId','facilitatorSnapshot','groupLabel','initiativeLabel','male','female','total','grossMale','grossFemale','overlapMale','overlapFemale','deduplicationMethod','comments','status','createdById','validatedByCountryId','validatedByRegionId','version','deviceId','createdAt','updatedAt'],
  reportingPeriods: ['id','countryCode','label','startDate','endDate','isLocked','lockedById','lockedAt','lockReason','version','createdAt','updatedAt'],
  baselineMetrics: ['id','countryCode','indicatorKey','value','male','female','unit','baselineDate','periodLabel','source','notes','createdById','version','createdAt','updatedAt'],
  trainingSessions: ['id','countryCode','reportingDate','topic','trainerIds','facilitatorIds','participatingChurchIds','attendanceMale','attendanceFemale','notes','status','createdById','validatedByCountryId','validatedByRegionId','version','deviceId','createdAt','updatedAt'],
  facilitationActivities: ['id','countryCode','reportingDate','churchId','facilitatorId','activityType','description','groupIds','initiativeIds','status','createdById','validatedByCountryId','validatedByRegionId','version','deviceId','createdAt','updatedAt'],
  participantGroups: ['id','countryCode','reportingDate','name','churchId','groupType','initiativeId','notes','status','createdById','validatedByCountryId','validatedByRegionId','version','deviceId','createdAt','updatedAt'],
  initiatives: ['id','countryCode','reportingDate','name','churchId','description','status','createdById','validatedByCountryId','validatedByRegionId','version','deviceId','createdAt','updatedAt'],
};

const prismaGlobal = globalThis as typeof globalThis & { trackPrisma?: PrismaClient };

function getPrisma() {
  if (!prismaGlobal.trackPrisma) prismaGlobal.trackPrisma = new PrismaClient({ adapter: new PrismaPg(process.env.DATABASE_URL!) });
  return prismaGlobal.trackPrisma;
}

const devStorePath = path.join(process.cwd(), '.data', 'trackcct-dev-store.json');
let statePromise: Promise<DevState> | null = null;
let writeQueue: Promise<unknown> = Promise.resolve();
const hasDatabaseUrl = () => Boolean(process.env.DATABASE_URL);

function makeInitialState(): DevState {
  const initial = createDemoSnapshot();
  return { users: initial.users as StoredUser[], records: initial.records, auditLogs: initial.auditLogs as AuditEntry[] };
}

async function persistState(state: DevState) {
  await mkdir(path.dirname(devStorePath), { recursive: true });
  const temporary = `${devStorePath}.tmp`;
  await writeFile(temporary, JSON.stringify(state, null, 2), 'utf8');
  await rename(temporary, devStorePath);
}

async function getState(): Promise<DevState> {
  if (process.env.NODE_ENV === 'production' && !hasDatabaseUrl()) {
    throw new Error('DATABASE_URL is required in production.');
  }
  if (!statePromise) {
    statePromise = (async () => {
      try {
        const raw = await readFile(devStorePath, 'utf8');
        return JSON.parse(raw) as DevState;
      } catch {
        const state = makeInitialState();
        if (process.env.NODE_ENV !== 'production') await persistState(state);
        return state;
      }
    })();
  }
  return statePromise;
}

async function mutateState<T>(change: (state: DevState) => T | Promise<T>): Promise<T> {
  let resolveResult!: (value: T) => void;
  let rejectResult!: (reason?: unknown) => void;
  const result = new Promise<T>((resolve, reject) => { resolveResult = resolve; rejectResult = reject; });
  writeQueue = writeQueue.then(async () => {
    try {
      const state = await getState();
      const value = await change(state);
      await persistState(state);
      resolveResult(value);
    } catch (error) {
      rejectResult(error);
    }
  });
  await result;
  return result;
}

function prismaDelegate(entityType: EntityType) {
  const delegateName = modelNames[entityType];
  return (getPrisma() as unknown as Record<string, { findMany: (args?: unknown) => Promise<unknown[]>; findUnique: (args: unknown) => Promise<unknown>; upsert: (args: unknown) => Promise<unknown> }>)[delegateName];
}

function prismaDateFields(entityType: EntityType) {
  if (entityType === 'reportingPeriods') return ['startDate', 'endDate', 'lockedAt', 'createdAt', 'updatedAt'];
  if (entityType === 'baselineMetrics') return ['baselineDate', 'createdAt', 'updatedAt'];
  return ['reportingDate', 'createdAt', 'updatedAt'];
}

function toPrismaData(entityType: EntityType, record: TrackRecord) {
  const allowed = prismaFields[entityType];
  const data: Record<string, unknown> = {};
  for (const field of allowed) {
    const value = record[field];
    if (value !== undefined) data[field] = value;
  }
  for (const field of prismaDateFields(entityType)) {
    const value = data[field];
    if (typeof value === 'string' && value) data[field] = new Date(value.length === 10 ? `${value}T00:00:00.000Z` : value);
  }
  if (entityType === 'reachEntries' && data.total === undefined) data.total = Number(record.male ?? 0) + Number(record.female ?? 0);
  return data;
}

function fromPrismaRow(row: unknown): TrackRecord {
  const source = row as Record<string, unknown>;
  const result: Record<string, unknown> = { ...source };
  for (const [key, value] of Object.entries(result)) {
    if (value instanceof Date) result[key] = key.endsWith('Date') || key === 'startDate' || key === 'endDate' ? value.toISOString().slice(0, 10) : value.toISOString();
  }
  return result as TrackRecord;
}

export async function getRecords(entityType: EntityType): Promise<TrackRecord[]> {
  if (hasDatabaseUrl()) {
    const rows = await prismaDelegate(entityType).findMany({ orderBy: { updatedAt: 'desc' } });
    return rows.map(fromPrismaRow);
  }
  const state = await getState();
  return structuredClone(state.records[entityType] ?? []);
}

export async function getRecord(entityType: EntityType, id: string): Promise<TrackRecord | null> {
  if (hasDatabaseUrl()) {
    const row = await prismaDelegate(entityType).findUnique({ where: { id } });
    return row ? fromPrismaRow(row) : null;
  }
  const state = await getState();
  return structuredClone(state.records[entityType]?.find((record) => record.id === id) ?? null);
}

export class VersionConflictError extends Error {
  constructor(public current: TrackRecord) { super('Record version conflict'); }
}

export async function upsertRecord(entityType: EntityType, record: TrackRecord, actor: SessionUser): Promise<TrackRecord> {
  const existing = await getRecord(entityType, record.id);
  const expected = Number(record.version ?? 0);
  if (existing && expected !== Number(existing.version ?? 1)) throw new VersionConflictError(existing);
  if (!existing && expected > 0) throw new VersionConflictError({ ...record, version: 0 });
  const now = new Date().toISOString();
  const next: TrackRecord = {
    ...record,
    createdById: existing?.createdById ?? actor.id,
    version: (existing?.version ?? 0) + 1,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    deviceId: typeof record.deviceId === 'string' ? record.deviceId : undefined,
  };
  if (entityType === 'reachEntries') {
    next.male = Math.max(0, Number(next.male ?? 0));
    next.female = Math.max(0, Number(next.female ?? 0));
    next.total = Number(next.male) + Number(next.female);
  }
  if (hasDatabaseUrl()) {
    const data = toPrismaData(entityType, next);
    const result = await prismaDelegate(entityType).upsert({ where: { id: record.id }, create: data, update: { ...data, createdAt: undefined } });
    const saved = fromPrismaRow(result);
    await appendAudit({
      id: crypto.randomUUID(), actorId: actor.id, actorName: actor.displayName,
      action: existing ? 'updated' : 'created', entityType, entityId: record.id,
      countryCode: record.countryCode, createdAt: now,
    });
    return saved;
  }
  await mutateState((state) => {
    const list = state.records[entityType];
    const index = list.findIndex((item) => item.id === record.id);
    if (index >= 0) list[index] = next;
    else list.unshift(next);
    state.auditLogs.unshift({
      id: crypto.randomUUID(), actorId: actor.id, actorName: actor.displayName,
      action: existing ? 'updated' : 'created', entityType, entityId: record.id,
      countryCode: record.countryCode, createdAt: now,
    });
  });
  return next;
}

export async function updateWorkflowStatus(entityType: EntityType, id: string, status: string, actor: SessionUser, comment?: string) {
  const current = await getRecord(entityType, id);
  if (!current) return null;
  const now = new Date().toISOString();
  const next: TrackRecord = {
    ...current,
    status: status as TrackRecord['status'],
    version: Number(current.version ?? 1) + 1,
    updatedAt: now,
    ...(status === 'country_validated' ? { validatedByCountryId: actor.id } : {}),
    ...(status === 'regional_validated' ? { validatedByRegionId: actor.id } : {}),
  };
  if (hasDatabaseUrl()) {
    const data = toPrismaData(entityType, next);
    const result = await prismaDelegate(entityType).upsert({ where: { id }, create: data, update: { ...data, createdAt: undefined } });
    await appendAudit({ id: crypto.randomUUID(), actorId: actor.id, actorName: actor.displayName, action: status, entityType, entityId: id, countryCode: current.countryCode, comment, createdAt: now });
    return fromPrismaRow(result);
  }
  await mutateState((state) => {
    const list = state.records[entityType];
    const index = list.findIndex((item) => item.id === id);
    if (index >= 0) list[index] = next;
    state.auditLogs.unshift({ id: crypto.randomUUID(), actorId: actor.id, actorName: actor.displayName, action: status, entityType, entityId: id, countryCode: current.countryCode, comment, createdAt: now });
  });
  return next;
}

export async function appendAudit(entry: AuditEntry) {
  if (hasDatabaseUrl()) {
    await getPrisma().auditLog.create({
      data: {
        ...entry,
        changedFields: entry.changedFields ?? undefined,
        createdAt: new Date(entry.createdAt),
      },
    });
    return;
  }
  await mutateState((state) => { state.auditLogs.unshift(entry); });
}

export async function getAuditLogs(countryCodes?: string[]) {
  if (hasDatabaseUrl()) {
    const rows = await getPrisma().auditLog.findMany({
      where: countryCodes?.length ? { countryCode: { in: countryCodes } } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 250,
    }) as Array<Record<string, unknown> & { createdAt: Date }>;
    return rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() })) as unknown as AuditEntry[];
  }
  const state = await getState();
  return state.auditLogs.filter((log) => !countryCodes?.length || !log.countryCode || countryCodes.includes(log.countryCode)).slice(0, 250);
}

export async function getDemoUser(role: Role): Promise<SessionUser | null> {
  if (hasDatabaseUrl()) {
    const user = await getPrisma().user.findFirst({ where: { email: DEMO_USERS[role].email, isActive: true }, include: { scopes: true } });
    if (!user) return null;
    return { id: user.id, email: user.email, displayName: user.displayName, role: user.role as Role, countryCodes: (user.scopes as Array<{ countryCode: string }>).map((scope) => scope.countryCode), assignedChurchIds: user.churchIds, demo: true };
  }
  const state = await getState();
  return state.users.find((user) => user.role === role && user.isActive !== false) ?? null;
}

export async function getUserById(id: string): Promise<SessionUser | null> {
  if (hasDatabaseUrl()) {
    const user = await getPrisma().user.findUnique({ where: { id }, include: { scopes: true } });
    if (!user || !user.isActive) return null;
    return { id: user.id, email: user.email, displayName: user.displayName, role: user.role as Role, countryCodes: (user.scopes as Array<{ countryCode: string }>).map((scope) => scope.countryCode), assignedChurchIds: user.churchIds };
  }
  const state = await getState();
  const user = state.users.find((item) => item.id === id && item.isActive !== false);
  if (!user) return null;
  return { id: user.id, email: user.email, displayName: user.displayName, role: user.role, countryCodes: user.countryCodes, assignedChurchIds: user.assignedChurchIds, demo: user.demo };
}

export async function getUserByEmail(email: string) {
  if (hasDatabaseUrl()) {
    const user = await getPrisma().user.findUnique({ where: { email: email.toLowerCase() }, include: { scopes: true } });
    if (!user || !user.isActive) return null;
    return { id: user.id, email: user.email, displayName: user.displayName, role: user.role as Role, countryCodes: (user.scopes as Array<{ countryCode: string }>).map((scope) => scope.countryCode), assignedChurchIds: user.churchIds, passwordHash: user.passwordHash };
  }
  const state = await getState();
  const user = state.users.find((item) => item.email.toLowerCase() === email.toLowerCase() && item.isActive !== false);
  return user ?? null;
}

export async function createProductionUser(input: { id?: string; email: string; displayName: string; role: Role; passwordHash: string; countryCodes: string[] }) {
  if (!hasDatabaseUrl()) throw new Error('A PostgreSQL DATABASE_URL is required to create a production user.');
  return getPrisma().user.create({
    data: {
      ...(input.id ? { id: input.id } : {}),
      email: input.email.toLowerCase(), displayName: input.displayName, role: input.role, passwordHash: input.passwordHash,
      scopes: { create: [...new Set(input.countryCodes)].map((countryCode) => ({ countryCode: countryCode.toUpperCase() })) },
    },
  });
}

export type StorageHealth = 'postgres' | 'development-json' | 'unavailable';

export async function checkStorage(): Promise<StorageHealth> {
  if (!hasDatabaseUrl()) return process.env.NODE_ENV === 'production' ? 'unavailable' : 'development-json';
  await getPrisma().$queryRaw`SELECT 1`;
  return 'postgres';
}

export function isEntityType(value: string): value is EntityType {
  return (ENTITY_TYPES as readonly string[]).includes(value);
}
