import type { EntityType, Role, SessionUser, TrackRecord } from '@/types/domain';

const READ_ALL: Role[] = ['country_me_focal', 'regional_validator'];

export function isRecordInUserScope(user: SessionUser, entityType: EntityType, record: TrackRecord) {
  if (!user.countryCodes.includes(String(record.countryCode ?? '').toUpperCase())) return false;
  if (user.role !== 'church_leader') return true;
  const assigned = user.assignedChurchIds ?? [];
  if (entityType === 'churches') return assigned.includes(record.id);
  if (['reachEntries', 'initiatives', 'participantGroups', 'facilitationActivities'].includes(entityType)) return assigned.includes(String(record.churchId ?? ''));
  return false;
}

export function canRead(role: Role, entityType: EntityType) {
  if (READ_ALL.includes(role)) return true;
  if (role === 'church_leader') return entityType === 'churches' || entityType === 'reachEntries' || entityType === 'initiatives' || entityType === 'participantGroups';
  if (role === 'trainer') return ['trainersFacilitators', 'trainingSessions', 'churches', 'facilitationActivities', 'denominations', 'networks', 'theologicalOrgs'].includes(entityType);
  if (role === 'facilitator') return ['churches', 'reachEntries', 'facilitationActivities', 'participantGroups', 'initiatives', 'trainersFacilitators'].includes(entityType);
  return true;
}

export function canCreate(role: Role, entityType: EntityType) {
  if (role === 'regional_validator') return false;
  if (role === 'country_me_focal') return entityType === 'reportingPeriods' || entityType === 'baselineMetrics';
  if (role === 'church_leader') return ['reachEntries', 'initiatives', 'participantGroups'].includes(entityType);
  if (role === 'trainer') return ['trainersFacilitators', 'trainingSessions', 'churches', 'facilitationActivities'].includes(entityType);
  if (role === 'facilitator') return ['reachEntries', 'facilitationActivities', 'participantGroups', 'initiatives'].includes(entityType);
  if (role === 'field_collector') return !['reportingPeriods', 'baselineMetrics'].includes(entityType);
  return false;
}

export function canEdit(role: Role, entityType: EntityType, record: TrackRecord) {
  if (record.status === 'regional_validated') return false;
  if (role === 'regional_validator') return false;
  if (role === 'country_me_focal') return ['reportingPeriods', 'baselineMetrics'].includes(entityType) || Boolean(record.status);
  if (role === 'church_leader') return entityType === 'churches' || entityType === 'reachEntries' || entityType === 'initiatives' || entityType === 'participantGroups';
  if (role === 'trainer') return ['trainersFacilitators', 'trainingSessions', 'churches', 'facilitationActivities'].includes(entityType);
  if (role === 'facilitator') return ['reachEntries', 'facilitationActivities', 'participantGroups', 'initiatives'].includes(entityType);
  return true;
}

export function canTransition(role: Role, status: TrackRecord['status'], nextStatus: TrackRecord['status']) {
  if (!status || !nextStatus) return false;
  if ((status === 'draft' || status === 'changes_requested') && nextStatus === 'submitted') {
    return ['trainer', 'facilitator', 'church_leader', 'field_collector'].includes(role);
  }
  if (status === 'submitted' && (nextStatus === 'country_validated' || nextStatus === 'changes_requested')) return role === 'country_me_focal';
  if (status === 'country_validated' && nextStatus === 'regional_validated') return role === 'regional_validator';
  if (status === 'country_validated' && nextStatus === 'changes_requested') return role === 'regional_validator';
  return false;
}

export function canExport(role: Role) {
  return role === 'country_me_focal' || role === 'regional_validator';
}
