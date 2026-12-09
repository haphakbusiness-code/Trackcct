import { describe, expect, it } from 'vitest';
import { canCreate, canTransition, isRecordInUserScope } from '@/services/permissions';
import type { SessionUser } from '@/types/domain';

const churchLeader: SessionUser = { id: 'leader', email: 'leader@example.test', displayName: 'Leader', role: 'church_leader', countryCodes: ['KE'], assignedChurchIds: ['church-1'] };

describe('RBAC helpers', () => {
  it('permits only the configured workflow transitions', () => {
    expect(canTransition('field_collector', 'draft', 'submitted')).toBe(true);
    expect(canTransition('country_me_focal', 'submitted', 'country_validated')).toBe(true);
    expect(canTransition('regional_validator', 'country_validated', 'regional_validated')).toBe(true);
    expect(canTransition('field_collector', 'submitted', 'country_validated')).toBe(false);
  });

  it('restricts country leaders to their assigned church and linked records', () => {
    expect(isRecordInUserScope(churchLeader, 'churches', { id: 'church-1', countryCode: 'KE' })).toBe(true);
    expect(isRecordInUserScope(churchLeader, 'churches', { id: 'church-2', countryCode: 'KE' })).toBe(false);
    expect(isRecordInUserScope(churchLeader, 'reachEntries', { id: 'reach-1', countryCode: 'KE', churchId: 'church-1' })).toBe(true);
    expect(isRecordInUserScope(churchLeader, 'reachEntries', { id: 'reach-2', countryCode: 'KE', churchId: 'church-2' })).toBe(false);
  });

  it('limits M&E creation to periods and baselines', () => {
    expect(canCreate('country_me_focal', 'reportingPeriods')).toBe(true);
    expect(canCreate('country_me_focal', 'baselineMetrics')).toBe(true);
    expect(canCreate('country_me_focal', 'churches')).toBe(false);
  });
});
