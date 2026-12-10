import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { DEMO_RECORDS, DEMO_USERS } from '../src/data/demo';
import type { EntityType, TrackRecord } from '../src/types/domain';

const prisma = new PrismaClient({ adapter: new PrismaPg(process.env.DATABASE_URL ?? 'postgresql://trackcct:trackcct@localhost:5432/trackcct?schema=public') });
const modelNames: Record<EntityType, string> = {
  churches: 'church', denominations: 'denomination', networks: 'churchNetwork', theologicalOrgs: 'theologicalOrg',
  trainersFacilitators: 'trainerFacilitator', reachEntries: 'reachSamplingEntry', reportingPeriods: 'reportingPeriod',
  baselineMetrics: 'baselineMetric', trainingSessions: 'trainingSession', facilitationActivities: 'facilitationActivity',
  participantGroups: 'participantGroup', initiatives: 'initiative',
};

const fields: Record<EntityType, string[]> = {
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

function toPrismaData(entity: EntityType, record: TrackRecord) {
  const value: Record<string, unknown> = {};
  for (const field of fields[entity]) if (record[field] !== undefined) value[field] = record[field];
  const dateFields = entity === 'reportingPeriods' ? ['startDate','endDate','lockedAt','createdAt','updatedAt'] : entity === 'baselineMetrics' ? ['baselineDate','createdAt','updatedAt'] : ['reportingDate','createdAt','updatedAt'];
  for (const field of dateFields) {
    if (typeof value[field] === 'string') {
      const date = String(value[field]);
      value[field] = new Date(date.length === 10 ? `${date}T00:00:00.000Z` : date);
    }
  }
  if (entity === 'reachEntries') value.total = Number(record.male ?? 0) + Number(record.female ?? 0);
  return value;
}

async function main() {
  if (process.env.NODE_ENV === 'production') throw new Error('Refusing to create development demo accounts in production.');
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required to seed PostgreSQL.');

  for (const user of Object.values(DEMO_USERS)) {
    await prisma.user.upsert({
      where: { email: user.email },
      create: { id: user.id, email: user.email, displayName: user.displayName, role: user.role, churchIds: user.assignedChurchIds ?? [], scopes: { create: user.countryCodes.map((countryCode) => ({ countryCode })) } },
      update: { displayName: user.displayName, role: user.role, isActive: true, churchIds: user.assignedChurchIds ?? [] },
    });
  }

  for (const entity of Object.keys(DEMO_RECORDS) as EntityType[]) {
    const delegate = (prisma as unknown as Record<string, { upsert: (args: unknown) => Promise<unknown> }>)[modelNames[entity]];
    for (const record of DEMO_RECORDS[entity]) {
      const data = toPrismaData(entity, record);
      await delegate.upsert({ where: { id: record.id }, create: data, update: { ...data, createdAt: undefined } });
    }
  }
  console.info('Synthetic TrackCCT demo records seeded. Do not use them as real programme data.');
}

main().catch((error) => {
  console.error('Seed failed:', error);
  process.exitCode = 1;
}).finally(async () => prisma.$disconnect());
