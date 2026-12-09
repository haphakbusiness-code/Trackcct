export const ROLES = [
  'trainer',
  'facilitator',
  'church_leader',
  'field_collector',
  'country_me_focal',
  'regional_validator',
] as const;

export type Role = (typeof ROLES)[number];
export type Locale = 'fr' | 'en';
export type ValidationStatus =
  | 'draft'
  | 'submitted'
  | 'changes_requested'
  | 'country_validated'
  | 'regional_validated';

export const ENTITY_TYPES = [
  'churches',
  'denominations',
  'networks',
  'theologicalOrgs',
  'trainersFacilitators',
  'reachEntries',
  'reportingPeriods',
  'baselineMetrics',
  'trainingSessions',
  'facilitationActivities',
  'participantGroups',
  'initiatives',
] as const;

export type EntityType = (typeof ENTITY_TYPES)[number];

export interface TrackRecord {
  id: string;
  countryCode: string;
  reportingDate?: string;
  startDate?: string;
  endDate?: string;
  name?: string;
  status?: ValidationStatus;
  createdById?: string;
  validatedByCountryId?: string | null;
  validatedByRegionId?: string | null;
  createdAt?: string;
  updatedAt?: string;
  version?: number;
  deviceId?: string;
  syncStatus?: 'pending' | 'syncing' | 'synced' | 'conflict';
  [key: string]: unknown;
}

export interface SessionUser {
  id: string;
  email: string;
  displayName: string;
  role: Role;
  countryCodes: string[];
  assignedChurchIds?: string[];
  demo?: boolean;
}

export interface AuditEntry {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  entityType: EntityType | 'reportingPeriod';
  entityId: string;
  countryCode?: string;
  comment?: string;
  changedFields?: string[];
  createdAt: string;
}

export interface SyncOperation {
  operationId: string;
  entityType: EntityType;
  recordId: string;
  operation: 'upsert' | 'transition';
  payload: TrackRecord;
  expectedVersion: number;
  createdAt: string;
}

export interface IndicatorSummary {
  key: string;
  total: number;
  male: number;
  female: number;
  label: string;
  provisional?: boolean;
}

export const ENTITY_LABELS: Record<EntityType, { fr: string; en: string }> = {
  churches: { fr: 'Églises', en: 'Churches' },
  denominations: { fr: 'Dénominations', en: 'Denominations' },
  networks: { fr: 'Réseaux d’églises', en: 'Church networks' },
  theologicalOrgs: { fr: 'Organisations théologiques', en: 'Theological organisations' },
  trainersFacilitators: { fr: 'Formateurs & facilitateurs', en: 'Trainers & facilitators' },
  reachEntries: { fr: 'Portée & échantillonnage', en: 'Reach & sampling' },
  reportingPeriods: { fr: 'Périodes de rapport', en: 'Reporting periods' },
  baselineMetrics: { fr: 'Valeurs de référence', en: 'Baseline metrics' },
  trainingSessions: { fr: 'Formations', en: 'Training sessions' },
  facilitationActivities: { fr: 'Activités de facilitation', en: 'Facilitation activities' },
  participantGroups: { fr: 'Groupes', en: 'Groups' },
  initiatives: { fr: 'Initiatives', en: 'Initiatives' },
};

export const ROLE_LABELS: Record<Role, { fr: string; en: string }> = {
  trainer: { fr: 'Formateur', en: 'Trainer' },
  facilitator: { fr: 'Facilitateur', en: 'Facilitator' },
  church_leader: { fr: 'Leader d’église', en: 'Church leader' },
  field_collector: { fr: 'Collecteur terrain', en: 'Field collector' },
  country_me_focal: { fr: 'Point focal M&E pays', en: 'Country M&E focal' },
  regional_validator: { fr: 'Validateur régional', en: 'Regional validator' },
};

export const STATUS_LABELS: Record<ValidationStatus, { fr: string; en: string }> = {
  draft: { fr: 'Brouillon', en: 'Draft' },
  submitted: { fr: 'Soumis', en: 'Submitted' },
  changes_requested: { fr: 'Corrections demandées', en: 'Changes requested' },
  country_validated: { fr: 'Validé au pays', en: 'Country validated' },
  regional_validated: { fr: 'Validé régionalement', en: 'Regionally validated' },
};
