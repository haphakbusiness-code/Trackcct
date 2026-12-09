import type { EntityType, Role, SessionUser, TrackRecord } from '@/types/domain';

const stamp = '2025-11-15T09:00:00.000Z';
const date = '2025-10-31';

export const DEMO_USERS: Record<Role, SessionUser> = {
  trainer: { id: 'demo-trainer', email: 'trainer@demo.trackcct', displayName: 'Aline Demo', role: 'trainer', countryCodes: ['KE'], demo: true },
  facilitator: { id: 'demo-facilitator', email: 'facilitator@demo.trackcct', displayName: 'Patrick Demo', role: 'facilitator', countryCodes: ['KE'], demo: true },
  church_leader: { id: 'demo-church-leader', email: 'church@demo.trackcct', displayName: 'Grace Demo', role: 'church_leader', countryCodes: ['KE'], assignedChurchIds: ['church-001'], demo: true },
  field_collector: { id: 'demo-field-collector', email: 'collector@demo.trackcct', displayName: 'Sam Demo', role: 'field_collector', countryCodes: ['KE'], demo: true },
  country_me_focal: { id: 'demo-country-me', email: 'country.me@demo.trackcct', displayName: 'M&E Desk', role: 'country_me_focal', countryCodes: ['KE'], demo: true },
  regional_validator: { id: 'demo-regional', email: 'regional@demo.trackcct', displayName: 'Regional Review', role: 'regional_validator', countryCodes: ['KE', 'UG'], demo: true },
};

const base = (id: string, countryCode = 'KE', status: TrackRecord['status'] = 'country_validated'): TrackRecord => ({
  id,
  countryCode,
  reportingDate: date,
  status,
  createdById: 'demo-field-collector',
  validatedByCountryId: status === 'country_validated' || status === 'regional_validated' ? 'demo-country-me' : null,
  validatedByRegionId: status === 'regional_validated' ? 'demo-regional' : null,
  createdAt: stamp,
  updatedAt: stamp,
  version: 1,
  deviceId: 'demo-device',
  syncStatus: 'synced',
});

