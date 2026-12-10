import { describe, expect, it } from 'vitest';
import { calculateIndicators, deduplicateReach, netReachCount } from '@/services/metrics';
import type { MetricDataset } from '@/services/metrics';

const data: MetricDataset = {
  churches: [
    { id: 'c1', countryCode: 'KE', reportingDate: '2025-06-01', status: 'country_validated' },
    { id: 'c2', countryCode: 'KE', reportingDate: '2025-06-01', status: 'draft' },
    { id: 'c3', countryCode: 'UG', reportingDate: '2025-06-01', status: 'regional_validated' },
  ],
  reachEntries: [
    { id: 'r1', countryCode: 'KE', reportingDate: '2025-06-01', status: 'country_validated', indicatorType: 'gri2_direct', male: 8, female: 12, total: 20 },
    { id: 'r2', countryCode: 'KE', reportingDate: '2025-06-01', status: 'submitted', indicatorType: 'gri2_direct', male: 100, female: 100, total: 200 },
    { id: 'r3', countryCode: 'KE', reportingDate: '2025-06-01', status: 'regional_validated', indicatorType: 'gri3_indirect', male: 10, female: 15, total: 25 },
  ],
};

describe('GRI summary service', () => {
  it('counts only country- and region-validated records by default', () => {
    const summary = calculateIndicators(data, { countryCodes: ['KE'], startDate: '2025-01-01', endDate: '2025-12-31' }, 'en');
    expect(summary.find((item) => item.key === 'gri1')?.total).toBe(1);
    expect(summary.find((item) => item.key === 'gri2')).toMatchObject({ total: 20, male: 8, female: 12 });
    expect(summary.find((item) => item.key === 'gri3')).toMatchObject({ total: 25, male: 10, female: 15 });
  });

  it('respects country and inclusive date filters', () => {
    const summary = calculateIndicators(data, { countryCodes: ['UG'], startDate: '2025-06-01', endDate: '2025-06-01' }, 'fr');
    expect(summary.find((item) => item.key === 'gri1')?.total).toBe(1);
  });

  it('uses a selected preview status filter without including unsynced records', () => {
    const preview = calculateIndicators({ reachEntries: [{ id: 'r1', countryCode: 'KE', reportingDate: '2025-05-01', status: 'draft', syncStatus: 'synced', indicatorType: 'gri2_direct', male: 2, female: 1, total: 3 }] }, { countryCodes: ['KE'], statuses: ['draft'] }, 'en');
    expect(preview.find((item) => item.key === 'gri2')?.total).toBe(3);
    const pending = calculateIndicators({ reachEntries: [{ id: 'r2', countryCode: 'KE', status: 'draft', syncStatus: 'pending', indicatorType: 'gri2_direct', male: 20, female: 20, total: 40 }] }, { countryCodes: ['KE'], statuses: ['draft'] }, 'en');
    expect(pending.find((item) => item.key === 'gri2')?.total).toBe(0);
    const syncing = calculateIndicators({ reachEntries: [{ id: 'r3', countryCode: 'KE', status: 'country_validated', syncStatus: 'syncing', indicatorType: 'gri2_direct', male: 20, female: 20, total: 40 }] }, { countryCodes: ['KE'] }, 'en');
    expect(syncing.find((item) => item.key === 'gri2')?.total).toBe(0);
  });
});

describe('verified reach deduplication', () => {
  it('subtracts a verified overlap once from the gross count', () => {
    expect(deduplicateReach(50, 12)).toBe(38);
  });
  it('does not subtract overlap when groups are declared mutually exclusive', () => {
    expect(netReachCount(22, 4, 'mutually_exclusive')).toBe(22);
    expect(netReachCount(22, 4, 'verified_overlap')).toBe(18);
  });
  it('rejects invalid or larger-than-gross overlaps', () => {
    expect(() => deduplicateReach(10, 11)).toThrow();
    expect(() => deduplicateReach(-1, 0)).toThrow();
  });
});
