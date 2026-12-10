'use client';

import {
  Activity, ArrowUpRight, BadgeCheck, BarChart3, BookOpen,
  CalendarDays, Check, CheckCheck, ChevronDown, ChevronRight, Church, CircleAlert,
  ClipboardCheck, Clock3, Cloud, Download, FileJson2, FileSpreadsheet,
  FileText, GraduationCap, HandHeart, LayoutDashboard, Leaf, LogOut,
  LockKeyhole, Menu, MessageCircle, MoreHorizontal, Network, Plus,
  RefreshCw, Search, Send, ShieldCheck, Sprout, UserRound, Users, X,
  type LucideIcon,
} from 'lucide-react';
import * as XLSX from '@keep-lts/xlsx';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { addPendingOperation, getLocalTable, localDb, readAllLocalRecords, seedLocalDatabase, type LocalRecord } from '@/db/local';
import { getMessages } from '@/i18n/messages';
import { calculateIndicators, isOfficialStatus, netReachCount } from '@/services/metrics';
import { canCreate, canEdit, canExport, canRead, canTransition, isRecordInUserScope } from '@/services/permissions';
import { DEMO_USERS } from '@/data/demo';
import { COUNTRY_CODES, COUNTRY_NAMES } from '@/data/countries';
import { ENTITY_LABELS, ENTITY_TYPES, ROLE_LABELS, STATUS_LABELS, type AuditEntry, type EntityType, type Locale, type Role, type SessionUser, type SyncOperation, type TrackRecord, type ValidationStatus } from '@/types/domain';

const ICONS: Record<EntityType, LucideIcon> = {
  churches: Church,
  denominations: Users,
  networks: Network,
  theologicalOrgs: GraduationCap,
  trainersFacilitators: UserRound,
  reachEntries: BarChart3,
  reportingPeriods: CalendarDays,
  baselineMetrics: Activity,
  trainingSessions: BookOpen,
  facilitationActivities: HandHeart,
  participantGroups: Users,
  initiatives: Sprout,
};

const FORM_FIELDS: Record<EntityType, FormField[]> = {
  churches: [
    { key: 'name', kind: 'text', required: true },
    { key: 'province', kind: 'text' },
    { key: 'district', kind: 'text' },
    { key: 'communityName', kind: 'text' },
    { key: 'locationType', kind: 'select', options: ['rural', 'urban'] },
    { key: 'estimatedMembership', kind: 'number' },
    { key: 'affiliationType', kind: 'select', options: ['denomination', 'network', 'tto', 'none'] },
    { key: 'affiliationId', kind: 'select' },
    { key: 'ccmpStageReached', kind: 'select', options: ['Listen together', 'Reflect together', 'Plan together', 'Act together', 'Review together'] },
    { key: 'yearBeganEngagement', kind: 'number' },
    { key: 'activeWithTfSupport', kind: 'checkbox' },
    { key: 'catalysedOrInfluencedByTf', kind: 'checkbox' },
    { key: 'directParticipantsCount', kind: 'number' },
    { key: 'widerCommunityBeneficiaries', kind: 'number' },
    { key: 'initiativesSummary', kind: 'textarea', full: true },
    { key: 'notes', kind: 'textarea', full: true },
  ],
  denominations: [
    { key: 'name', kind: 'text', required: true },
    { key: 'totalMemberChurches', kind: 'number' },
    { key: 'activeCctChurches', kind: 'number' },
    { key: 'fundedByTearfund', kind: 'checkbox' },
    { key: 'selfFundedScaling', kind: 'checkbox' },
    { key: 'yearBeganEngagement', kind: 'number' },
    { key: 'trackProjectNumber', kind: 'text' },
    { key: 'notes', kind: 'textarea', full: true },
  ],
  networks: [
    { key: 'name', kind: 'text', required: true },
    { key: 'associatedDenominationsCount', kind: 'number' },
    { key: 'activeDenominationsInCct', kind: 'number' },
    { key: 'activeChurchesInCct', kind: 'number' },
    { key: 'fundedByTearfund', kind: 'checkbox' },
    { key: 'selfFundedScaling', kind: 'checkbox' },
    { key: 'yearBeganEngagement', kind: 'number' },
    { key: 'trackProjectNumber', kind: 'text' },
    { key: 'notes', kind: 'textarea', full: true },
  ],
  theologicalOrgs: [
    { key: 'name', kind: 'text', required: true },
    { key: 'level', kind: 'select', options: ['local_district', 'national', 'regional'] },
    { key: 'region', kind: 'text' },
    { key: 'district', kind: 'text' },
    { key: 'locationType', kind: 'select', options: ['rural', 'urban'] },
    { key: 'annualStudentsCount', kind: 'number' },
    { key: 'cctTrainedStudentsCount', kind: 'number' },
    { key: 'churchesReachedByGraduates', kind: 'number' },
    { key: 'fundedByTearfund', kind: 'checkbox' },
    { key: 'selfFundedScaling', kind: 'checkbox' },
    { key: 'engagedIntegralMissionOnly', kind: 'checkbox' },
    { key: 'teachesCctInCurriculum', kind: 'checkbox' },
    { key: 'yearBeganEngagement', kind: 'number' },
    { key: 'notes', kind: 'textarea', full: true },
  ],
  trainersFacilitators: [
    { key: 'fullName', kind: 'text', required: true },
    { key: 'gender', kind: 'select', options: ['female', 'male'] },
    { key: 'roleType', kind: 'select', options: ['master_trainer', 'trainer', 'facilitator'] },
    { key: 'affiliatedOrgType', kind: 'text' },
    { key: 'affiliationNameSnapshot', kind: 'text' },
    { key: 'mobilizedChurchesCount', kind: 'number' },
    { key: 'activeWithTfSupport', kind: 'checkbox' },
    { key: 'catalysedByTf', kind: 'checkbox' },
    { key: 'isActiveLast12Months', kind: 'checkbox', hint: 'activity12Months' },
    { key: 'yearBeganEngagement', kind: 'number' },
    { key: 'trackProjectNumber', kind: 'text' },
    { key: 'notes', kind: 'textarea', full: true },
  ],
  reachEntries: [
    { key: 'indicatorType', kind: 'select', options: ['gri2_direct', 'gri3_indirect'], required: true },
    { key: 'churchId', kind: 'select' },
    { key: 'facilitatorId', kind: 'select' },
    { key: 'groupLabel', kind: 'text' },
    { key: 'initiativeLabel', kind: 'text' },
    { key: 'deduplicationMethod', kind: 'select', options: ['mutually_exclusive', 'verified_overlap'], hint: 'dedupe' },
    { key: 'grossMale', kind: 'number', hint: 'gross', required: true },
    { key: 'grossFemale', kind: 'number', hint: 'gross', required: true },
    { key: 'overlapMale', kind: 'number', hint: 'overlap' },
    { key: 'overlapFemale', kind: 'number', hint: 'overlap' },
    { key: 'comments', kind: 'textarea', full: true },
  ],
  reportingPeriods: [
    { key: 'label', kind: 'text', required: true },
    { key: 'startDate', kind: 'date', required: true },
    { key: 'endDate', kind: 'date', required: true },
  ],
  baselineMetrics: [
    { key: 'indicatorKey', kind: 'select', options: ['gri1', 'gri2', 'gri3', 'gri4', 'gri5'], required: true },
    { key: 'value', kind: 'number' },
    { key: 'male', kind: 'number' },
    { key: 'female', kind: 'number' },
    { key: 'unit', kind: 'text' },
    { key: 'baselineDate', kind: 'date', required: true },
    { key: 'source', kind: 'text' },
    { key: 'notes', kind: 'textarea', full: true },
  ],
  trainingSessions: [
    { key: 'topic', kind: 'text', required: true },
    { key: 'attendanceMale', kind: 'number' },
    { key: 'attendanceFemale', kind: 'number' },
    { key: 'notes', kind: 'textarea', full: true },
  ],
  facilitationActivities: [
    { key: 'activityType', kind: 'text', required: true },
    { key: 'churchId', kind: 'select' },
    { key: 'facilitatorId', kind: 'select' },
    { key: 'description', kind: 'textarea', full: true },
  ],
  participantGroups: [
    { key: 'name', kind: 'text', required: true },
    { key: 'groupType', kind: 'text' },
    { key: 'churchId', kind: 'select' },
    { key: 'initiativeId', kind: 'select' },
    { key: 'notes', kind: 'textarea', full: true },
  ],
  initiatives: [
    { key: 'name', kind: 'text', required: true },
    { key: 'churchId', kind: 'select' },
    { key: 'description', kind: 'textarea', full: true },
  ],
};

type FormField = { key: string; kind: 'text' | 'number' | 'date' | 'select' | 'textarea' | 'checkbox'; options?: string[]; required?: boolean; full?: boolean; hint?: string };
type ViewKey = 'dashboard' | 'audit' | EntityType;
type ExportKind = 'xlsx' | 'csv' | 'json';

const FIELD_LABEL_KEYS: Record<string, string> = {
  name: 'name', fullName: 'fullName', countryCode: 'country', reportingDate: 'reportingDate', province: 'province', district: 'district', communityName: 'community',
  locationType: 'locationType', estimatedMembership: 'membership', affiliationType: 'affiliationType', affiliationId: 'affiliatedOrganisation', affiliationNameSnapshot: 'affiliatedOrganisation', ccmpStageReached: 'ccmpStage', yearBeganEngagement: 'yearBegan',
  activeWithTfSupport: 'tearFunded', catalysedOrInfluencedByTf: 'activity12Months', catalysedByTf: 'activity12Months', directParticipantsCount: 'participants', widerCommunityBeneficiaries: 'participants',
  initiativesSummary: 'initiative', totalMemberChurches: 'churchesCount', activeCctChurches: 'churchesCount', fundedByTearfund: 'tearFunded', selfFundedScaling: 'selfFunded', trackProjectNumber: 'trackProject',
  associatedDenominationsCount: 'denominations', activeDenominationsInCct: 'denominations', activeChurchesInCct: 'churchesCount', level: 'level', region: 'country', annualStudentsCount: 'students',
  cctTrainedStudentsCount: 'participants', churchesReachedByGraduates: 'churchesCount', engagedIntegralMissionOnly: 'activity12Months', teachesCctInCurriculum: 'ccmpStage', gender: 'gender', roleType: 'roleType',
  affiliatedOrgType: 'affiliationType', mobilizedChurchesCount: 'churchesCount', isActiveLast12Months: 'activity12Months', indicatorType: 'indicator', churchNameSnapshot: 'church', facilitatorSnapshot: 'fullName',
  groupLabel: 'group', initiativeLabel: 'initiative', deduplicationMethod: 'dedupeMethod', grossMale: 'grossMale', grossFemale: 'grossFemale', overlapMale: 'overlapMale', overlapFemale: 'overlapFemale', comments: 'comments',
  label: 'periodLabel', startDate: 'startDate', endDate: 'endDate', isLocked: 'locked', indicatorKey: 'indicator', value: 'total', male: 'male', female: 'female', unit: 'type', baselineDate: 'date', source: 'type',
  topic: 'trainingSessions', attendanceMale: 'male', attendanceFemale: 'female', activityType: 'type', churchId: 'church', facilitatorId: 'associatedFacilitator', description: 'notes', groupType: 'type', initiativeId: 'initiative', notes: 'notes',
};

