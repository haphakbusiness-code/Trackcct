CREATE TYPE "Role" AS ENUM ('trainer', 'facilitator', 'church_leader', 'field_collector', 'country_me_focal', 'regional_validator');
CREATE TYPE "ValidationStatus" AS ENUM ('draft', 'submitted', 'changes_requested', 'country_validated', 'regional_validated');
CREATE TYPE "Gender" AS ENUM ('male', 'female');
CREATE TYPE "LocationType" AS ENUM ('rural', 'urban');
CREATE TYPE "AffiliationType" AS ENUM ('denomination', 'network', 'tto', 'none');
CREATE TYPE "TtoLevel" AS ENUM ('local_district', 'national', 'regional');
CREATE TYPE "ReachIndicator" AS ENUM ('gri2_direct', 'gri3_indirect');

CREATE TABLE "User" (
  "id" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "displayName" TEXT NOT NULL,
  "role" "Role" NOT NULL,
  "passwordHash" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "churchIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

CREATE TABLE "UserCountryScope" (
  "userId" TEXT NOT NULL,
  "countryCode" TEXT NOT NULL,
  CONSTRAINT "UserCountryScope_pkey" PRIMARY KEY ("userId", "countryCode"),
  CONSTRAINT "UserCountryScope_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "UserCountryScope_countryCode_idx" ON "UserCountryScope"("countryCode");

CREATE TABLE "Denomination" (
  "id" TEXT NOT NULL,
  "countryCode" TEXT NOT NULL,
  "reportingDate" DATE NOT NULL,
  "name" TEXT NOT NULL,
  "totalMemberChurches" INTEGER NOT NULL DEFAULT 0,
  "activeCctChurches" INTEGER NOT NULL DEFAULT 0,
  "fundedByTearfund" BOOLEAN NOT NULL DEFAULT false,
  "selfFundedScaling" BOOLEAN NOT NULL DEFAULT false,
  "yearBeganEngagement" INTEGER,
  "trackProjectNumber" TEXT,
  "notes" TEXT,
  "status" "ValidationStatus" NOT NULL DEFAULT 'draft',
  "createdById" TEXT NOT NULL,
  "validatedByCountryId" TEXT,
  "validatedByRegionId" TEXT,
  "version" INTEGER NOT NULL DEFAULT 1,
  "deviceId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Denomination_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Denomination_countryCode_reportingDate_idx" ON "Denomination"("countryCode", "reportingDate");
CREATE INDEX "Denomination_status_idx" ON "Denomination"("status");

CREATE TABLE "ChurchNetwork" (
  "id" TEXT NOT NULL,
  "countryCode" TEXT NOT NULL,
  "reportingDate" DATE NOT NULL,
  "name" TEXT NOT NULL,
  "associatedDenominationsCount" INTEGER NOT NULL DEFAULT 0,
  "activeDenominationsInCct" INTEGER NOT NULL DEFAULT 0,
  "activeChurchesInCct" INTEGER NOT NULL DEFAULT 0,
  "fundedByTearfund" BOOLEAN NOT NULL DEFAULT false,
  "selfFundedScaling" BOOLEAN NOT NULL DEFAULT false,
  "yearBeganEngagement" INTEGER,
  "trackProjectNumber" TEXT,
  "notes" TEXT,
  "status" "ValidationStatus" NOT NULL DEFAULT 'draft',
  "createdById" TEXT NOT NULL,
  "validatedByCountryId" TEXT,
  "validatedByRegionId" TEXT,
  "version" INTEGER NOT NULL DEFAULT 1,
  "deviceId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ChurchNetwork_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ChurchNetwork_countryCode_reportingDate_idx" ON "ChurchNetwork"("countryCode", "reportingDate");
CREATE INDEX "ChurchNetwork_status_idx" ON "ChurchNetwork"("status");

CREATE TABLE "TheologicalOrg" (
  "id" TEXT NOT NULL,
  "countryCode" TEXT NOT NULL,
  "reportingDate" DATE NOT NULL,
  "name" TEXT NOT NULL,
  "level" "TtoLevel" NOT NULL,
  "region" TEXT,
  "country" TEXT,
  "district" TEXT,
  "locationType" "LocationType" NOT NULL,
  "annualStudentsCount" INTEGER NOT NULL DEFAULT 0,
  "cctTrainedStudentsCount" INTEGER NOT NULL DEFAULT 0,
  "churchesReachedByGraduates" INTEGER NOT NULL DEFAULT 0,
  "fundedByTearfund" BOOLEAN NOT NULL DEFAULT false,
  "selfFundedScaling" BOOLEAN NOT NULL DEFAULT false,
  "engagedIntegralMissionOnly" BOOLEAN NOT NULL DEFAULT false,
  "teachesCctInCurriculum" BOOLEAN NOT NULL DEFAULT false,
  "yearBeganEngagement" INTEGER,
  "trackProjectNumber" TEXT,
  "notes" TEXT,
  "status" "ValidationStatus" NOT NULL DEFAULT 'draft',
  "createdById" TEXT NOT NULL,
  "validatedByCountryId" TEXT,
  "validatedByRegionId" TEXT,
  "version" INTEGER NOT NULL DEFAULT 1,
  "deviceId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "TheologicalOrg_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "TheologicalOrg_countryCode_reportingDate_idx" ON "TheologicalOrg"("countryCode", "reportingDate");
CREATE INDEX "TheologicalOrg_status_idx" ON "TheologicalOrg"("status");

CREATE TABLE "Church" (
  "id" TEXT NOT NULL,
  "countryCode" TEXT NOT NULL,
  "reportingDate" DATE NOT NULL,
  "name" TEXT NOT NULL,
  "province" TEXT,
  "district" TEXT,
  "communityName" TEXT,
  "locationType" "LocationType" NOT NULL,
  "estimatedMembership" INTEGER NOT NULL DEFAULT 0,
  "affiliationType" "AffiliationType" NOT NULL DEFAULT 'none',
  "affiliationId" TEXT,
  "affiliationNameSnapshot" TEXT,
  "activeWithTfSupport" BOOLEAN NOT NULL DEFAULT false,
  "catalysedOrInfluencedByTf" BOOLEAN NOT NULL DEFAULT false,
  "ccmpStageReached" TEXT,
  "yearBeganEngagement" INTEGER,
  "directParticipantsCount" INTEGER NOT NULL DEFAULT 0,
  "initiativesSummary" TEXT,
  "widerCommunityBeneficiaries" INTEGER NOT NULL DEFAULT 0,
  "storyOfChangeUrl" TEXT,
  "trackProjectNumber" TEXT,
  "notes" TEXT,
  "ccmpStagesAndInitiatives" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "status" "ValidationStatus" NOT NULL DEFAULT 'draft',
  "createdById" TEXT NOT NULL,
  "validatedByCountryId" TEXT,
  "validatedByRegionId" TEXT,
  "version" INTEGER NOT NULL DEFAULT 1,
  "deviceId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Church_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Church_countryCode_reportingDate_idx" ON "Church"("countryCode", "reportingDate");
CREATE INDEX "Church_status_idx" ON "Church"("status");
CREATE INDEX "Church_affiliationType_affiliationId_idx" ON "Church"("affiliationType", "affiliationId");

CREATE TABLE "TrainerFacilitator" (
  "id" TEXT NOT NULL,
  "countryCode" TEXT NOT NULL,
  "reportingDate" DATE NOT NULL,
  "fullName" TEXT NOT NULL,
  "gender" "Gender" NOT NULL,
  "mobilizedChurchesNames" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "mobilizedChurchesCount" INTEGER NOT NULL DEFAULT 0,
  "affiliatedOrgType" TEXT,
  "affiliationNameSnapshot" TEXT,
  "roleType" TEXT NOT NULL,
  "activeWithTfSupport" BOOLEAN NOT NULL DEFAULT false,
  "catalysedByTf" BOOLEAN NOT NULL DEFAULT false,
  "isActiveLast12Months" BOOLEAN NOT NULL DEFAULT false,
  "yearBeganEngagement" INTEGER,
  "otherCps" JSONB,
  "otherThematicAreas" JSONB,
  "trackProjectNumber" TEXT,
  "notes" TEXT,
  "status" "ValidationStatus" NOT NULL DEFAULT 'draft',
  "createdById" TEXT NOT NULL,
  "validatedByCountryId" TEXT,
  "validatedByRegionId" TEXT,
  "version" INTEGER NOT NULL DEFAULT 1,
  "deviceId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "TrainerFacilitator_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "TrainerFacilitator_countryCode_reportingDate_idx" ON "TrainerFacilitator"("countryCode", "reportingDate");
CREATE INDEX "TrainerFacilitator_status_idx" ON "TrainerFacilitator"("status");

CREATE TABLE "ReachSamplingEntry" (
  "id" TEXT NOT NULL,
  "countryCode" TEXT NOT NULL,
  "reportingDate" DATE NOT NULL,
  "reportingPeriodId" TEXT,
  "indicatorType" "ReachIndicator" NOT NULL,
  "churchId" TEXT,
  "churchNameSnapshot" TEXT,
  "facilitatorId" TEXT,
  "facilitatorSnapshot" TEXT,
  "groupLabel" TEXT,
  "initiativeLabel" TEXT,
  "male" INTEGER NOT NULL DEFAULT 0,
  "female" INTEGER NOT NULL DEFAULT 0,
  "total" INTEGER NOT NULL DEFAULT 0,
  "grossMale" INTEGER,
  "grossFemale" INTEGER,
  "overlapMale" INTEGER NOT NULL DEFAULT 0,
  "overlapFemale" INTEGER NOT NULL DEFAULT 0,
  "deduplicationMethod" TEXT NOT NULL DEFAULT 'mutually_exclusive',
  "comments" TEXT,
  "status" "ValidationStatus" NOT NULL DEFAULT 'draft',
  "createdById" TEXT NOT NULL,
  "validatedByCountryId" TEXT,
  "validatedByRegionId" TEXT,
  "version" INTEGER NOT NULL DEFAULT 1,
  "deviceId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ReachSamplingEntry_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ReachSamplingEntry_countryCode_reportingDate_idx" ON "ReachSamplingEntry"("countryCode", "reportingDate");
CREATE INDEX "ReachSamplingEntry_status_indicatorType_idx" ON "ReachSamplingEntry"("status", "indicatorType");

CREATE TABLE "ReportingPeriod" (
  "id" TEXT NOT NULL,
  "countryCode" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "startDate" DATE NOT NULL,
  "endDate" DATE NOT NULL,
  "isLocked" BOOLEAN NOT NULL DEFAULT false,
  "lockedById" TEXT,
  "lockedAt" TIMESTAMP(3),
  "lockReason" TEXT,
  "version" INTEGER NOT NULL DEFAULT 1,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ReportingPeriod_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ReportingPeriod_countryCode_startDate_endDate_idx" ON "ReportingPeriod"("countryCode", "startDate", "endDate");

CREATE TABLE "BaselineMetric" (
  "id" TEXT NOT NULL,
  "countryCode" TEXT NOT NULL,
  "indicatorKey" TEXT NOT NULL,
  "value" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "male" INTEGER,
  "female" INTEGER,
  "unit" TEXT NOT NULL DEFAULT 'people',
  "baselineDate" DATE NOT NULL,
  "periodLabel" TEXT,
  "source" TEXT,
  "notes" TEXT,
  "createdById" TEXT NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 1,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "BaselineMetric_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "BaselineMetric_countryCode_indicatorKey_baselineDate_idx" ON "BaselineMetric"("countryCode", "indicatorKey", "baselineDate");

CREATE TABLE "TrainingSession" (
  "id" TEXT NOT NULL,
  "countryCode" TEXT NOT NULL,
  "reportingDate" DATE NOT NULL,
  "topic" TEXT NOT NULL,
  "trainerIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "facilitatorIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "participatingChurchIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "attendanceMale" INTEGER NOT NULL DEFAULT 0,
  "attendanceFemale" INTEGER NOT NULL DEFAULT 0,
  "notes" TEXT,
  "status" "ValidationStatus" NOT NULL DEFAULT 'draft',
  "createdById" TEXT NOT NULL,
  "validatedByCountryId" TEXT,
  "validatedByRegionId" TEXT,
  "version" INTEGER NOT NULL DEFAULT 1,
  "deviceId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "TrainingSession_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "TrainingSession_countryCode_reportingDate_idx" ON "TrainingSession"("countryCode", "reportingDate");
CREATE INDEX "TrainingSession_status_idx" ON "TrainingSession"("status");

CREATE TABLE "FacilitationActivity" (
  "id" TEXT NOT NULL,
  "countryCode" TEXT NOT NULL,
  "reportingDate" DATE NOT NULL,
  "churchId" TEXT,
  "facilitatorId" TEXT,
  "activityType" TEXT NOT NULL,
  "description" TEXT,
  "groupIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "initiativeIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "status" "ValidationStatus" NOT NULL DEFAULT 'draft',
  "createdById" TEXT NOT NULL,
  "validatedByCountryId" TEXT,
  "validatedByRegionId" TEXT,
  "version" INTEGER NOT NULL DEFAULT 1,
  "deviceId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "FacilitationActivity_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "FacilitationActivity_countryCode_reportingDate_idx" ON "FacilitationActivity"("countryCode", "reportingDate");
CREATE INDEX "FacilitationActivity_status_idx" ON "FacilitationActivity"("status");

CREATE TABLE "ParticipantGroup" (
  "id" TEXT NOT NULL,
  "countryCode" TEXT NOT NULL,
  "reportingDate" DATE NOT NULL,
  "churchId" TEXT,
  "name" TEXT NOT NULL,
  "groupType" TEXT,
  "initiativeId" TEXT,
  "notes" TEXT,
  "status" "ValidationStatus" NOT NULL DEFAULT 'draft',
  "createdById" TEXT NOT NULL,
  "validatedByCountryId" TEXT,
  "validatedByRegionId" TEXT,
  "version" INTEGER NOT NULL DEFAULT 1,
  "deviceId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ParticipantGroup_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ParticipantGroup_countryCode_reportingDate_idx" ON "ParticipantGroup"("countryCode", "reportingDate");
CREATE INDEX "ParticipantGroup_status_idx" ON "ParticipantGroup"("status");

CREATE TABLE "Initiative" (
  "id" TEXT NOT NULL,
  "countryCode" TEXT NOT NULL,
  "reportingDate" DATE NOT NULL,
  "churchId" TEXT,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "status" "ValidationStatus" NOT NULL DEFAULT 'draft',
  "createdById" TEXT NOT NULL,
  "validatedByCountryId" TEXT,
  "validatedByRegionId" TEXT,
  "version" INTEGER NOT NULL DEFAULT 1,
  "deviceId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Initiative_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Initiative_countryCode_reportingDate_idx" ON "Initiative"("countryCode", "reportingDate");
CREATE INDEX "Initiative_status_idx" ON "Initiative"("status");

CREATE TABLE "AuditLog" (
  "id" TEXT NOT NULL,
  "actorId" TEXT NOT NULL,
  "actorName" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "entityType" TEXT NOT NULL,
  "entityId" TEXT NOT NULL,
  "countryCode" TEXT,
  "comment" TEXT,
  "changedFields" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AuditLog_entityType_entityId_createdAt_idx" ON "AuditLog"("entityType", "entityId", "createdAt");
CREATE INDEX "AuditLog_countryCode_createdAt_idx" ON "AuditLog"("countryCode", "createdAt");
