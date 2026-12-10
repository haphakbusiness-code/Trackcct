import type { EntityType, IndicatorSummary, TrackRecord, ValidationStatus } from '@/types/domain';

export type MetricDataset = Partial<Record<EntityType, TrackRecord[]>>;

export interface MetricFilter {
  countryCodes?: string[];
  startDate?: string;
  endDate?: string;
  statuses?: ValidationStatus[];
  includeLivePreview?: boolean;
}

const OFFICIAL_STATUSES: ValidationStatus[] = ['country_validated', 'regional_validated'];

function inWindow(record: TrackRecord, filter: MetricFilter) {
  const date = String(record.reportingDate ?? '');
  if (!date) return true;
  if (filter.startDate && date < filter.startDate) return false;
  if (filter.endDate && date > filter.endDate) return false;
  return true;
}

function eligible(records: TrackRecord[], filter: MetricFilter) {
  const statuses = filter.statuses?.length ? filter.statuses : OFFICIAL_STATUSES;
  return records.filter((record) => {
    const scopeMatch = !filter.countryCodes?.length || filter.countryCodes.includes(record.countryCode);
    const statusMatch = Boolean(record.status && statuses.includes(record.status as ValidationStatus));
    const syncedOrServer = record.syncStatus !== 'pending' && record.syncStatus !== 'syncing' && record.syncStatus !== 'conflict';
    return scopeMatch && statusMatch && syncedOrServer && inWindow(record, filter);
  });
}

const count = (records: TrackRecord[], key: string) => records.reduce((sum, row) => sum + (Number(row[key]) || 0), 0);

export function calculateIndicators(data: MetricDataset, filter: MetricFilter, locale: 'fr' | 'en' = 'fr'): IndicatorSummary[] {
  const churches = eligible(data.churches ?? [], filter);
  const reach = eligible(data.reachEntries ?? [], filter);
  const denominations = eligible(data.denominations ?? [], filter);
  const networks = eligible(data.networks ?? [], filter);
  const ttos = eligible(data.theologicalOrgs ?? [], filter);
  const direct = reach.filter((record) => record.indicatorType === 'gri2_direct');
  const indirect = reach.filter((record) => record.indicatorType === 'gri3_indirect');
  const provisional = true;

  return [
    { key: 'gri1', label: locale === 'fr' ? 'Églises impliquées' : 'Churches engaged', total: churches.length, male: 0, female: 0, provisional },
    { key: 'gri2', label: locale === 'fr' ? 'Portée directe' : 'Direct reach', total: count(direct, 'total'), male: count(direct, 'male'), female: count(direct, 'female') },
    { key: 'gri3', label: locale === 'fr' ? 'Diffusion indirecte' : 'Indirect spread', total: count(indirect, 'total'), male: count(indirect, 'male'), female: count(indirect, 'female') },
    { key: 'gri4', label: locale === 'fr' ? 'Dénominations & réseaux' : 'Denominations & networks', total: denominations.length + networks.length, male: 0, female: 0, provisional },
    { key: 'gri5', label: locale === 'fr' ? 'Organisations théologiques' : 'Theological organisations', total: ttos.length, male: 0, female: 0, provisional },
  ];
}

export function isOfficialStatus(status: TrackRecord['status']) {
  return status === 'country_validated' || status === 'regional_validated';
}

export function deduplicateReach(gross: number, verifiedOverlap: number) {
  if (!Number.isInteger(gross) || !Number.isInteger(verifiedOverlap) || gross < 0 || verifiedOverlap < 0) {
    throw new Error('Counts must be non-negative whole numbers.');
  }
  if (verifiedOverlap > gross) throw new Error('Verified overlap cannot be greater than the gross count.');
  return gross - verifiedOverlap;
}

export type ReachDeduplicationMethod = 'mutually_exclusive' | 'verified_overlap';

export function netReachCount(gross: number, overlap: number, method: ReachDeduplicationMethod) {
  return deduplicateReach(gross, method === 'verified_overlap' ? overlap : 0);
}
