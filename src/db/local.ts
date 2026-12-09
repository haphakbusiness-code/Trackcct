import Dexie, { type Table } from 'dexie';
import { DEMO_RECORDS } from '@/data/demo';
import type { AuditEntry, EntityType, SyncOperation, TrackRecord } from '@/types/domain';

export interface LocalRecord extends TrackRecord {
  entityType: EntityType;
  ownerUserId?: string;
}

export interface LocalAudit extends AuditEntry {
  syncStatus?: 'pending' | 'synced';
}

class TrackCctDatabase extends Dexie {
  churches!: Table<LocalRecord, string>;
  denominations!: Table<LocalRecord, string>;
  networks!: Table<LocalRecord, string>;
  theologicalOrgs!: Table<LocalRecord, string>;
  trainersFacilitators!: Table<LocalRecord, string>;
  reachEntries!: Table<LocalRecord, string>;
  reportingPeriods!: Table<LocalRecord, string>;
  baselineMetrics!: Table<LocalRecord, string>;
  trainingSessions!: Table<LocalRecord, string>;
  facilitationActivities!: Table<LocalRecord, string>;
  participantGroups!: Table<LocalRecord, string>;
  initiatives!: Table<LocalRecord, string>;
  auditLogs!: Table<LocalAudit, string>;
  outbox!: Table<SyncOperation, string>;

  constructor() {
    super('trackcct-local-v1');
    this.version(1).stores({
      churches: 'id, countryCode, status, reportingDate, syncStatus, ownerUserId',
      denominations: 'id, countryCode, status, reportingDate, syncStatus, ownerUserId',
      networks: 'id, countryCode, status, reportingDate, syncStatus, ownerUserId',
      theologicalOrgs: 'id, countryCode, status, reportingDate, syncStatus, ownerUserId',
      trainersFacilitators: 'id, countryCode, status, reportingDate, syncStatus, ownerUserId',
      reachEntries: 'id, countryCode, status, reportingDate, indicatorType, syncStatus, ownerUserId',
      reportingPeriods: 'id, countryCode, startDate, endDate, isLocked, ownerUserId',
      baselineMetrics: 'id, countryCode, indicatorKey, baselineDate, ownerUserId',
      trainingSessions: 'id, countryCode, status, reportingDate, syncStatus, ownerUserId',
      facilitationActivities: 'id, countryCode, status, reportingDate, syncStatus, ownerUserId',
      participantGroups: 'id, countryCode, status, reportingDate, syncStatus, ownerUserId',
      initiatives: 'id, countryCode, status, reportingDate, syncStatus, ownerUserId',
      auditLogs: 'id, entityType, entityId, countryCode, createdAt, syncStatus',
      outbox: 'operationId, entityType, recordId, createdAt',
    });
  }
}

export const localDb = typeof window !== 'undefined' ? new TrackCctDatabase() : null;

export const getLocalTable = (entityType: EntityType) => {
  if (!localDb) throw new Error('IndexedDB is available only in the browser.');
  return localDb.table(entityType) as Table<LocalRecord, string>;
};

export async function seedLocalDatabase(allowDemo = process.env.NODE_ENV === 'development') {
  if (!localDb || !allowDemo) return;
  const existing = await localDb.churches.count();
  if (existing > 0) return;

  await localDb.transaction('rw', Object.values(localDb.tables), async () => {
    for (const [entityType, records] of Object.entries(DEMO_RECORDS) as [EntityType, TrackRecord[]][]) {
      const table = getLocalTable(entityType);
      await table.bulkPut(records.map((record) => ({ ...record, entityType, syncStatus: record.syncStatus ?? 'synced' })));
    }
    await localDb!.auditLogs.bulkPut([
      { id: 'audit-001', actorId: 'demo-country-me', actorName: 'M&E Desk', action: 'country_validated', entityType: 'churches', entityId: 'church-001', countryCode: 'KE', comment: 'Synthetic demo review completed', createdAt: new Date().toISOString(), syncStatus: 'synced' },
      { id: 'audit-002', actorId: 'demo-field-collector', actorName: 'Sam Demo', action: 'created', entityType: 'reachEntries', entityId: 'reach-001', countryCode: 'KE', createdAt: new Date().toISOString(), syncStatus: 'synced' },
    ]);
  });
}

export async function readAllLocalRecords(): Promise<LocalRecord[]> {
  if (!localDb) return [];
  const buckets = await Promise.all(ENTITY_TYPES_LOCAL.map((entity) => getLocalTable(entity).toArray()));
  return buckets.flat();
}

const ENTITY_TYPES_LOCAL: EntityType[] = [
  'churches', 'denominations', 'networks', 'theologicalOrgs', 'trainersFacilitators', 'reachEntries',
  'reportingPeriods', 'baselineMetrics', 'trainingSessions', 'facilitationActivities', 'participantGroups', 'initiatives',
];

export async function addPendingOperation(operation: SyncOperation) {
  if (!localDb) return;
  await localDb.outbox.put(operation);
}