export const DEMO_RECORDS: Record<EntityType, TrackRecord[]> = {
  churches: [
    { ...base('church-001'), name: 'Hope Community Church', province: 'Rift Valley', district: 'Nakuru', communityName: 'Green Valley', locationType: 'rural', estimatedMembership: 240, affiliationType: 'denomination', affiliationNameSnapshot: 'New Life Fellowship', activeWithTfSupport: true, catalysedOrInfluencedByTf: true, ccmpStageReached: 'Act together', yearBeganEngagement: 2021, directParticipantsCount: 86, widerCommunityBeneficiaries: 120, initiativesSummary: 'Kitchen garden and savings group', ccmpStagesAndInitiatives: ['Reflect together', 'Act together'] },
    { ...base('church-002', 'KE', 'submitted'), name: 'Riverside Parish', province: 'Central', district: 'Kiambu', communityName: 'Riverside', locationType: 'urban', estimatedMembership: 410, affiliationType: 'network', affiliationNameSnapshot: 'Community Faith Network', activeWithTfSupport: true, catalysedOrInfluencedByTf: false, ccmpStageReached: 'Plan together', yearBeganEngagement: 2023, directParticipantsCount: 42, widerCommunityBeneficiaries: 68, initiativesSummary: 'Youth-led sanitation campaign', ccmpStagesAndInitiatives: ['Plan together'] },
    { ...base('church-003', 'KE', 'draft'), name: 'Grace Fellowship', province: 'Nyanza', district: 'Kisumu', communityName: 'Lake Ward', locationType: 'rural', estimatedMembership: 165, affiliationType: 'none', activeWithTfSupport: false, catalysedOrInfluencedByTf: true, ccmpStageReached: 'Reflect together', yearBeganEngagement: 2024, directParticipantsCount: 18, widerCommunityBeneficiaries: 25, initiativesSummary: 'Community listening sessions', ccmpStagesAndInitiatives: ['Reflect together'] },
  ],
  denominations: [
    { ...base('denom-001'), name: 'New Life Fellowship', totalMemberChurches: 84, activeCctChurches: 21, fundedByTearfund: true, selfFundedScaling: false, yearBeganEngagement: 2020, trackProjectNumber: 'KE-CCMP-04' },
    { ...base('denom-002', 'KE', 'submitted'), name: 'United Gospel Churches', totalMemberChurches: 45, activeCctChurches: 12, fundedByTearfund: false, selfFundedScaling: true, yearBeganEngagement: 2022, trackProjectNumber: 'KE-CCMP-09' },
  ],
  networks: [
    { ...base('network-001'), name: 'Community Faith Network', associatedDenominationsCount: 3, activeDenominationsInCct: 2, activeChurchesInCct: 37, fundedByTearfund: true, selfFundedScaling: true, yearBeganEngagement: 2021, trackProjectNumber: 'KE-NET-02' },
  ],
  theologicalOrgs: [
    { ...base('tto-001'), name: 'Nakuru School of Ministry', level: 'local_district', region: 'Rift Valley', country: 'Kenya', district: 'Nakuru', locationType: 'urban', annualStudentsCount: 120, cctTrainedStudentsCount: 46, churchesReachedByGraduates: 18, fundedByTearfund: false, selfFundedScaling: true, engagedIntegralMissionOnly: false, teachesCctInCurriculum: true, yearBeganEngagement: 2022 },
  ],
  trainersFacilitators: [
    { ...base('tf-001'), fullName: 'Amina Wanjiku', name: 'Amina Wanjiku', gender: 'female', mobilizedChurchesNames: ['Hope Community Church', 'Grace Fellowship'], mobilizedChurchesCount: 2, affiliatedOrgType: 'denomination', affiliationNameSnapshot: 'New Life Fellowship', roleType: 'master_trainer', activeWithTfSupport: true, catalysedByTf: true, isActiveLast12Months: true, yearBeganEngagement: 2019, otherCps: { ees: true, rps: false, c2r: false }, otherThematicAreas: { sgbv: false, shgs: true, drr: false, other: false } },
    { ...base('tf-002', 'KE', 'submitted'), fullName: 'David Otieno', name: 'David Otieno', gender: 'male', mobilizedChurchesNames: ['Riverside Parish'], mobilizedChurchesCount: 1, affiliatedOrgType: 'network', affiliationNameSnapshot: 'Community Faith Network', roleType: 'facilitator', activeWithTfSupport: true, catalysedByTf: false, isActiveLast12Months: true, yearBeganEngagement: 2022, otherCps: { ees: false, rps: true, c2r: false }, otherThematicAreas: { sgbv: true, shgs: false, drr: false, other: false } },
  ],
  reachEntries: [
    { ...base('reach-001'), name: 'Women’s savings group — direct reach', indicatorType: 'gri2_direct', churchId: 'church-001', churchNameSnapshot: 'Hope Community Church', groupLabel: 'Savings group', initiativeLabel: 'Kitchen garden', male: 12, female: 38, total: 50, grossMale: 12, grossFemale: 38, overlapMale: 0, overlapFemale: 0, deduplicationMethod: 'mutually_exclusive', comments: 'Synthetic training sample' },
    { ...base('reach-002'), name: 'Community action team — direct reach', indicatorType: 'gri2_direct', churchId: 'church-001', churchNameSnapshot: 'Hope Community Church', groupLabel: 'Action team', initiativeLabel: 'Kitchen garden', male: 18, female: 24, total: 42, grossMale: 22, grossFemale: 29, overlapMale: 4, overlapFemale: 5, deduplicationMethod: 'verified_overlap', comments: 'Overlap checked against the previously counted union' },
    { ...base('reach-003'), name: 'Households reached — indirect spread', indicatorType: 'gri3_indirect', churchId: 'church-001', churchNameSnapshot: 'Hope Community Church', groupLabel: 'Neighbourhood households', male: 28, female: 34, total: 62, grossMale: 28, grossFemale: 34, overlapMale: 0, overlapFemale: 0, deduplicationMethod: 'mutually_exclusive' },
    { ...base('reach-004', 'UG', 'regional_validated'), name: 'Community dialogue — direct reach', indicatorType: 'gri2_direct', male: 16, female: 24, total: 40, grossMale: 16, grossFemale: 24, overlapMale: 0, overlapFemale: 0, deduplicationMethod: 'mutually_exclusive', comments: 'Synthetic regional demo record' },
  ],
  reportingPeriods: [
    { id: 'period-2025-ke', countryCode: 'KE', name: '2025 annual report', label: '2025 annual report', startDate: '2025-01-01', endDate: '2025-12-31', isLocked: false, version: 1, syncStatus: 'synced' },
    { id: 'period-2024-ke', countryCode: 'KE', name: '2024 annual report', label: '2024 annual report', startDate: '2024-01-01', endDate: '2024-12-31', isLocked: true, lockedById: 'demo-regional', lockReason: 'Final review complete', version: 1, syncStatus: 'synced' },
  ],
  baselineMetrics: [
    { id: 'baseline-gri1-ke', countryCode: 'KE', name: 'Churches at baseline', indicatorKey: 'gri1', value: 42, unit: 'churches', baselineDate: '2024-01-01', source: 'Synthetic demo baseline', createdById: 'demo-country-me', version: 1, syncStatus: 'synced' },
    { id: 'baseline-gri2-ke', countryCode: 'KE', name: 'Direct reach at baseline', indicatorKey: 'gri2', value: 980, male: 410, female: 570, unit: 'people', baselineDate: '2024-01-01', source: 'Synthetic demo baseline', createdById: 'demo-country-me', version: 1, syncStatus: 'synced' },
    { id: 'baseline-gri3-ke', countryCode: 'KE', name: 'Indirect reach at baseline', indicatorKey: 'gri3', value: 1740, male: 810, female: 930, unit: 'people', baselineDate: '2024-01-01', source: 'Synthetic demo baseline', createdById: 'demo-country-me', version: 1, syncStatus: 'synced' },
    { id: 'baseline-gri4-ke', countryCode: 'KE', name: 'Denominations and networks at baseline', indicatorKey: 'gri4', value: 18, unit: 'entities', baselineDate: '2024-01-01', source: 'Synthetic demo baseline', createdById: 'demo-country-me', version: 1, syncStatus: 'synced' },
    { id: 'baseline-gri5-ke', countryCode: 'KE', name: 'Theological organisations at baseline', indicatorKey: 'gri5', value: 7, unit: 'organisations', baselineDate: '2024-01-01', source: 'Synthetic demo baseline', createdById: 'demo-country-me', version: 1, syncStatus: 'synced' },
  ],
  trainingSessions: [
    { ...base('training-001'), name: 'CCMP foundation workshop', topic: 'CCMP foundation workshop', attendanceMale: 14, attendanceFemale: 22, total: 36, participatingChurchIds: ['church-001', 'church-002'], trainerIds: ['tf-001'], notes: 'Synthetic training record' },
  ],
  facilitationActivities: [
    { ...base('facilitation-001'), name: 'Community reflection circle', churchId: 'church-001', facilitatorId: 'tf-002', activityType: 'community_dialogue', description: 'Listening and reflection exercise', groupIds: ['group-001'], initiativeIds: ['initiative-001'] },
  ],
  participantGroups: [
    { ...base('group-001'), name: 'Women’s savings group', groupType: 'self-help', churchId: 'church-001', initiativeId: 'initiative-001' },
  ],
  initiatives: [
    { ...base('initiative-001'), name: 'Kitchen garden initiative', churchId: 'church-001', description: 'Synthetic community initiative' },
  ],
};

export const createDemoSnapshot = () => ({
  users: Object.values(DEMO_USERS),
  records: Object.fromEntries(Object.entries(DEMO_RECORDS).map(([key, records]) => [key, structuredClone(records)])) as Record<EntityType, TrackRecord[]>,
  auditLogs: [
    { id: 'audit-001', actorId: 'demo-country-me', actorName: 'M&E Desk', action: 'country_validated', entityType: 'churches', entityId: 'church-001', countryCode: 'KE', comment: 'Synthetic demo review completed', createdAt: stamp },
    { id: 'audit-002', actorId: 'demo-field-collector', actorName: 'Sam Demo', action: 'created', entityType: 'reachEntries', entityId: 'reach-001', countryCode: 'KE', createdAt: stamp },
    { id: 'audit-003', actorId: 'demo-regional', actorName: 'Regional Review', action: 'regional_validated', entityType: 'reachEntries', entityId: 'reach-004', countryCode: 'UG', comment: 'Synthetic regional demo record', createdAt: stamp },
  ],
});