const NAV_ITEMS: { key: ViewKey; icon: LucideIcon; group: 'workspace' | 'data' | 'management' }[] = [
  { key: 'dashboard', icon: LayoutDashboard, group: 'workspace' },
  { key: 'churches', icon: Church, group: 'data' },
  { key: 'denominations', icon: Users, group: 'data' },
  { key: 'networks', icon: Network, group: 'data' },
  { key: 'theologicalOrgs', icon: GraduationCap, group: 'data' },
  { key: 'trainersFacilitators', icon: UserRound, group: 'data' },
  { key: 'reachEntries', icon: BarChart3, group: 'data' },
  { key: 'trainingSessions', icon: BookOpen, group: 'data' },
  { key: 'facilitationActivities', icon: HandHeart, group: 'data' },
  { key: 'participantGroups', icon: Users, group: 'data' },
  { key: 'initiatives', icon: Sprout, group: 'data' },
  { key: 'reportingPeriods', icon: CalendarDays, group: 'management' },
  { key: 'baselineMetrics', icon: Activity, group: 'management' },
  { key: 'audit', icon: ClipboardCheck, group: 'management' },
];

const STATUS_OPTIONS: ValidationStatus[] = ['draft', 'submitted', 'changes_requested', 'country_validated', 'regional_validated'];

function countryName(code: string | undefined, locale: Locale) {
  if (!code) return '—';
  return COUNTRY_NAMES[code as keyof typeof COUNTRY_NAMES]?.[locale] ?? code;
}

function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0] ?? '').join('').toUpperCase();
}

function dateLabel(value: unknown, locale: Locale) {
  if (!value) return '—';
  const date = new Date(String(value).length === 10 ? `${value}T12:00:00` : String(value));
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat(locale === 'fr' ? 'fr-FR' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
}

function displayName(record: TrackRecord) {
  return String(record.name ?? record.fullName ?? record.topic ?? record.activityType ?? record.groupLabel ?? record.label ?? record.indicatorKey ?? record.id);
}

function fieldKeyLabel(key: string, locale: Locale) {
  const t = getMessages(locale);
  const translatedKey = FIELD_LABEL_KEYS[key] as keyof typeof t | undefined;
  if (translatedKey && t[translatedKey]) return t[translatedKey];
  return key.replace(/([A-Z])/g, ' $1').replace(/^./, (letter) => letter.toUpperCase());
}

function fieldPlaceholder(entity: EntityType, key: string, t: ReturnType<typeof getMessages>) {
  const examples: Partial<Record<EntityType, Record<string, string>>> = {
    reachEntries: {
      groupLabel: t.exampleGroupName,
      initiativeLabel: t.exampleInitiative,
      grossMale: '22',
      grossFemale: '29',
      overlapMale: '4',
      overlapFemale: '5',
      comments: t.exampleReachComment,
    },
    participantGroups: {
      name: t.exampleGroupName,
      groupType: t.exampleGroupType,
      notes: t.exampleGroupNotes,
    },
    initiatives: {
      name: t.exampleInitiative,
      description: t.exampleInitiativeDescription,
    },
  };
  return examples[entity]?.[key];
}

function indicatorDescription(key: string, t: ReturnType<typeof getMessages>) {
  const descriptions: Record<string, string> = {
    gri1: t.gri1Help,
    gri2: t.gri2Help,
    gri3: t.gri3Help,
    gri4: t.gri4Help,
    gri5: t.gri5Help,
  };
  return descriptions[key] ?? '';
}

function optionLabel(value: string, locale: Locale) {
  const t = getMessages(locale) as Record<string, string>;
  const direct = t[value];
  if (direct) return direct;
  const known: Record<string, { fr: string; en: string }> = {
    denomination: { fr: 'Dénomination', en: 'Denomination' }, network: { fr: 'Réseau', en: 'Network' }, tto: { fr: 'Organisation théologique', en: 'Theological organisation' }, none: { fr: 'Aucune', en: 'None' },
    local_district: { fr: 'District local', en: 'Local district' }, national: { fr: 'National', en: 'National' }, regional: { fr: 'Régional', en: 'Regional' },
    master_trainer: { fr: 'Maître formateur', en: 'Master trainer' }, trainer: { fr: 'Formateur', en: 'Trainer' }, facilitator: { fr: 'Facilitateur', en: 'Facilitator' },
    gri1: { fr: 'GRI 1 · Églises', en: 'GRI 1 · Churches' }, gri2: { fr: 'GRI 2 · Portée directe', en: 'GRI 2 · Direct reach' }, gri3: { fr: 'GRI 3 · Diffusion indirecte', en: 'GRI 3 · Indirect spread' }, gri4: { fr: 'GRI 4 · Dénominations & réseaux', en: 'GRI 4 · Denominations & networks' }, gri5: { fr: 'GRI 5 · Organisations théologiques', en: 'GRI 5 · Theological organisations' },
    mutually_exclusive: { fr: 'Groupes distincts (sans recoupement)', en: 'Separate groups (no overlap)' }, verified_overlap: { fr: 'Chevauchement vérifié', en: 'Verified overlap' }, gri2_direct: { fr: 'GRI 2 · Directe', en: 'GRI 2 · Direct' }, gri3_indirect: { fr: 'GRI 3 · Indirecte', en: 'GRI 3 · Indirect' },
  };
  return known[value]?.[locale] ?? value.replace(/_/g, ' ');
}

function defaultForm(entity: EntityType, user: SessionUser) {
  const now = new Date().toISOString().slice(0, 10);
  const shared = { countryCode: user.countryCodes[0] ?? 'KE', reportingDate: now };
  switch (entity) {
    case 'churches': return { ...shared, name: '', locationType: 'rural', affiliationType: 'none', estimatedMembership: 0, activeWithTfSupport: false, catalysedOrInfluencedByTf: false, directParticipantsCount: 0, widerCommunityBeneficiaries: 0 };
    case 'denominations': return { ...shared, name: '', totalMemberChurches: 0, activeCctChurches: 0, fundedByTearfund: false, selfFundedScaling: false };
    case 'networks': return { ...shared, name: '', associatedDenominationsCount: 0, activeDenominationsInCct: 0, activeChurchesInCct: 0, fundedByTearfund: false, selfFundedScaling: false };
    case 'theologicalOrgs': return { ...shared, name: '', level: 'local_district', locationType: 'rural', annualStudentsCount: 0, cctTrainedStudentsCount: 0, churchesReachedByGraduates: 0, fundedByTearfund: false, selfFundedScaling: false, engagedIntegralMissionOnly: false, teachesCctInCurriculum: false };
    case 'trainersFacilitators': return { ...shared, fullName: '', gender: 'female', roleType: 'facilitator', mobilizedChurchesCount: 0, activeWithTfSupport: false, catalysedByTf: false, isActiveLast12Months: false };
    case 'reachEntries': return { ...shared, name: '', churchId: user.assignedChurchIds?.[0] ?? '', facilitatorId: '', indicatorType: 'gri2_direct', grossMale: '', grossFemale: '', overlapMale: '', overlapFemale: '', male: 0, female: 0, total: 0, deduplicationMethod: 'mutually_exclusive' };
    case 'reportingPeriods': return { countryCode: user.countryCodes[0] ?? 'KE', label: '', startDate: `${new Date().getFullYear()}-01-01`, endDate: `${new Date().getFullYear()}-12-31`, isLocked: false };
    case 'baselineMetrics': return { countryCode: user.countryCodes[0] ?? 'KE', indicatorKey: 'gri1', value: 0, male: 0, female: 0, unit: 'people', baselineDate: now };
    case 'trainingSessions': return { ...shared, topic: '', attendanceMale: 0, attendanceFemale: 0, total: 0 };
    case 'facilitationActivities': return { ...shared, name: '', churchId: user.assignedChurchIds?.[0] ?? '', activityType: '', description: '' };
    case 'participantGroups': return { ...shared, name: '', churchId: user.assignedChurchIds?.[0] ?? '', groupType: '' };
    case 'initiatives': return { ...shared, name: '', churchId: user.assignedChurchIds?.[0] ?? '', description: '' };
  }
}

function serializeFormValue(value: unknown, kind: FormField['kind']) {
  if (kind === 'number') return value === '' || value === undefined ? 0 : Number(value);
  if (kind === 'checkbox') return Boolean(value);
  if (Array.isArray(value)) return value;
  return value;
}

function cleanCsv(value: unknown) {
  let text = String(value ?? '').replace(/"/g, '""');
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text}"`;
}

export default function TrackCctApp() {
  const [locale, setLocale] = useState<Locale>('fr');
  const [activeView, setActiveView] = useState<ViewKey>('dashboard');
  const [user, setUser] = useState<SessionUser | null>(null);
  const [ready, setReady] = useState(false);
  const [records, setRecords] = useState<LocalRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  const [online, setOnline] = useState(() => typeof navigator === 'undefined' ? true : navigator.onLine);
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [countryFilter, setCountryFilter] = useState('');
  const [periodFilter, setPeriodFilter] = useState('');
  const [preview, setPreview] = useState(false);
  const [modalEntity, setModalEntity] = useState<EntityType | null>(null);
  const [editingRecord, setEditingRecord] = useState<TrackRecord | null>(null);
  const [toast, setToast] = useState('');
  const [loginError, setLoginError] = useState('');
  const [registrationAvailable, setRegistrationAvailable] = useState(false);
  const [registrationError, setRegistrationError] = useState('');
  const [loginMode, setLoginMode] = useState<'login' | 'register'>('login');
  const [showExportMenu, setShowExportMenu] = useState(false);

  const t = getMessages(locale);

  const refreshLocal = useCallback(async () => {
    if (!localDb) return;
    const rows = await readAllLocalRecords();
    setRecords(rows);
    setPendingCount(await localDb.outbox.count());
    const localAudit = await localDb.auditLogs.orderBy('createdAt').reverse().limit(100).toArray();
    setAuditLogs(localAudit);
  }, []);

  const refreshAuditFromServer = useCallback(async () => {
    try {
      const response = await fetch('/api/audit', { cache: 'no-store' });
      if (response.ok) {
        const result = await response.json() as { logs: AuditEntry[] };
        if (result.logs?.length) setAuditLogs(result.logs);
      }
    } catch {
      // The local audit cache remains available offline.
    }
  }, []);

  const pullRemoteForUser = useCallback(async (activeUser: SessionUser) => {
    if (!localDb || !navigator.onLine) return;
    for (const entity of ENTITY_TYPES) {
      if (!canRead(activeUser.role, entity)) continue;
      try {
        const response = await fetch(`/api/entities/${entity}`, { cache: 'no-store' });
        if (!response.ok) continue;
        const result = await response.json() as { records: TrackRecord[] };
        const table = getLocalTable(entity);
        await localDb.transaction('rw', [table, localDb.outbox], async () => {
          const queuedIds = new Set((await localDb!.outbox.toArray()).filter((operation) => operation.entityType === entity).map((operation) => operation.recordId));
          for (const record of result.records ?? []) {
            const cached = await table.get(record.id);
            if (queuedIds.has(record.id) || ['pending', 'syncing', 'conflict'].includes(cached?.syncStatus ?? '')) continue;
            await table.put({
              ...record,
              entityType: entity,
              syncStatus: 'synced',
              ...(activeUser.demo ? {} : { ownerUserId: activeUser.id }),
            } as LocalRecord);
          }
        });
      } catch {
        // Keep the local cache if a connection drops part way through the pull.
      }
    }
    await refreshLocal();
    await refreshAuditFromServer();
  }, [refreshAuditFromServer, refreshLocal]);

  useEffect(() => {
    const storedLocale = window.localStorage.getItem('trackcct-locale');
    if (storedLocale === 'fr' || storedLocale === 'en') queueMicrotask(() => setLocale(storedLocale));
    const updateOnline = () => setOnline(navigator.onLine);
    window.addEventListener('online', updateOnline);
    window.addEventListener('offline', updateOnline);
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => undefined);

    let active = true;
    (async () => {
      await seedLocalDatabase(process.env.NODE_ENV === 'development');
      let currentUser: SessionUser | null = null;
      let canRegister = false;
      try {
        const response = await fetch('/api/auth/session', { cache: 'no-store' });
        const session = await response.json() as { user?: SessionUser | null; demoAvailable?: boolean; registrationAvailable?: boolean };
        currentUser = session.user ?? null;
        canRegister = Boolean(session.registrationAvailable);
        if (!currentUser && session.demoAvailable) {
          const demoResponse = await fetch('/api/auth/demo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role: 'field_collector' }) });
          if (demoResponse.ok) currentUser = (await demoResponse.json() as { user: SessionUser }).user;
        }
      } catch {
        const cachedUser = window.localStorage.getItem('trackcct-offline-user');
        if (!navigator.onLine && cachedUser) {
          try { currentUser = JSON.parse(cachedUser) as SessionUser; } catch { currentUser = null; }
        }
      }
      if (active) {
        setRegistrationAvailable(canRegister);
        if (currentUser) window.localStorage.setItem('trackcct-offline-user', JSON.stringify(currentUser));
        setUser(currentUser);
        await refreshLocal();
        setReady(true);
      }
    })();
    return () => {
      active = false;
      window.removeEventListener('online', updateOnline);
      window.removeEventListener('offline', updateOnline);
    };
  }, [refreshLocal]);

  useEffect(() => {
    window.localStorage.setItem('trackcct-locale', locale);
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    if (user?.countryCodes?.length) {
      window.localStorage.setItem('trackcct-offline-user', JSON.stringify(user));
      queueMicrotask(() => { void pullRemoteForUser(user); });
    }
  }, [user, pullRemoteForUser]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const scopedRecords = useMemo(() => {
    if (!user) return [];
    return records.filter((record) => (user.demo || record.ownerUserId === user.id) && isRecordInUserScope(user, record.entityType, record) && canRead(user.role, record.entityType));
  }, [records, user]);

  const scopedAudits = useMemo(() => {
    if (!user) return [];
    return auditLogs.filter((log) => {
      if (log.countryCode && !user.countryCodes.includes(log.countryCode)) return false;
      if (user.role === 'church_leader') return (user.assignedChurchIds ?? []).includes(log.entityId);
      if (ENTITY_TYPES.includes(log.entityType as EntityType)) return canRead(user.role, log.entityType as EntityType);
      return true;
    });
  }, [auditLogs, user]);

  const periodRecords = useMemo(() => scopedRecords.filter((record) => record.entityType === 'reportingPeriods'), [scopedRecords]);
  const activePeriod = periodRecords.find((record) => record.id === periodFilter) ?? periodRecords[0];
  const effectiveCountryFilter = countryFilter || (user?.countryCodes.length === 1 ? user.countryCodes[0] : 'all');
  const selectedCountryCodes = useMemo(() => effectiveCountryFilter === 'all' ? user?.countryCodes : effectiveCountryFilter ? [effectiveCountryFilter] : user?.countryCodes, [effectiveCountryFilter, user]);

  const datasets = useMemo(() => {
    const result: Partial<Record<EntityType, TrackRecord[]>> = {};
    for (const entity of ENTITY_TYPES) {
      result[entity] = scopedRecords.filter((record) => record.entityType === entity && (!selectedCountryCodes?.length || selectedCountryCodes.includes(record.countryCode)));
    }
    return result;
  }, [scopedRecords, selectedCountryCodes]);

  const metricFilter = useMemo(() => ({
    countryCodes: selectedCountryCodes,
    startDate: activePeriod?.startDate ? String(activePeriod.startDate) : undefined,
    endDate: activePeriod?.endDate ? String(activePeriod.endDate) : undefined,
    statuses: preview ? STATUS_OPTIONS : ['country_validated', 'regional_validated'] as ValidationStatus[],
  }), [selectedCountryCodes, activePeriod, preview]);

  const summary = useMemo(() => calculateIndicators(datasets, metricFilter, locale), [datasets, metricFilter, locale]);
  const reviewCount = scopedRecords.filter((record) => record.status === 'submitted').length;
  const reachDirect = summary.find((item) => item.key === 'gri2');
  const reachIndirect = summary.find((item) => item.key === 'gri3');
  const totalReach = (reachDirect?.total ?? 0) + (reachIndirect?.total ?? 0);
  const maxReach = Math.max(reachDirect?.total ?? 0, reachIndirect?.total ?? 0, 1);

  const activeEntity = ENTITY_TYPES.includes(activeView as EntityType) ? activeView as EntityType : null;
  const currentEntityRecords = useMemo(() => {
    if (!activeEntity) return [];
    const q = search.toLowerCase().trim();
    return scopedRecords.filter((record) => {
      if (record.entityType !== activeEntity) return false;
      if (statusFilter !== 'all' && record.status && record.status !== statusFilter) return false;
      return !q || JSON.stringify(record).toLowerCase().includes(q);
    }).sort((a, b) => String(b.updatedAt ?? b.reportingDate ?? '').localeCompare(String(a.updatedAt ?? a.reportingDate ?? '')));
  }, [activeEntity, scopedRecords, search, statusFilter]);

  const activeTitle = activeView === 'dashboard' ? t.dashboard : activeView === 'audit' ? t.auditTrail : t[activeView as EntityType];
  const isManager = user ? canExport(user.role) : false;

  const navTitle = (key: ViewKey) => key === 'dashboard' ? t.dashboard : key === 'audit' ? t.auditTrail : t[key];

  async function handleRoleSwitch(role: Role) {
    try {
      const response = await fetch('/api/auth/demo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role }) });
      const result = await response.json() as { user?: SessionUser; error?: string };
      if (!response.ok || !result.user) throw new Error(result.error || t.noPermission);
      setUser(result.user);
      setActiveView('dashboard');
      setMobileNavOpen(false);
      setToast(locale === 'fr' ? `Mode ${ROLE_LABELS[role][locale]} activé` : `${ROLE_LABELS[role][locale]} mode enabled`);
    } catch (error) {
      setToast(error instanceof Error ? error.message : t.error);
    }
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginError('');
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: form.get('email'), password: form.get('password') }) });
      const result = await response.json() as { user?: SessionUser; error?: string };
      if (!response.ok || !result.user) throw new Error(result.error || t.error);
      setUser(result.user);
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : t.error);
    }
  }

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRegistrationError('');
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: form.get('displayName'),
          email: form.get('email'),
          password: form.get('password'),
          countryCode: form.get('countryCode'),
          role: form.get('role'),
          invitationCode: form.get('invitationCode'),
        }),
      });
      const result = await response.json() as { user?: SessionUser; error?: string };
      if (!response.ok || !result.user) {
        setRegistrationError(result.error || 'registration_failed');
        return;
      }
      setLoginError('');
      setUser(result.user);
      setLoginMode('login');
    } catch {
      setRegistrationError('registration_failed');
    }
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    window.localStorage.removeItem('trackcct-offline-user');
    setUser(null);
  }

  function navigate(view: ViewKey) {
    setActiveView(view);
    setSearch('');
    setStatusFilter('all');
    setMobileNavOpen(false);
  }

  function openCreate(entity: EntityType) {
    if (!user || !canCreate(user.role, entity)) {
      setToast(t.noPermission);
      return;
    }
    setEditingRecord(null);
    setModalEntity(entity);
  }

  function openEdit(entity: EntityType, record: TrackRecord) {
    if (!user || !canEdit(user.role, entity, record)) {
      setToast(t.noPermission);
      return;
    }
    const locked = periodRecords.some((period) => period.countryCode === record.countryCode && period.isLocked === true && String(record.reportingDate ?? '') >= String(period.startDate) && String(record.reportingDate ?? '') <= String(period.endDate));
    if (locked) {
      setToast(t.lockedPeriodWarning);
      return;
    }
    setEditingRecord(record);
    setModalEntity(entity);
  }

  async function saveRecord(entity: EntityType, input: Record<string, unknown>) {
    if (!user || !localDb) return;
    const editing = editingRecord;
    const now = new Date().toISOString();
    const id = editing?.id ?? crypto.randomUUID();
    const workflowEntity = !['reportingPeriods', 'baselineMetrics'].includes(entity);
    const next: TrackRecord = {
      ...input,
      id,
      countryCode: String(input.countryCode ?? user.countryCodes[0] ?? 'KE').toUpperCase(),
      reportingDate: String(input.reportingDate ?? new Date().toISOString().slice(0, 10)),
      status: workflowEntity ? editing?.status ?? 'draft' : undefined,
      createdById: editing?.createdById ?? user.id,
      createdAt: editing?.createdAt ?? now,
      updatedAt: now,
      version: Number(editing?.version ?? 0),
      deviceId: editing?.deviceId ?? getDeviceId(),
      ownerUserId: user.demo ? undefined : user.id,
      syncStatus: 'pending',
    };
    if (entity === 'reachEntries') {
      const grossMale = Number(next.grossMale ?? next.male ?? 0);
      const grossFemale = Number(next.grossFemale ?? next.female ?? 0);
      const usesVerifiedOverlap = next.deduplicationMethod === 'verified_overlap';
      const rawOverlapMale = Number(next.overlapMale ?? 0);
      const rawOverlapFemale = Number(next.overlapFemale ?? 0);
      const overlapMale = usesVerifiedOverlap ? rawOverlapMale : 0;
      const overlapFemale = usesVerifiedOverlap ? rawOverlapFemale : 0;
      if ([grossMale, grossFemale, overlapMale, overlapFemale].some((count) => !Number.isInteger(count) || count < 0) || overlapMale > grossMale || overlapFemale > grossFemale) {
        setToast(t.invalidCounts);
        return;
      }
      const deduplicationMethod = usesVerifiedOverlap ? 'verified_overlap' : 'mutually_exclusive';
      next.male = netReachCount(grossMale, rawOverlapMale, deduplicationMethod);
      next.female = netReachCount(grossFemale, rawOverlapFemale, deduplicationMethod);
      next.total = Number(next.male) + Number(next.female);
      next.grossMale = grossMale;
      next.grossFemale = grossFemale;
      next.overlapMale = overlapMale;
      next.overlapFemale = overlapFemale;
    }
    const locked = periodRecords.some((period) => period.countryCode === next.countryCode && period.isLocked === true && String(next.reportingDate ?? '') >= String(period.startDate) && String(next.reportingDate ?? '') <= String(period.endDate));
    if (locked) {
      setToast(t.lockedPeriodWarning);
      return;
    }
    const table = getLocalTable(entity);
    await localDb.transaction('rw', [table, localDb.outbox, localDb.auditLogs], async () => {
      await table.put({ ...next, entityType: entity } as LocalRecord);
      const existingOperation = (await localDb!.outbox.toArray()).find((operation) => operation.entityType === entity && operation.recordId === id && operation.operation === 'upsert');
      if (existingOperation) {
        await localDb!.outbox.put({ ...existingOperation, payload: next });
      } else {
        const operation: SyncOperation = { operationId: crypto.randomUUID(), entityType: entity, recordId: id, operation: 'upsert', payload: next, expectedVersion: Number(editing?.version ?? 0), createdAt: now };
        await addPendingOperation(operation);
      }
      await localDb!.auditLogs.put({ id: crypto.randomUUID(), actorId: user.id, actorName: user.displayName, action: editing ? 'updated' : 'created', entityType: entity, entityId: id, countryCode: next.countryCode, createdAt: now, syncStatus: 'pending' });
    });
    setModalEntity(null);
    setEditingRecord(null);
    await refreshLocal();
    setToast(online ? t.saveSuccess : t.offlineSaved);
    if (online) void syncNow();
  }

  async function syncNow() {
    if (!localDb || syncing) return;
    if (!navigator.onLine) {
      setOnline(false);
      setToast(t.syncUnavailable);
      return;
    }
    const operations = await localDb.outbox.orderBy('createdAt').toArray();
    if (!operations.length) {
      setToast(t.syncComplete);
      return;
    }
    setSyncing(true);
    let hadFailure = false;
    const remoteVersions = new Map<string, number>();
    try {
      for (const operation of operations) {
        const table = getLocalTable(operation.entityType);
        const local = await table.get(operation.recordId);
        if (!local) {
          await localDb.outbox.delete(operation.operationId);
          continue;
        }
        const key = `${operation.entityType}:${operation.recordId}`;
        const expectedVersion = remoteVersions.get(key) ?? operation.expectedVersion;
        const payload = { ...operation.payload, version: expectedVersion };
        const response = await fetch('/api/sync/push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ operations: [{ ...operation, expectedVersion, payload }] }) });
        if (!response.ok) throw new Error('Sync API unavailable');
        const result = await response.json() as { results?: Array<{ operationId: string; ok: boolean; record?: TrackRecord; current?: TrackRecord; error?: string }> };
        const resultRow = result.results?.[0];
        if (!resultRow?.ok || !resultRow.record) {
          hadFailure = true;
          await table.put({ ...local, syncStatus: 'conflict', conflictRecord: resultRow?.current, conflictMessage: resultRow?.error ?? 'Sync conflict' } as LocalRecord);
          continue;
        }
        const laterOperation = (await localDb.outbox.toArray()).filter((queued) => queued.entityType === operation.entityType && queued.recordId === operation.recordId).length > 1;
        const merged: LocalRecord = {
          ...local,
          ...resultRow.record,
          ownerUserId: local.ownerUserId,
          version: Number(resultRow.record.version ?? expectedVersion + 1),
          updatedAt: resultRow.record.updatedAt ?? new Date().toISOString(),
          syncStatus: laterOperation ? 'pending' : 'synced',
          entityType: operation.entityType,
        };
        await table.put(merged);
        remoteVersions.set(key, Number(resultRow.record.version ?? expectedVersion + 1));
        await localDb.outbox.delete(operation.operationId);
      }
      await refreshLocal();
      await refreshAuditFromServer();
      setToast(hadFailure ? t.conflict : t.syncComplete);
    } catch {
      setOnline(false);
      setToast(t.syncUnavailable);
    } finally {
      setSyncing(false);
      setPendingCount(await localDb.outbox.count());
    }
  }

  async function transitionRecord(entity: EntityType, record: TrackRecord, nextStatus: ValidationStatus, comment?: string) {
    if (!user || !canTransition(user.role, record.status, nextStatus)) {
      setToast(t.noPermission);
      return;
    }
    if (nextStatus === 'changes_requested' && !comment?.trim()) {
      setToast(t.commentRequired);
      return;
    }
    const locked = periodRecords.some((period) => period.countryCode === record.countryCode && period.isLocked === true && String(record.reportingDate ?? '') >= String(period.startDate) && String(record.reportingDate ?? '') <= String(period.endDate));
    if (locked) {
      setToast(t.lockedPeriodWarning);
      return;
    }
    if (online) {
      try {
        const response = await fetch(`/api/workflow/${entity}/${record.id}`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nextStatus, comment, expectedVersion: Number(record.version ?? 1) }),
        });
        const result = await response.json() as { record?: TrackRecord; error?: string };
        if (!response.ok || !result.record) throw new Error(result.error ?? t.error);
        const table = getLocalTable(entity);
        await table.put({ ...record, ...result.record, entityType: entity, syncStatus: 'synced' } as LocalRecord);
        const audit: AuditEntry = { id: crypto.randomUUID(), actorId: user.id, actorName: user.displayName, action: nextStatus, entityType: entity, entityId: record.id, countryCode: record.countryCode, comment, createdAt: new Date().toISOString() };
        await localDb?.auditLogs.put({ ...audit, syncStatus: 'synced' });
        await refreshLocal();
        await refreshAuditFromServer();
        setToast(t.transitionSuccess);
        return;
      } catch (error) {
        if (error instanceof Error && !/fetch|network/i.test(error.message)) {
          setToast(error.message);
          return;
        }
      }
    }
    if (!localDb) return;
    const next: LocalRecord = { ...record, status: nextStatus, syncStatus: 'pending', updatedAt: new Date().toISOString(), entityType: entity };
    const operation: SyncOperation = { operationId: crypto.randomUUID(), entityType: entity, recordId: record.id, operation: 'transition', payload: { ...next, comment }, expectedVersion: Number(record.version ?? 1), createdAt: new Date().toISOString() };
    await localDb.transaction('rw', [getLocalTable(entity), localDb.outbox, localDb.auditLogs], async () => {
      await getLocalTable(entity).put(next);
      await addPendingOperation(operation);
      await localDb!.auditLogs.put({ id: crypto.randomUUID(), actorId: user.id, actorName: user.displayName, action: nextStatus, entityType: entity, entityId: record.id, countryCode: record.countryCode, comment, createdAt: new Date().toISOString(), syncStatus: 'pending' });
    });
    await refreshLocal();
    setToast(t.offlineSaved);
  }

  async function lockPeriod(record: TrackRecord) {
    if (!user || user.role !== 'regional_validator' || !online) return;
    const reason = window.prompt(record.isLocked ? (locale === 'fr' ? 'Motif de réouverture' : 'Reason for reopening') : (locale === 'fr' ? 'Motif du verrouillage' : 'Reason for locking'));
    if (!reason || reason.trim().length < 5) return;
    try {
      const response = await fetch(`/api/reporting-periods/${record.id}/lock`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ locked: !record.isLocked, reason, expectedVersion: Number(record.version ?? 1) }) });
      const result = await response.json() as { record?: TrackRecord; error?: string };
      if (!response.ok || !result.record) throw new Error(result.error ?? t.error);
      await getLocalTable('reportingPeriods').put({ ...record, ...result.record, entityType: 'reportingPeriods', syncStatus: 'synced' } as LocalRecord);
      await refreshLocal();
      setToast(record.isLocked ? (locale === 'fr' ? 'Période rouverte.' : 'Period reopened.') : (locale === 'fr' ? 'Période verrouillée.' : 'Period locked.'));
    } catch (error) {
      setToast(error instanceof Error ? error.message : t.error);
    }
  }

  function exportData(kind: ExportKind) {
    if (!user || !canExport(user.role)) {
      setToast(t.noPermission);
      return;
    }
    try {
      const exported = scopedRecords.filter((record) => user.countryCodes.includes(record.countryCode));
      const metricData = calculateIndicators(datasets, metricFilter, locale);
      const now = new Date().toISOString();
      if (kind === 'json') {
        const backup = { schemaVersion: 1, exportedAt: now, locale, countryCodes: user.countryCodes, records: exported, indicators: metricData };
        downloadBlob(JSON.stringify(backup, null, 2), `trackcct-backup-${Date.now()}.json`, 'application/json');
      } else if (kind === 'csv') {
        const rows = activeEntity ? currentEntityRecords : exported;
        const keys = [...new Set(rows.flatMap((record) => Object.keys(record).filter((key) => !['entityType', 'syncStatus', 'deviceId'].includes(key))))];
        const csv = [keys.map(cleanCsv).join(','), ...rows.map((row) => keys.map((key) => cleanCsv(row[key])).join(','))].join('\r\n');
        downloadBlob(`\ufeff${csv}`, `trackcct-export-${Date.now()}.csv`, 'text/csv;charset=utf-8');
      } else {
        const workbook = XLSX.utils.book_new();
        const summaryRows = metricData.map((item) => ({
          Indicator: item.key.toUpperCase(),
          [locale === 'fr' ? 'Indicateur' : 'Label']: item.label,
          [locale === 'fr' ? 'Total validé' : 'Validated total']: item.total,
          [locale === 'fr' ? 'Hommes' : 'Male']: item.male,
          [locale === 'fr' ? 'Femmes' : 'Female']: item.female,
          [locale === 'fr' ? 'Règle provisoire' : 'Provisional rule']: item.provisional ? (locale === 'fr' ? 'Oui' : 'Yes') : (locale === 'fr' ? 'Non' : 'No'),
        }));
        XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(summaryRows), locale === 'fr' ? 'Résumé' : 'Summary');
        for (const entity of ENTITY_TYPES) {
          const rows = exported.filter((record) => record.entityType === entity).map((record) => {
            const result: Record<string, unknown> = {};
            for (const [key, value] of Object.entries(record)) {
              if (!['entityType', 'syncStatus', 'deviceId'].includes(key)) result[key] = typeof value === 'object' ? JSON.stringify(value) : value;
            }
            return result;
          });
          if (rows.length) XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows), (locale === 'fr' ? ENTITY_LABELS[entity].fr : ENTITY_LABELS[entity].en).slice(0, 31));
        }
        XLSX.writeFile(workbook, `trackcct-report-${Date.now()}.xlsx`);
      }
      setToast(t.exportReady);
    } catch {
      setToast(t.exportError);
    }
    setShowExportMenu(false);
  }

  async function toggleRoleLogout() {
    await handleLogout();
  }

  const navGroupLabel = (group: 'workspace' | 'data' | 'management') => {
    if (group === 'workspace') return locale === 'fr' ? 'ESPACE DE TRAVAIL' : 'WORKSPACE';
    if (group === 'data') return locale === 'fr' ? 'SUIVI TERRAIN' : 'FIELD DATA';
    return locale === 'fr' ? 'RAPPORTS & CONTRÔLE' : 'REPORTING & CONTROL';
  };

  if (!ready) return <div className="login-screen"><div className="login-card"><div className="login-brand"><div className="brand-mark"><Leaf size={20} /></div><div><div className="brand-name">TrackCCT</div><div className="brand-sub">CCT / CCMP · GRI 1–5</div></div></div><p>{t.loading}</p></div></div>;

  if (!user) return <LoginScreen
    t={t}
    locale={locale}
    onSubmit={handleLogin}
    error={loginError}
    demoAvailable={process.env.NODE_ENV === 'development'}
    onDemo={handleRoleSwitch}
    registrationAvailable={registrationAvailable}
    registrationError={registrationError}
    mode={loginMode}
    onModeChange={(mode) => { setLoginMode(mode); setLoginError(''); setRegistrationError(''); }}
    onRegister={handleRegister}
  />;

  const headerInitial = initials(user.displayName);
  const navGroups = ['workspace', 'data', 'management'] as const;

  return (
    <div className="app-root">
      <div className={`mobile-nav-overlay ${mobileNavOpen ? 'open' : ''}`} onClick={() => setMobileNavOpen(false)} />
      <aside className={`sidebar ${mobileNavOpen ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark"><Leaf size={21} strokeWidth={2.5} /></div>
          <div><div className="brand-name">TrackCCT</div><div className="brand-sub">CCT / CCMP · GRI 1–5</div></div>
        </div>
        {navGroups.map((group) => (
          <div key={group}>
            <div className="sidebar-label">{navGroupLabel(group)}</div>
            <div className="nav-list">
              {NAV_ITEMS.filter((item) => item.group === group && (item.key === 'dashboard' || item.key === 'audit' || canRead(user.role, item.key))).map(({ key, icon: Icon }) => (
                <button type="button" key={key} className={`nav-item ${activeView === key ? 'active' : ''}`} onClick={() => navigate(key)}>
                  <Icon className="nav-icon" strokeWidth={1.9} /> <span>{navTitle(key)}</span>
                  {key === 'audit' && <ChevronRight size={13} style={{ marginLeft: 'auto', opacity: .55 }} />}
                </button>
              ))}
            </div>
          </div>
        ))}
        <div className="sidebar-bottom">
          <div className="sync-card">
            <div className="sync-card-top"><span className="sync-dot" style={{ background: online ? '#9bd47e' : '#e19b67' }} />{online ? t.online : t.offline}</div>
            <div className="sync-progress"><span style={{ width: pendingCount ? `${Math.max(12, 100 - pendingCount * 18)}%` : '100%' }} /></div>
            <small>{pendingCount ? `${pendingCount} ${t.pendingSync.toLowerCase()}` : t.synced}</small>
          </div>
          <div className="profile-mini">
            <div className="avatar">{headerInitial}</div>
            <div style={{ minWidth: 0, flex: 1 }}><div className="person-name">{user.displayName}</div><div className="person-role">{ROLE_LABELS[user.role][locale]}</div></div>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button type="button" aria-label="Open navigation" className="mobile-menu" onClick={() => setMobileNavOpen((value) => !value)}><Menu size={17} /></button>
          <div className="breadcrumb"><span>{t.appName}</span><ChevronRight size={12} /><strong>{activeTitle}</strong></div>
          <div className="top-actions">
            <span className="top-chip online-chip"><span className={`status-light ${online ? '' : 'offline'}`} />{online ? t.online : t.offline}</span>
            <span className="top-chip pending-chip"><Cloud size={13} />{pendingCount} {t.pendingSync}</span>
            {user.demo ? (
              <select className="top-select role-select" aria-label={t.role} value={user.role} onChange={(event) => void handleRoleSwitch(event.target.value as Role)}>
                {Object.values(DEMO_USERS).map((demoUser) => <option key={demoUser.role} value={demoUser.role}>{ROLE_LABELS[demoUser.role][locale]}</option>)}
              </select>
            ) : <span className="top-chip"><ShieldCheck size={13} />{ROLE_LABELS[user.role][locale]}</span>}
            <div className="lang-toggle" aria-label={t.language}>
              <button className={locale === 'fr' ? 'active' : ''} onClick={() => setLocale('fr')} type="button">FR</button>
              <button className={locale === 'en' ? 'active' : ''} onClick={() => setLocale('en')} type="button">EN</button>
            </div>
            <button className="sync-button" type="button" disabled={syncing} onClick={() => void syncNow()}><RefreshCw size={13} className={syncing ? 'animate-spin' : ''} /><span>{syncing ? t.syncing : t.syncNow}</span></button>
            <button className="sign-out-button" type="button" aria-label={t.signOut} title={t.signOut} onClick={toggleRoleLogout}><LogOut size={13} /><span>{t.signOut}</span></button>
          </div>
        </header>

        <section className="content">
          {activeView === 'dashboard' ? (
            <DashboardView
              locale={locale} t={t} user={user} records={scopedRecords} audits={scopedAudits}
              summary={summary} direct={reachDirect?.total ?? 0} indirect={reachIndirect?.total ?? 0} male={(reachDirect?.male ?? 0) + (reachIndirect?.male ?? 0)} female={(reachDirect?.female ?? 0) + (reachIndirect?.female ?? 0)}
              reviewCount={reviewCount} countries={user.countryCodes} countryFilter={effectiveCountryFilter} setCountryFilter={setCountryFilter}
              periodRecords={periodRecords} periodFilter={periodFilter || String(periodRecords[0]?.id ?? '')} setPeriodFilter={setPeriodFilter}
              preview={preview} setPreview={setPreview} activePeriod={activePeriod} onNavigate={navigate} onQuickAdd={openCreate}
              onExport={() => setShowExportMenu((value) => !value)} showExportMenu={showExportMenu} onExportKind={exportData} canExport={isManager}
              maxReach={maxReach} totalReach={totalReach}
            />
          ) : activeView === 'audit' ? (
            <AuditView locale={locale} t={t} logs={scopedAudits} />
          ) : activeEntity ? (
            <EntityView
              entity={activeEntity} locale={locale} t={t} user={user} records={currentEntityRecords}
              search={search} setSearch={setSearch} statusFilter={statusFilter} setStatusFilter={setStatusFilter}
              onCreate={() => openCreate(activeEntity)} onEdit={(record) => openEdit(activeEntity, record)}
              onTransition={(record, status, comment) => void transitionRecord(activeEntity, record, status, comment)}
              onExport={() => setShowExportMenu((value) => !value)} onExportKind={exportData} showExportMenu={showExportMenu} canExport={isManager}
              onLockPeriod={(record) => void lockPeriod(record)}
            />
          ) : null}
          <div className="footer-note">{t.footerNote} · {t.countryScope}: {countryFilter === 'all' ? user.countryCodes.join(', ') : countryFilter || user.countryCodes.join(', ')}</div>
        </section>
      </main>

            {modalEntity && <RecordModal entity={modalEntity} record={editingRecord} user={user} records={scopedRecords} locale={locale} t={t} onClose={() => { setModalEntity(null); setEditingRecord(null); }} onSave={(values) => void saveRecord(modalEntity, values)} />}
      {toast && <div className="toast"><CheckCircleIcon />{toast}</div>}
    </div>
  );
}

function getDeviceId() {
  if (typeof window === 'undefined') return 'server';
  const existing = window.localStorage.getItem('trackcct-device-id');
  if (existing) return existing;
  const id = crypto.randomUUID();
  window.localStorage.setItem('trackcct-device-id', id);
  return id;
}

function downloadBlob(content: BlobPart, name: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}

function CheckCircleIcon() { return <Check size={15} />; }

function registrationErrorMessage(code: string, t: ReturnType<typeof getMessages>) {
  switch (code) {
    case 'registration_disabled': return t.registrationDisabled;
    case 'invalid_invite_code': return t.invalidRegistrationCode;
    case 'email_exists': return t.emailAlreadyRegistered;
    case 'invalid_input': return t.invalidRegistrationData;
    case 'session_configuration': return t.sessionConfigurationError;
    case 'database_unavailable': return t.databaseUnavailable;
    default: return t.registrationFailed;
  }
}

function LoginScreen({ t, locale, onSubmit, error, demoAvailable, onDemo, registrationAvailable, registrationError, mode, onModeChange, onRegister }: {
  t: ReturnType<typeof getMessages>;
  locale: Locale;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  error: string;
  demoAvailable: boolean;
  onDemo: (role: Role) => void;
  registrationAvailable: boolean;
  registrationError: string;
  mode: 'login' | 'register';
  onModeChange: (mode: 'login' | 'register') => void;
  onRegister: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const isRegistering = mode === 'register';
  return (
    <div className="login-screen">
      <form className="login-card" onSubmit={isRegistering ? onRegister : onSubmit}>
        <div className="login-brand"><div className="brand-mark"><Leaf size={21} /></div><div><div className="brand-name">TrackCCT</div><div className="brand-sub">CCT / CCMP · GRI 1–5</div></div></div>
        <div className="eyebrow">OFFLINE-FIRST · FIELD M&E</div>
        <h1>{isRegistering ? t.registrationTitle : t.loginTitle}</h1>
        <p>{isRegistering ? t.registrationHint : t.loginHint}</p>
        {isRegistering ? (
          <>
            <div className="form-field"><label htmlFor="registration-name">{t.fullName}</label><input className="form-input" id="registration-name" name="displayName" type="text" required minLength={2} maxLength={100} autoComplete="name" /></div>
            <div className="form-field" style={{ marginTop: 12 }}><label htmlFor="registration-email">{t.email}</label><input className="form-input" id="registration-email" name="email" type="email" required maxLength={254} autoComplete="email" /></div>
            <div className="form-field" style={{ marginTop: 12 }}><label htmlFor="registration-password">{t.password}</label><input className="form-input" id="registration-password" name="password" type="password" required minLength={12} maxLength={72} autoComplete="new-password" /><div className="form-hint">{t.passwordHint}</div></div>
            <div className="form-field" style={{ marginTop: 12 }}><label htmlFor="registration-country">{t.country}</label><select className="form-select" id="registration-country" name="countryCode" defaultValue="CD" required>{COUNTRY_CODES.map((code) => <option value={code} key={code}>{countryName(code, locale)}</option>)}</select></div>
            <div className="form-field" style={{ marginTop: 12 }}><label htmlFor="registration-role">{t.role}</label><select className="form-select" id="registration-role" name="role" defaultValue="field_collector" required>{Object.values(DEMO_USERS).map((demo) => <option key={demo.role} value={demo.role}>{ROLE_LABELS[demo.role][locale]}</option>)}</select></div>
            <div className="form-field" style={{ marginTop: 12 }}><label htmlFor="registration-code">{t.invitationCode}</label><input className="form-input" id="registration-code" name="invitationCode" type="password" required autoComplete="one-time-code" autoCapitalize="none" spellCheck={false} /></div>
            {registrationError && <div className="alert-strip" style={{ marginTop: 13 }}><CircleAlert size={15} />{registrationErrorMessage(registrationError, t)}</div>}
          </>
        ) : (
          <>
            <div className="form-field"><label htmlFor="login-email">{t.email}</label><input className="form-input" id="login-email" name="email" type="email" required autoComplete="username" /></div>
            <div className="form-field" style={{ marginTop: 12 }}><label htmlFor="login-password">{t.password}</label><input className="form-input" id="login-password" name="password" type="password" required autoComplete="current-password" /></div>
            {error && <div className="alert-strip" style={{ marginTop: 13 }}><CircleAlert size={15} />{error}</div>}
          </>
        )}
        <div className="login-actions"><div className="lang-toggle"><button className={locale === 'fr' ? 'active' : ''} type="button" onClick={() => { document.documentElement.lang = 'fr'; window.localStorage.setItem('trackcct-locale', 'fr'); window.location.reload(); }}>FR</button><button className={locale === 'en' ? 'active' : ''} type="button" onClick={() => { document.documentElement.lang = 'en'; window.localStorage.setItem('trackcct-locale', 'en'); window.location.reload(); }}>EN</button></div><button className="primary-button" type="submit">{isRegistering ? t.createAccountAction : t.signIn}<ChevronRight size={14} /></button></div>
        {registrationAvailable && <button className="registration-toggle" type="button" onClick={() => onModeChange(isRegistering ? 'login' : 'register')}>{isRegistering ? t.backToLogin : t.createAccount}</button>}
        {demoAvailable && !isRegistering && <div style={{ marginTop: 16, borderTop: '1px solid #edf0ec', paddingTop: 14 }}><div className="form-hint" style={{ marginBottom: 9 }}>{t.roleSwitchHint}</div><div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{Object.values(DEMO_USERS).map((demo) => <button className="secondary-button" style={{ height: 29, fontSize: 8, flex: '1 1 45%' }} key={demo.role} type="button" onClick={() => onDemo(demo.role)}>{ROLE_LABELS[demo.role][locale]}</button>)}</div></div>}
      </form>
    </div>
  );
}

function DashboardView(props: {
  locale: Locale; t: ReturnType<typeof getMessages>; user: SessionUser; records: LocalRecord[]; audits: AuditEntry[];
  summary: ReturnType<typeof calculateIndicators>; direct: number; indirect: number; male: number; female: number; reviewCount: number;
  countries: string[]; countryFilter: string; setCountryFilter: (value: string) => void;
  periodRecords: LocalRecord[]; periodFilter: string; setPeriodFilter: (value: string) => void;
  preview: boolean; setPreview: (value: boolean) => void; activePeriod?: LocalRecord;
  onNavigate: (view: ViewKey) => void; onQuickAdd: (entity: EntityType) => void;
  onExport: () => void; showExportMenu: boolean; onExportKind: (kind: ExportKind) => void; canExport: boolean; maxReach: number; totalReach: number;
}) {
  const { locale, t, user, records, audits, summary, direct, indirect, male, female, reviewCount, countries, countryFilter, setCountryFilter, periodRecords, periodFilter, setPeriodFilter, preview, setPreview, activePeriod, onNavigate, onQuickAdd, onExport, showExportMenu, onExportKind, canExport, maxReach, totalReach } = props;
  const [showWelcome, setShowWelcome] = useState(true);
  const officialCount = records.filter((record) => isOfficialStatus(record.status) && !['pending', 'syncing', 'conflict'].includes(record.syncStatus ?? 'synced')).length;
  const directBarHeight = direct > 0 ? Math.max(8, Math.round((direct / maxReach) * 72)) : 0;
  const indirectBarHeight = indirect > 0 ? Math.max(8, Math.round((indirect / maxReach) * 72)) : 0;
  const reachGenderTotal = Math.max(male + female, 1);
  const pendingRecords = records.filter((record) => record.status === 'submitted').slice(0, 4);
  const latestAudit = audits.slice(0, 4);
  const baselineByMetric = (key: string) => records.find((record) => record.entityType === 'baselineMetrics' && record.indicatorKey === key);

  return (
    <>
      <div className="page-head">
        <div><div className="eyebrow">{locale === 'fr' ? 'SUIVI & APPRENTISSAGE' : 'MONITORING & LEARNING'}</div><h1 className="page-title">{t.dashboardTitle}</h1><p className="page-subtitle">{t.dashboardSubtitle}</p></div>
        <div className="page-actions">
          {countries.length > 1 && <select className="period-select" value={countryFilter || 'all'} onChange={(event) => setCountryFilter(event.target.value)} aria-label={t.countryScope}><option value="all">{t.allCountries}</option>{countries.map((country) => <option value={country} key={country}>{countryName(country, locale)}</option>)}</select>}
          {periodRecords.length > 0 && <select className="period-select" value={periodFilter} onChange={(event) => setPeriodFilter(event.target.value)} aria-label={t.reportingPeriod}>{periodRecords.map((period) => <option key={period.id} value={period.id}>{String(period.label ?? period.name)}</option>)}</select>}
          {canExport && <ExportMenu open={showExportMenu} onToggle={onExport} onSelect={onExportKind} t={t} />}
        </div>
      </div>

      {user.demo && showWelcome && <div className="welcome-banner"><div className="welcome-icon"><ShieldCheck size={18} /></div><div><h3>{t.welcome}</h3><p>{t.welcomeHint}</p></div><button className="welcome-close" type="button" aria-label={t.close} onClick={() => setShowWelcome(false)}><X size={15} /></button></div>}

      <div className="panel" style={{ marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '12px 15px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}><div className="welcome-icon" style={{ width: 29, height: 29, borderRadius: 9 }}><LockKeyhole size={14} /></div><div><div style={{ color: '#344b3d', fontSize: 10, fontWeight: 760 }}>{preview ? t.livePreview : t.officialData}</div><div className="kpi-note">{preview ? t.livePreviewHint : t.validatedOnly}</div></div></div>
        <button type="button" className={`secondary-button ${preview ? 'soft-button' : ''}`} style={{ height: 31, fontSize: 9 }} onClick={() => setPreview(!preview)}>{preview ? t.officialData : t.livePreview}<ChevronDown size={12} /></button>
      </div>

      <div className="metric-grid">
        {summary.map((item) => {
          const baseline = baselineByMetric(item.key);
          const baselineValue = Number(baseline?.value ?? 0);
          const change = baselineValue > 0 ? Math.round(((item.total - baselineValue) / baselineValue) * 100) : null;
          return <div className={`metric-card ${item.provisional ? 'provisional' : ''}`} key={item.key}>
            <div className="metric-top"><span className="metric-indicator">{item.key.toUpperCase()}</span>{item.provisional ? <span className="provisional-tag">{t.provisional}</span> : <span className="metric-change"><ArrowUpRight size={10} />{change === null ? (locale === 'fr' ? 'Nouveau' : 'New') : `${Math.abs(change)}%`}</span>}</div>
            <div className="metric-number">{item.total.toLocaleString(locale === 'fr' ? 'fr-FR' : 'en-GB')}</div>
            <div className="metric-label">{item.label}</div>
            <div className="metric-help">{indicatorDescription(item.key, t)}</div>
            <div className="metric-footer"><span>{baseline ? (locale === 'fr' ? 'Référence' : 'Baseline') : t.validated}</span><b>{baseline ? baselineValue.toLocaleString(locale === 'fr' ? 'fr-FR' : 'en-GB') : (item.provisional ? '—' : t.allValidated)}</b></div>
          </div>;
        })}
      </div>

      <div className="dashboard-grid">
        <div>
          <section className="panel">
            <div className="panel-head"><div><h2 className="panel-title">{t.reachOverview}</h2><p className="panel-caption">{t.reachOverviewHint} · {String(activePeriod?.label ?? t.periodAll)}</p></div><span className="top-chip" style={{ minHeight: 28 }}><CalendarDays size={12} />{activePeriod ? `${dateLabel(activePeriod.startDate, locale)} – ${dateLabel(activePeriod.endDate, locale)}` : t.periodAll}</span></div>
            <div className="reach-summary">
              <div>
                <div className="reach-total">{totalReach.toLocaleString(locale === 'fr' ? 'fr-FR' : 'en-GB')}<small>{t.reachTotalLabel}</small></div>
                <div className="gender-stack" role="img" aria-label={t.genderBreakdownHint}><span className="male-bar" style={{ width: `${Math.round((male / reachGenderTotal) * 100)}%` }} /><span className="female-bar" style={{ width: `${Math.round((female / reachGenderTotal) * 100)}%` }} /></div>
                <div className="gender-legend"><span><i className="legend-dot" style={{ background: '#789eb2' }} />{t.male}: {male}</span><span><i className="legend-dot" style={{ background: '#d88e70' }} />{t.female}: {female}</span></div>
                <p className="reach-note">{t.reachTotalHint}</p>
              </div>
            </div>
            <div className="chart" role="img" aria-label={t.chartHint}>
              <div className="chart-col">
                <span className="chart-value" style={{ bottom: `calc(${directBarHeight}% + 5px)` }}>{direct.toLocaleString(locale === 'fr' ? 'fr-FR' : 'en-GB')}</span>
                <div className="chart-bar" style={{ height: `${directBarHeight}%` }} />
                <span className="chart-label">{t.directReach}</span>
              </div>
              <div className="chart-col">
                <span className="chart-value" style={{ bottom: `calc(${indirectBarHeight}% + 5px)` }}>{indirect.toLocaleString(locale === 'fr' ? 'fr-FR' : 'en-GB')}</span>
                <div className="chart-bar secondary" style={{ height: `${indirectBarHeight}%` }} />
                <span className="chart-label">{t.indirectSpread}</span>
              </div>
            </div>
            <p className="panel-caption chart-note">{t.chartHint}</p>
          </section>

          <section className="panel activity-panel">
            <div className="panel-head"><div><h2 className="panel-title">{t.recentActivity}</h2><p className="panel-caption">{t.auditSubtitle}</p></div><button type="button" className="icon-button" onClick={() => onNavigate('audit')} aria-label={t.viewAll}><ChevronRight size={15} /></button></div>
            {latestAudit.length ? <div className="activity-list">{latestAudit.map((entry) => <div className="activity-row" key={entry.id}><div className="activity-mark"><CheckCheck size={12} /></div><div className="activity-copy"><strong>{entry.actorName}</strong> · {statusActionText(entry.action, locale)}<small>{ENTITY_LABELS[entry.entityType as EntityType]?.[locale] ?? entry.entityType} · {dateLabel(entry.createdAt, locale)} {entry.comment ? `· “${entry.comment}”` : ''}</small></div></div>)}</div> : <div className="queue-empty">{t.noRecords}</div>}
          </section>
        </div>

        <div>
          <section className="panel">
            <div className="panel-head"><div><h2 className="panel-title">{t.reviewQueue}</h2><p className="panel-caption">{locale === 'fr' ? 'Soumissions nécessitant une décision' : 'Submissions awaiting a decision'}</p></div><span className="queue-count">{reviewCount}</span></div>
            <div className="queue-list">
              {pendingRecords.length ? pendingRecords.map((record) => {
                const Icon = ICONS[record.entityType];
                return <button type="button" className="queue-row" key={record.id} onClick={() => onNavigate(record.entityType)} style={{ border: 0, background: 'transparent', textAlign: 'left', padding: 0 }}><div className="queue-icon"><Icon size={15} /></div><div className="queue-copy"><strong>{displayName(record)}</strong><small>{ENTITY_LABELS[record.entityType][locale]} · {countryName(record.countryCode, locale)}</small></div><ChevronRight size={13} color="#9aa59e" /></button>;
              }) : <div className="queue-empty">{t.noRecords}</div>}
            </div>
            <button type="button" onClick={() => onNavigate('churches')} className="secondary-button" style={{ width: '100%', justifyContent: 'center', marginTop: 14, height: 31 }}>{t.viewAll}<ChevronRight size={12} /></button>
          </section>

          <section className="panel" style={{ marginTop: 16 }}>
            <div className="panel-head"><div><h2 className="panel-title">{t.quickActions}</h2><p className="panel-caption">{locale === 'fr' ? 'Saisie rapide terrain' : 'Quick field entry'}</p></div><MoreHorizontal size={16} color="#9aa59e" /></div>
            <div style={{ display: 'grid', gap: 8 }}>
              {canCreate(user.role, 'churches') && <button type="button" className="secondary-button" style={{ justifyContent: 'flex-start', height: 39, padding: '0 11px' }} onClick={() => onQuickAdd('churches')}><div className="queue-icon" style={{ width: 25, height: 25 }}><Church size={13} /></div>{t.addChurch}<Plus size={13} style={{ marginLeft: 'auto' }} /></button>}
              {canCreate(user.role, 'reachEntries') && <button type="button" className="secondary-button" style={{ justifyContent: 'flex-start', height: 39, padding: '0 11px' }} onClick={() => onQuickAdd('reachEntries')}><div className="queue-icon" style={{ width: 25, height: 25, background: '#f8eee8', color: '#bd805d' }}><BarChart3 size={13} /></div>{t.addReach}<Plus size={13} style={{ marginLeft: 'auto' }} /></button>}
            </div>
          </section>

          <section className="panel" style={{ marginTop: 16, background: '#f8faf6' }}>
            <div style={{ display: 'flex', gap: 9, alignItems: 'flex-start' }}><div className="welcome-icon" style={{ width: 29, height: 29, borderRadius: 9 }}><ShieldCheck size={14} /></div><div><h2 className="panel-title" style={{ marginTop: 2 }}>{t.dataQuality}</h2><p className="panel-caption" style={{ lineHeight: 1.55 }}>{officialCount} {t.records.toLowerCase()} · {user.countryCodes.length} {t.countries.toLowerCase()}<br />{t.statusTooltip}</p></div></div>
          </section>
        </div>
      </div>
    </>
  );
}

function EntityView(props: {
  entity: EntityType; locale: Locale; t: ReturnType<typeof getMessages>; user: SessionUser; records: LocalRecord[];
  search: string; setSearch: (value: string) => void; statusFilter: string; setStatusFilter: (value: string) => void;
  onCreate: () => void; onEdit: (record: TrackRecord) => void; onTransition: (record: TrackRecord, status: ValidationStatus, comment?: string) => void;
  onExport: () => void; onExportKind: (kind: ExportKind) => void; showExportMenu: boolean; canExport: boolean; onLockPeriod: (record: TrackRecord) => void;
}) {
  const { entity, locale, t, user, records, search, setSearch, statusFilter, setStatusFilter, onCreate, onEdit, onTransition, onExport, onExportKind, showExportMenu, canExport, onLockPeriod } = props;
  const Icon = ICONS[entity];
  const createAllowed = canCreate(user.role, entity);
  const statusCount = records.filter((record) => record.status === 'submitted').length;
  return (
    <>
      <div className="page-head">
        <div><div className="eyebrow">{locale === 'fr' ? 'DONNÉES TERRAIN' : 'FIELD DATA'}</div><h1 className="page-title">{t[entity]}</h1><p className="page-subtitle">{entityDescription(entity, locale)}</p></div>
        <div className="page-actions">{canExport && <ExportMenu open={showExportMenu} onToggle={onExport} onSelect={onExportKind} t={t} />}{createAllowed && <button type="button" className="primary-button" onClick={onCreate}><Plus size={14} />{t.addRecord}</button>}</div>
      </div>
      {entity === 'reachEntries' && <div className="guidance-strip"><BookOpen size={14} /><div><strong>{t.indicator}</strong><span>{t.reachEntryPageHint} {t.griDefinitionNote}</span></div></div>}
      {entity === 'reportingPeriods' && <div className="alert-strip"><LockKeyhole size={14} />{locale === 'fr' ? 'Le verrouillage d’une période est réservé au validateur régional et exige un motif.' : 'Locking a reporting period is restricted to regional validators and requires a reason.'}</div>}
      <div className="filter-bar">
        <div className="searchbox"><Search size={14} /><input placeholder={t.search} value={search} onChange={(event) => setSearch(event.target.value)} /></div>
        <select className="filter-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label={t.status}>
          <option value="all">{t.allStatuses}</option>{STATUS_OPTIONS.map((status) => <option key={status} value={status}>{STATUS_LABELS[status][locale]}</option>)}
        </select>
        <span className="top-chip" style={{ minHeight: 34 }}><Icon size={12} />{records.length} {t.records.toLowerCase()}</span>
        {statusCount > 0 && <span className="top-chip" style={{ minHeight: 34, color: '#9b793b' }}><Clock3 size={12} />{statusCount} {t.pendingReview.toLowerCase()}</span>}
      </div>
      <section className="panel table-panel">
        {records.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>{entity === 'trainersFacilitators' ? t.fullName : t.name}</th><th>{t.country}</th><th>{entity === 'reportingPeriods' ? t.startDate : t.reportingDate}</th><th>{t.type}</th><th>{t.status}</th><th>{locale === 'fr' ? 'Synchronisation' : 'Sync'}</th><th>{t.actions}</th></tr></thead>
          <tbody>{records.map((record) => {
            const name = displayName(record);
            const sub = entity === 'churches' ? String(record.communityName ?? record.district ?? '') : entity === 'reachEntries' ? optionLabel(String(record.indicatorType ?? ''), locale) : entity === 'trainersFacilitators' ? optionLabel(String(record.roleType ?? ''), locale) : entity === 'reportingPeriods' ? `${dateLabel(record.startDate, locale)} – ${dateLabel(record.endDate, locale)}` : String(record.affiliationNameSnapshot ?? record.locationType ?? record.level ?? record.indicatorKey ?? record.groupType ?? '');
            const typeValue = entity === 'reachEntries' ? String(record.indicatorType ?? '') : entity === 'churches' ? String(record.locationType ?? '') : entity === 'trainersFacilitators' ? String(record.gender ?? '') : entity === 'reportingPeriods' ? (record.isLocked ? t.locked : t.unlocked) : String(record.level ?? record.affiliationType ?? record.unit ?? record.groupType ?? '—');
            const status = record.status as ValidationStatus | undefined;
            const mayEdit = canEdit(user.role, entity, record);
            const nextStatus = status === 'draft' || status === 'changes_requested' ? 'submitted' : status === 'submitted' && user.role === 'country_me_focal' ? 'country_validated' : status === 'country_validated' && user.role === 'regional_validator' ? 'regional_validated' : null;
            const requestChangesAllowed = status === 'submitted' && user.role === 'country_me_focal' || status === 'country_validated' && user.role === 'regional_validator';
            const canLock = entity === 'reportingPeriods' && user.role === 'regional_validator';
            return <tr key={record.id}>
              <td><div className="record-primary"><div className="record-avatar">{initials(name)}</div><div><div>{name}</div><small style={{ color: '#9aa49d', fontSize: 8, display: 'block', marginTop: 3 }}>{sub}</small></div></div></td>
              <td>{countryName(record.countryCode, locale)}</td>
              <td>{dateLabel(entity === 'reportingPeriods' ? record.startDate : entity === 'baselineMetrics' ? record.baselineDate : record.reportingDate, locale)}</td>
              <td>{optionLabel(typeValue, locale)}</td>
              <td>{status ? <span className={`status-pill status-${status}`}>{STATUS_LABELS[status][locale]}</span> : <span className="status-pill status-country_validated">{record.isLocked ? t.locked : t.unlocked}</span>}</td>
              <td><SyncLabel status={record.syncStatus} t={t} /></td>
              <td><div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                {mayEdit && <button type="button" className="row-icon icon-button" aria-label={t.edit} title={t.edit} onClick={() => onEdit(record)}><FileText size={13} /></button>}
                {nextStatus && canTransition(user.role, status, nextStatus) && <button type="button" className="row-action" onClick={() => {
                  let comment: string | undefined;
                  if (nextStatus === 'country_validated') comment = undefined;
                  if (nextStatus === 'regional_validated') comment = undefined;
                  onTransition(record, nextStatus, comment);
                }}>{nextStatus === 'submitted' ? <><Send size={11} />{t.submit}</> : nextStatus === 'country_validated' ? <><BadgeCheck size={11} />{t.validateCountry}</> : <><ShieldCheck size={11} />{t.validateRegion}</>}</button>}
                {requestChangesAllowed && <button type="button" className="row-icon icon-button" title={t.requestChanges} aria-label={t.requestChanges} onClick={() => { const comment = window.prompt(t.comment); if (comment) onTransition(record, 'changes_requested', comment); }}><MessageCircle size={13} /></button>}
                {canLock && <button type="button" className="row-icon icon-button" title={record.isLocked ? t.unlocked : t.lockPeriod} aria-label={record.isLocked ? t.unlocked : t.lockPeriod} onClick={() => onLockPeriod(record)}><LockKeyhole size={13} /></button>}
                {!mayEdit && !nextStatus && !requestChangesAllowed && !canLock && <span className="row-action" style={{ opacity: .7 }}><ShieldCheck size={11} />{locale === 'fr' ? 'Lecture' : 'View'}</span>}
              </div></td>
            </tr>;
          })}</tbody>
        </table></div> : <div className="empty-state"><Icon size={29} strokeWidth={1.5} color="#92a598" /><strong>{t.noRecords}</strong><small>{t.noRecordsHint}</small>{createAllowed && <button type="button" className="primary-button" style={{ margin: '16px auto 0' }} onClick={onCreate}><Plus size={13} />{t.addRecord}</button>}</div>}
      </section>
    </>
  );
}

function AuditView({ locale, t, logs }: { locale: Locale; t: ReturnType<typeof getMessages>; logs: AuditEntry[] }) {
  return <>
    <div className="page-head"><div><div className="eyebrow">{locale === 'fr' ? 'TRAÇABILITÉ' : 'ACCOUNTABILITY'}</div><h1 className="page-title">{t.auditTrail}</h1><p className="page-subtitle">{t.auditSubtitle}</p></div><span className="top-chip"><ShieldCheck size={13} />{logs.length} {t.records.toLowerCase()}</span></div>
    <section className="panel table-panel">{logs.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>{t.date}</th><th>{t.actor}</th><th>{t.actions}</th><th>{t.entity}</th><th>{t.country}</th><th>{t.comment}</th></tr></thead><tbody>{logs.map((entry) => <tr key={entry.id}><td>{dateLabel(entry.createdAt, locale)}</td><td><div className="record-primary"><div className="record-avatar">{initials(entry.actorName)}</div>{entry.actorName}</div></td><td><span className="status-pill status-country_validated">{statusActionText(entry.action, locale)}</span></td><td>{ENTITY_LABELS[entry.entityType as EntityType]?.[locale] ?? entry.entityType}</td><td>{countryName(entry.countryCode, locale)}</td><td style={{ whiteSpace: 'normal', maxWidth: 270 }}>{entry.comment ?? '—'}</td></tr>)}</tbody></table></div> : <div className="empty-state"><ClipboardCheck size={28} /><strong>{t.noRecords}</strong><small>{t.noRecordsHint}</small></div>}</section>
  </>;
}

function RecordModal({ entity, record, user, records, locale, t, onClose, onSave }: { entity: EntityType; record: TrackRecord | null; user: SessionUser; records: LocalRecord[]; locale: Locale; t: ReturnType<typeof getMessages>; onClose: () => void; onSave: (values: Record<string, unknown>) => void }) {
  const [values, setValues] = useState<Record<string, unknown>>(() => ({ ...defaultForm(entity, user), ...(record ?? {}) }));
  const fields = useMemo(() => {
    const common: FormField[] = entity === 'reportingPeriods' || entity === 'baselineMetrics' ? [{ key: 'countryCode', kind: 'select', options: user.countryCodes }] : [{ key: 'countryCode', kind: 'select', options: user.countryCodes }, { key: 'reportingDate', kind: 'date' }];
    return [...common, ...FORM_FIELDS[entity]];
  }, [entity, user.countryCodes]);

  function update(key: string, value: unknown) {
    setValues((current) => ({
      ...current,
      [key]: value,
      ...(entity === 'participantGroups' && key === 'churchId' ? { initiativeId: '' } : {}),
      ...(entity === 'churches' && key === 'affiliationType' ? { affiliationId: '' } : {}),
      ...(entity === 'reachEntries' && key === 'deduplicationMethod' && value === 'mutually_exclusive' ? { overlapMale: '', overlapFemale: '' } : {}),
    }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed: Record<string, unknown> = { ...values };
    for (const field of fields) parsed[field.key] = serializeFormValue(values[field.key], field.kind);
    if (entity === 'reachEntries') {
      parsed.name = `${optionLabel(String(parsed.indicatorType), locale)} · ${String(parsed.groupLabel ?? t.group)}`;
    }
    if (entity === 'trainersFacilitators') parsed.name = parsed.fullName;
    if (entity === 'trainingSessions') {
      parsed.total = Number(parsed.attendanceMale ?? 0) + Number(parsed.attendanceFemale ?? 0);
      parsed.name = parsed.topic;
    }
    if (entity === 'reportingPeriods') parsed.name = parsed.label;
    if (entity === 'facilitationActivities') parsed.name = parsed.activityType;
    if (entity === 'churches') {
      const linkedType = parsed.affiliationType === 'denomination' ? 'denominations' : parsed.affiliationType === 'network' ? 'networks' : parsed.affiliationType === 'tto' ? 'theologicalOrgs' : null;
      const linkedRecord = linkedType ? records.find((item) => item.entityType === linkedType && item.id === parsed.affiliationId) : undefined;
      parsed.affiliationNameSnapshot = linkedRecord ? displayName(linkedRecord) : '';
      if (!linkedType || !parsed.affiliationId) parsed.affiliationId = null;
    }
    if (entity === 'reachEntries') {
      const church = records.find((item) => item.entityType === 'churches' && item.id === parsed.churchId);
      parsed.churchNameSnapshot = church ? displayName(church) : '';
      const facilitator = records.find((item) => item.entityType === 'trainersFacilitators' && item.id === parsed.facilitatorId);
      parsed.facilitatorSnapshot = facilitator ? displayName(facilitator) : '';
      if (!parsed.churchId) parsed.churchId = null;
      if (!parsed.facilitatorId) parsed.facilitatorId = null;
    }
    onSave(parsed);
  }

  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="record-modal-title">
      <div className="modal-head"><div><div className="eyebrow" style={{ marginBottom: 5 }}>{record ? t.edit : t.addRecord}</div><h2 id="record-modal-title">{record ? `${t.edit} · ${t[entity]}` : `${t.addRecord} · ${t[entity]}`}</h2><p>{t.saveOfflineTip}</p></div><button className="icon-button" type="button" aria-label={t.close} onClick={onClose}><X size={15} /></button></div>
      <form className="modal-body" onSubmit={submit}>
        <div className="form-grid">
          {fields.map((field) => {
            const label = fieldKeyLabel(field.key, locale);
            const value = values[field.key];
            const full = field.full || field.kind === 'textarea';
            const isOverlapInput = entity === 'reachEntries' && (field.key === 'overlapMale' || field.key === 'overlapFemale');
            const verifiedOverlap = values.deduplicationMethod === 'verified_overlap';
            const required = Boolean(field.required || (isOverlapInput && verifiedOverlap));
            const disabled = isOverlapInput && !verifiedOverlap;
            const placeholder = fieldPlaceholder(entity, field.key, t);
            const currentChurchId = String(values.churchId ?? '');
            const suggestions = entity === 'reachEntries' && field.key === 'groupLabel'
              ? records.filter((row) => row.entityType === 'participantGroups' && (!currentChurchId || row.churchId === currentChurchId))
              : entity === 'reachEntries' && field.key === 'initiativeLabel'
                ? records.filter((row) => row.entityType === 'initiatives' && (!currentChurchId || row.churchId === currentChurchId))
                : [];
            const suggestionListId = `field-${field.key}-suggestions`;
            let options: Array<{ value: string; label: string }> = (field.options ?? []).map((option) => ({ value: option, label: optionLabel(option, locale) }));
            if (!field.options && field.key === 'churchId') options = records.filter((row) => row.entityType === 'churches').map((row) => ({ value: row.id, label: displayName(row) }));
            if (!field.options && field.key === 'facilitatorId') options = records.filter((row) => row.entityType === 'trainersFacilitators').map((row) => ({ value: row.id, label: displayName(row) }));
            if (!field.options && field.key === 'initiativeId') {
              options = records.filter((row) => row.entityType === 'initiatives' && (!currentChurchId || row.churchId === currentChurchId)).map((row) => ({ value: row.id, label: displayName(row) }));
            }
            if (!field.options && field.key === 'affiliationId') {
              const linkedType = values.affiliationType === 'denomination' ? 'denominations' : values.affiliationType === 'network' ? 'networks' : values.affiliationType === 'tto' ? 'theologicalOrgs' : null;
              options = linkedType ? records.filter((row) => row.entityType === linkedType).map((row) => ({ value: row.id, label: displayName(row) })) : [];
            }
            return <div key={field.key} className={`form-field ${full ? 'full' : ''}`}>
              {field.kind === 'checkbox' ? <label className="form-checkbox"><input type="checkbox" checked={Boolean(value)} onChange={(event) => update(field.key, event.target.checked)} />{label}</label> : <><label htmlFor={`field-${field.key}`}>{label}{required ? ' *' : ''}</label>
                {field.kind === 'select' ? <select className="form-select" id={`field-${field.key}`} required={required} value={String(value ?? '')} onChange={(event) => update(field.key, event.target.value)}>{!required && <option value="">{field.key === 'initiativeId' ? t.selectInitiative : '—'}</option>}{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select> : field.kind === 'textarea' ? <textarea className="form-textarea" id={`field-${field.key}`} placeholder={placeholder} value={String(value ?? '')} onChange={(event) => update(field.key, event.target.value)} /> : <><input className="form-input" id={`field-${field.key}`} list={suggestions.length ? suggestionListId : undefined} placeholder={placeholder} required={required} disabled={disabled} type={field.kind} min={field.kind === 'number' ? 0 : undefined} step={field.kind === 'number' ? 1 : undefined} value={String(value ?? '')} onChange={(event) => update(field.key, event.target.value)} />{suggestions.length > 0 && <datalist id={suggestionListId}>{suggestions.map((row) => <option key={row.id} value={displayName(row)} />)}</datalist>}</>}
                {field.hint && <div className="form-hint">{field.hint === 'gross' ? t.grossHint : field.hint === 'overlap' ? (verifiedOverlap ? t.overlapHint : t.overlapOffHint) : field.hint === 'dedupe' ? t.dedupeHint : t[field.hint as keyof typeof t]}</div>}
                {entity === 'reachEntries' && field.key === 'indicatorType' && <div className="form-hint"><strong>{values.indicatorType === 'gri2_direct' ? t.directReach : t.indirectSpread}:</strong> {values.indicatorType === 'gri2_direct' ? t.gri2Help : t.gri3Help}<br />{t.griDefinitionNote}</div>}
                {entity === 'reachEntries' && (field.key === 'groupLabel' || field.key === 'initiativeLabel') && <div className="form-hint">{t.existingSuggestionsHint}</div>}
                {entity === 'participantGroups' && field.key === 'initiativeId' && <div className="form-hint">{t.selectInitiativeHint}</div>}
              </>}
            </div>;
          })}
        </div>
        {entity === 'reachEntries' && <div className="alert-strip" style={{ marginTop: 14 }}><CircleAlert size={14} /><span>{t.netUnique}: {t.male.toLowerCase()} {Math.max(0, Number(values.grossMale ?? 0) - (values.deduplicationMethod === 'verified_overlap' ? Number(values.overlapMale ?? 0) : 0))} · {t.female.toLowerCase()} {Math.max(0, Number(values.grossFemale ?? 0) - (values.deduplicationMethod === 'verified_overlap' ? Number(values.overlapFemale ?? 0) : 0))}. {t.netCountHint}</span></div>}
        <div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>{t.cancel}</button><button type="submit" className="primary-button"><Check size={13} />{t.save}</button></div>
      </form>
    </div>
  </div>;
}

function ExportMenu({ open, onToggle, onSelect, t }: { open: boolean; onToggle: () => void; onSelect: (kind: ExportKind) => void; t: ReturnType<typeof getMessages> }) {
  return <div style={{ position: 'relative' }}>
    <button type="button" className="secondary-button" onClick={onToggle}><Download size={13} />{t.export}<ChevronDown size={12} /></button>
    {open && <div style={{ position: 'absolute', right: 0, top: 42, width: 165, zIndex: 25, background: '#fff', border: '1px solid #e7ece5', borderRadius: 11, padding: 5, boxShadow: '0 12px 35px #163c321a' }}>
      <button type="button" className="nav-item" style={{ color: '#52675b', padding: '9px 10px' }} onClick={() => onSelect('xlsx')}><FileSpreadsheet size={14} />XLSX</button>
      <button type="button" className="nav-item" style={{ color: '#52675b', padding: '9px 10px' }} onClick={() => onSelect('csv')}><FileText size={14} />CSV</button>
      <button type="button" className="nav-item" style={{ color: '#52675b', padding: '9px 10px' }} onClick={() => onSelect('json')}><FileJson2 size={14} />JSON backup</button>
    </div>}
  </div>;
}

function SyncLabel({ status, t }: { status: TrackRecord['syncStatus']; t: ReturnType<typeof getMessages> }) {
  if (status === 'pending' || status === 'syncing') return <span className="sync-state pending"><Cloud size={11} />{status === 'syncing' ? t.syncing : t.pendingSync}</span>;
  if (status === 'conflict') return <span className="sync-state conflict"><CircleAlert size={11} />{t.conflict}</span>;
  return <span className="sync-state"><Check size={11} />{t.synced}</span>;
}

function statusActionText(action: string, locale: Locale) {
  const fr: Record<string, string> = { created: 'a créé une entrée', updated: 'a modifié une entrée', submitted: 'a soumis une entrée', country_validated: 'a validé au pays', regional_validated: 'a validé au niveau régional', changes_requested: 'a demandé des corrections', draft: 'a enregistré un brouillon' };
  const en: Record<string, string> = { created: 'created a record', updated: 'updated a record', submitted: 'submitted a record', country_validated: 'country-validated a record', regional_validated: 'regionally validated a record', changes_requested: 'requested changes', draft: 'saved a draft' };
  return (locale === 'fr' ? fr : en)[action] ?? action.replace(/_/g, ' ');
}

function entityDescription(entity: EntityType, locale: Locale) {
  const descriptions: Record<EntityType, { fr: string; en: string }> = {
    churches: { fr: 'Profils d’églises, étapes CCMP et initiatives locales.', en: 'Church profiles, CCMP stages, and local initiatives.' },
    denominations: { fr: 'Dénominations et engagement dans la transformation communautaire.', en: 'Denominations and community transformation engagement.' },
    networks: { fr: 'Réseaux d’églises et couverture de la transformation.', en: 'Church networks and transformation coverage.' },
    theologicalOrgs: { fr: 'Écoles et organisations théologiques impliquées dans le CCMP.', en: 'Theological schools and organisations involved in CCMP.' },
    trainersFacilitators: { fr: 'Formateurs, facilitateurs et mobilisation des églises.', en: 'Trainers, facilitators, and church mobilisation.' },
    reachEntries: { fr: 'Portée directe et diffusion indirecte avec déduplication vérifiée.', en: 'Direct reach and indirect spread with verified deduplication.' },
    reportingPeriods: { fr: 'Fenêtres de rapport et verrouillage des périodes finalisées.', en: 'Reporting windows and locks for finalized periods.' },
    baselineMetrics: { fr: 'Valeurs de référence pour les comparaisons GRI.', en: 'Baseline values used for GRI comparisons.' },
    trainingSessions: { fr: 'Sessions de formation, facilitateurs et participation.', en: 'Training sessions, facilitators, and attendance.' },
    facilitationActivities: { fr: 'Étapes et activités de facilitation communautaire.', en: 'Community facilitation steps and activities.' },
    participantGroups: { fr: 'Groupes participants reliés aux initiatives locales.', en: 'Participant groups linked to local initiatives.' },
    initiatives: { fr: 'Initiatives CCMP et actions de transformation.', en: 'CCMP initiatives and transformation actions.' },
  };
  return descriptions[entity][locale];
}
