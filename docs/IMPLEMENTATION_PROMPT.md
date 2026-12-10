# TrackCCT — Prompt principal d’implémentation

> **À quoi sert ce fichier ?** Ce prompt est destiné à un agent de développement chargé de construire l’application dans ce dépôt. Il conserve le contexte CCT/CCMP et GRI 1–5, tout en ajoutant des critères vérifiables de sécurité, de synchronisation hors ligne, de déploiement et d’essai terrain. Le prompt opérationnel est en anglais pour rester proche du brief technique d’origine ; l’application et sa documentation destinées aux utilisateurs doivent être en français et en anglais.

---

## Master prompt — copy from here

### Role and mission

Act as a senior full-stack, mobile-first software architect and implementation engineer. Build a complete, runnable, production-oriented **bilingual (French / English), offline-first Progressive Web App** for **CCT (Church and Community Transformation / CCMP) and Global Reach Indicators (GRI 1–5)** in the existing Git repository.

This is an implementation task, not a request for another proposal: inspect the repository, then implement the application, tests, documentation, and deployment path. Do not stop after producing a plan, wireframes, or isolated code snippets. Preserve useful existing work and data; make incremental changes rather than replacing files wholesale. Do not commit, push, or change branches unless explicitly asked.

Keep the domain context and the six roles below. Do not silently rename indicators, remove required fields, change validation statuses, or invent official measurement rules. Where the brief does not define an exact metric or policy, implement a clearly marked, configurable provisional rule, document the assumption, and make it easy for the project team to confirm or correct it after a field trial.

### Product principles

- Design for phones first, including modest devices, intermittent connectivity, low bandwidth, and users who need clear, large touch targets.
- The application must remain useful offline after its first successful load. Clearly distinguish locally saved, pending-to-sync, synced, and conflicted data.
- Use synthetic demo data only. Do not seed real beneficiary names, contact details, or other personally identifying information.
- Make every official indicator traceable to its source records, selected period, country, status filter, and documented calculation rule.
- Never claim that a deployment, migration, or test succeeded unless it was actually run and verified.

### Required architecture and stack

- **Frontend/PWA:** Next.js App Router, TypeScript with strict checking, Tailwind CSS, web app manifest, and a service worker for the app shell and static assets.
- **Offline storage:** Dexie over IndexedDB, with versioned local schema migrations, a durable outbox/sync queue, and a conflict-resolution view.
- **Backend:** Next.js Route Handlers exposing a clean REST API. Enforce authorization and validation on the server, not just in the UI.
- **Database:** Prisma and PostgreSQL using a currently supported Prisma release and its required PostgreSQL driver adapter. Provide a local development database with Docker Compose and a guarded seed script so a developer can start the app without a hosted database. Do not present an in-memory mock as production persistence.
- **Validation:** Zod schemas shared or kept consistent across forms, API inputs, and domain types.
- **Exports:** `.xlsx` using `xlsx` or a security-patched, API-compatible SheetJS fork, CSV, and versioned JSON backup. Do not parse uploaded workbooks unless a separately reviewed import flow requires it. All exports must use the same tested aggregation logic as the dashboard.
- Use compatible, maintained dependencies and keep the dependency set focused. Put application code under `src/` and keep the repository easy to understand.

### Authentication, roles, and scope security

Implement a server-verified session/authentication layer that can be used in production. Use secure, HTTP-only, SameSite cookies (or an equivalent established session mechanism), protect state-changing requests against CSRF, and never trust a role or user ID supplied by the browser. If passwords are supported, store only a modern password hash. Provide a documented, secure production user-bootstrap procedure; never hard-code production credentials or secrets.

Provide quick-switch demo accounts for all six roles **only in development**. The switcher and demo-login endpoint must be disabled server-side in production, even if a user manually calls the API. Seeded demo users must be synthetic; the seed script must refuse to create demo accounts whenever `NODE_ENV=production`, with no routine override that could accidentally enable them.

Enforce both role permissions and assigned country/entity scope in every API read and write. The UI may hide unavailable actions for usability, but UI hiding is not authorization.

Roles and intended capabilities:

1. **`trainer` (Formateur / Master Trainer / Trainer):** creates and updates training, trainer/facilitator, and church-mobilization records within the assigned scope; submits records for review.
2. **`facilitator` (Facilitateur):** records church/community facilitation steps, groups, initiatives, and direct/indirect reach or sampling entries; submits records for review.
3. **`church_leader` (Leader d’Église):** views and updates their assigned local church profile, CCMP stage, initiatives, and participant information; submits records for review.
4. **`field_collector` (Collecteur terrain):** performs fast mobile-first offline entry for churches, facilitators, denominations, networks, TTOs, and reach/sampling; submits records for review.
5. **`country_me_focal` (Point focal pays M&E):** manages country data quality, duplicate resolution, reporting periods and baselines, exports reports, and transitions submitted records to `country_validated` or `changes_requested`.
6. **`regional_validator` (Validateur régional):** reviews country-validated records across countries, performs final approval to `regional_validated`, views consolidated GRI 1–5 summaries, and locks finalized reporting periods.

There is no seventh business role. If a technical bootstrap account is needed, keep it out of normal data-entry permissions and document it separately.

### Domain model and compatibility requirements

Create aligned TypeScript types, Zod schemas, Prisma models, and Dexie tables for the required entities below. Preserve all named fields. Add relations and indexes where useful, but retain compatibility with the supplied tracking-sheet fields. Use UUIDs generated on the client for offline-created records. Store reporting dates as date-only values (not browser-local timestamps); validate non-negative whole-number counts and sensible year ranges. Use ISO 3166-1 alpha-2 country codes.

Use the exact validation-status union:

`'draft' | 'submitted' | 'changes_requested' | 'country_validated' | 'regional_validated'`.

Each workflow record must carry the applicable `status`, `createdById`, `validatedByCountryId`, `validatedByRegionId`, timestamps, `version`, and audit/workflow metadata. Keep device sync metadata (`syncStatus`, `deviceId`, client mutation ID, etc.) in the local sync model where appropriate; do not let a client overwrite server-authoritative audit fields.

1. **`Denomination` — GRI 4 denominations:** `id`, `countryCode`, `reportingDate`, `name`, `totalMemberChurches`, `activeCctChurches`, `fundedByTearfund`, `selfFundedScaling`, `yearBeganEngagement`, `trackProjectNumber`, `notes`, `status`, `createdById`, `validatedByCountryId`, `validatedByRegionId`.
2. **`ChurchNetwork` — GRI 4 church networks:** `id`, `countryCode`, `reportingDate`, `name`, `associatedDenominationsCount`, `activeDenominationsInCct`, `activeChurchesInCct`, `fundedByTearfund`, `selfFundedScaling`, `yearBeganEngagement`, `trackProjectNumber`, `notes`, plus workflow and audit fields.
3. **`TheologicalOrg` — GRI 5 theological organisations:** `id`, `countryCode`, `reportingDate`, `name`, `level` (`local_district | national | regional`), `region`, `country`, `district`, `locationType` (`rural | urban`), `annualStudentsCount`, `cctTrainedStudentsCount`, `churchesReachedByGraduates`, `fundedByTearfund`, `selfFundedScaling`, `engagedIntegralMissionOnly`, `teachesCctInCurriculum`, `yearBeganEngagement`, `trackProjectNumber`, `notes`, plus workflow and audit fields.
4. **`Church` — GRI 1 churches:** `id`, `countryCode`, `reportingDate`, `name`, `province`, `district`, `communityName`, `locationType` (`rural | urban`), `estimatedMembership`, `affiliationType` (`denomination | network | tto | none`), `affiliationId`, `affiliationNameSnapshot`, `activeWithTfSupport`, `catalysedOrInfluencedByTf`, `ccmpStageReached`, `yearBeganEngagement`, `directParticipantsCount`, `initiativesSummary`, `widerCommunityBeneficiaries`, `storyOfChangeUrl`, `trackProjectNumber`, `notes`, `ccmpStagesAndInitiatives` (`string[]`), plus workflow and audit fields. Validate affiliation references and preserve the name snapshot for historical exports.
5. **`TrainerFacilitator` — trainers and facilitators:** `id`, `countryCode`, `reportingDate`, `fullName`, `gender` (`male | female`), `mobilizedChurchesNames`, `mobilizedChurchesCount`, `affiliatedOrgType`, `affiliationNameSnapshot`, `roleType` (`master_trainer | trainer | facilitator`), `activeWithTfSupport`, `catalysedByTf`, `isActiveLast12Months`, `yearBeganEngagement`, `otherCps` (`{ ees: boolean; rps: boolean; c2r: boolean }`), `otherThematicAreas` (`{ sgbv: boolean; shgs: boolean; drr: boolean; other: boolean; otherName?: string }`), `trackProjectNumber`, `notes`, plus workflow and audit fields. Where normalized church links are added, retain the supplied names/count for imports or historical snapshots and avoid counting both representations.
6. **`ReachSamplingEntry` — GRI 2 direct reach and GRI 3 indirect spread:** include at least `id`, `countryCode`, `reportingDate`, `male`, `female`, computed `total`, `comments`, workflow and audit fields. Add an explicit indicator kind (`gri2_direct` or `gri3_indirect`), reporting-period link, relevant church/facilitator/group/initiative links or snapshots, and a recorded deduplication method. `total` must always equal `male + female`; do not accept contradictory totals. Keep direct reach and indirect spread separate in forms, exports, and summaries.
7. **`ReportingPeriod` and `BaselineMetric` — summary sheet:** `ReportingPeriod` includes `id`, `countryCode`, `label`, `startDate`, `endDate`, and `isLocked`; validate date order and date-window membership. `BaselineMetric` includes country, indicator key, baseline value and/or gender breakdown where applicable, baseline date/period, unit, source, and notes. Keep baseline comparisons date-window aware and avoid Excel formula errors.
8. **`AuditLog`:** record actor, action, entity type and ID, timestamp, comment/reason, and the version/changed fields needed to explain create, edit, submit, request-changes, country-validation, regional-validation, lock, and any authorized reopen. Append audit events in the same database transaction as the operation. Do not allow ordinary clients to edit or delete audit history.

Training records, facilitation steps, participant groups, and initiatives are part of the requested field workflow even though they are not all listed as core entities. Add small normalized supporting models where needed (for example, `TrainingSession`, `FacilitationActivity`, and `ParticipantGroup`/`Initiative`); link them to the relevant trainer/facilitator, church, reporting period, and reach entries. A training session should at minimum retain its date/period, topic or type, trainer/facilitator links, participating churches, notes, and attendance counts if collected; derive any total from its disaggregated counts. Do not count training attendance toward GRI 2 unless an approved measurement rule explicitly says to. Do not silently omit these workflows or overload free-text fields when a relation is needed.

### Reach deduplication and metric integrity

The brief requires a calculator that prevents a person reached through multiple groups or initiatives from being counted more than once. Aggregate counts alone cannot reveal who overlaps, and subtracting every pairwise overlap can undercount people who appear in three or more groups. Therefore:

- Implement an explicit, explainable deduplication flow. Prefer mutually exclusive group counts or a sequential-union method in which each new group records the **verified number already present in the previously counted union**, separately for male and female counts; calculate `net = gross - verifiedOverlap` and reject negative values.
- If another method is implemented, prove with tests that it handles three-or-more overlapping groups without double subtraction. Do not claim deduplication is exact when the source data cannot support that claim.
- Do not require names, phone numbers, or other beneficiary PII for deduplication. If opaque participant tokens are offered, make them optional, non-reversible, scoped, and documented; never present them as a substitute for consent or local data-protection policy.
- Show gross count, overlap adjustment, net unique count, method, and any unverified warning in the UI and audit trail.
- Treat `Church.directParticipantsCount` and `Church.widerCommunityBeneficiaries` as compatibility/reporting fields unless the team confirms otherwise. Do not sum those snapshots together with `ReachSamplingEntry` totals. Document the single source of truth used by each GRI roll-up.

### Validation workflow and RBAC rules

Implement workflow transitions on the server as explicit commands, not as arbitrary client updates to `status`. Use this default state machine unless the existing repository contains an approved policy:

- `draft → submitted` by an authorized operational role in scope.
- `changes_requested → submitted` by the responsible operational role after correction.
- `submitted → changes_requested` or `submitted → country_validated` by `country_me_focal` in the assigned country.
- `country_validated → regional_validated` by `regional_validator`.
- `country_validated → changes_requested` may be used by `regional_validator` when a correction is needed; require a comment.
- `regional_validated` is final and read-only in normal operation. If corrections to a finalized record are required, use an explicit, role-restricted, reason-required reopen/correction path and write an audit event; never silently edit finalized data.

For every transition, verify actor, role, country/entity scope, current status, period lock, and optimistic-concurrency version. Require a reason/comment for `changes_requested`, final-period lock, and reopen. A failed transition must return a localized, actionable error and leave both data and audit history unchanged. Do not make a record `validated` merely because the UI button was pressed.

Only `country_validated` and `regional_validated` records count toward the default **official validated totals**. Allow configurable status filters and live/draft previews, but label previews as unvalidated and show official totals separately. A locked reporting period must reject edits and sync writes server-side. A regional validator may lock a finalized period only after seeing a confirmation summary of its records; any authorized reopen must be explicit and audited.

### Offline-first storage and synchronization

Implement a durable sync queue with local `syncStatus: 'pending' | 'syncing' | 'synced' | 'conflict'`, `version`, `updatedAt`, and `deviceId` metadata. At minimum:

- Save a form and its outbox operation atomically in IndexedDB before showing success to the user. Generate stable IDs and idempotency/mutation IDs on the client.
- Sync automatically when connectivity returns and provide a visible **Sync Now** action. Show online/offline status, pending count, last successful sync, and per-record errors.
- Support pull and push with pagination/cursors and retry with backoff. Re-check actual requests; `navigator.onLine` alone is not proof of connectivity.
- Make server writes idempotent. Use optimistic concurrency (`version`) and return a conflict when the server has a newer or incompatible record. Never silently apply last-write-wins to field data.
- Mark conflicts visibly and provide a safe compare/resolve flow that preserves the server version and the local draft until a human resolves it. Log the resolution.
- Workflow transitions and official validation are server-authoritative. An offline submission may be queued, but it is not validated or included in official totals until the server accepts it.
- Scope local data by signed-in user/country as far as practical. Explain shared-device risks and provide a safe sign-out/local-data policy.
- Use Dexie schema upgrades; do not discard unsynced local data during an upgrade.

The service worker should cache the application shell, manifest, and versioned static assets only. Never cache authenticated API responses, exports, tokens, or private record data in the service-worker HTTP cache. Include an offline fallback and verify that install/update behavior works over HTTPS in production and localhost in development.

### API, auditing, and security

Create versionable, documented REST endpoints for authentication/session, entity CRUD, workflow transitions, sync push/pull, reporting-period/baseline management, audit history, exports, and health/readiness. Use Zod on every untrusted request, enforce pagination limits, use consistent error shapes, and return appropriate HTTP status codes (including `401`, `403`, `409`, and `422`). Keep database mutations and their audit events transactional. Do not expose stack traces, secrets, or other countries’ data in API errors.

Use server-side authorization helpers shared by Route Handlers. Protect sensitive operations with CSRF-safe session handling, secure cookies, input/output encoding, and sensible rate limiting on login/bootstrap endpoints. Do not cache private API responses. Never put secrets in source, seed fixtures, URLs, logs, screenshots, or example data. Provide `.env.example` with placeholders only.

### Bilingual UX and required views

French is the default locale; users can switch between **FR** and **EN** at any time from the top bar. Keep all user-facing strings—including navigation, field labels, validation errors, helper text, workflow states, empty/loading/offline/conflict states, accessibility labels, and exports—in both locales. Use localized dates and numbers. Missing translation keys should be caught by tests or CI rather than silently falling back to English.

The mobile-first top bar must include language switcher, current role/user (and development-only role switcher), session state, online/offline badge, pending-sync counter, and **Sync Now**.

Implement these usable routes/views, with permission-aware actions and responsive forms/lists:

- Dashboard with reporting-period and validation-status filters, GRI 1–5 cards, relevant gender breakdowns, baseline comparison where configured, and one-click XLSX export. Distinguish official validated totals from live/unvalidated previews.
- Dedicated data entry/list/detail views for Churches, Denominations, Church Networks, Theological Organisations, Trainers & Facilitators, Reach/Sampling, Reporting Periods, and Baselines.
- Linked affiliation and reporting-period selectors; helper tooltips for eligibility, the 12-month activity rule, safe deduplication, and avoiding double-counting.
- Submit, request-changes, country-validate, regional-validate, lock/reopen (when authorized), and audit-history interactions that are available only to permitted users.
- Loading, empty, offline, stale-data, conflict, permission-denied, and recoverable-error states.

Use accessible labels and keyboard support, visible focus states, readable contrast, and touch-friendly controls. Do not rely on color alone to communicate validation status.

### GRI summaries and exports

Create one tested, reusable metrics service as the source of truth for dashboard cards, exports, and tests. Its input must include country, date window, selected status filter, and baseline as applicable. Map the required data families to GRI 1 (Church), GRI 2 (direct reach), GRI 3 (indirect spread), GRI 4 (Denominations and Church Networks), and GRI 5 (Theological Organisations).

The source brief does not specify every official eligibility formula. Do not invent one and label it official. Put each unconfirmed rule behind a documented configuration/definition, label it provisional in the UI and documentation, and list the decision the M&E team must confirm. Keep filters, deduplication, and aggregation deterministic and test them with boundary cases, duplicate entities, mixed statuses, date boundaries, and overlapping groups.

- XLSX must contain a localized summary sheet and relevant entity/data sheets, with reporting period, country, status filter, generation time, and calculation notes. Calculate values in the shared metrics service; do not rely on stale cached formula results. Include formulas only when they are useful and verified.
- CSV must use the selected locale and safely escape values. Prevent spreadsheet formula injection for values beginning with `=`, `+`, `-`, or `@`.
- JSON backup must include a schema/version marker, export metadata, and the selected scope. Protect it with the same authorization as other exports and document that it contains sensitive project data.
- Do not export data outside the user’s authorized scope.

### Deployment, local development, and operations

Make the project runnable locally from documented steps. Include:

- A pinned Node/package-manager expectation and standard scripts such as `dev`, `build`, `start`, `lint`, `typecheck`, `test`, `test:e2e` (if included), database migration, and seed.
- `.env.example`, `.gitignore`, a local PostgreSQL `docker-compose.yml`, a guarded synthetic seed for every role and core entity, and clear database reset/migration commands for development.
- A production `Dockerfile` or an equally complete Node-host deployment path. Document a concrete primary deployment path from the GitHub repository to a Next.js-compatible host (for example, Vercel) with managed PostgreSQL, including environment variables, database connection pooling where needed, `prisma migrate deploy`, build/start commands, HTTPS requirements for PWA installation, and how to configure the first real users. Include a provider-neutral Docker/Node alternative. Explain that GitHub Pages alone cannot host the required Route Handlers and PostgreSQL backend. Do not require credentials in the repository or claim that the app has been deployed.
- A health/readiness endpoint that reports application/database readiness without revealing secrets.
- GitHub Actions CI that installs reproducibly and runs lint, typecheck, tests, and production build. Do not add a deployment workflow that publishes secrets or deploys without explicit configuration.
- A bilingual README covering setup, demo roles, role permissions, offline behavior, sync/conflicts, data backups, metric assumptions, deployment, troubleshooting, and field testing.

### Testing and definition of done

Add automated tests for at least:

- Zod/domain validation and each enum/required-field rule.
- RBAC and scope enforcement for all six roles, including denied API calls (not only hidden UI buttons).
- Allowed and forbidden workflow transitions, required comments, locked periods, audit creation, and concurrent version conflicts.
- GRI status/date filtering, baseline windows, total derivation, direct vs indirect separation, and deduplication across two and three-or-more groups.
- Offline save/outbox persistence, idempotent retry, successful reconnect sync, and conflict handling (unit/integration or browser-level as appropriate).
- FR/EN critical labels and errors, and XLSX/CSV/JSON export contents and authorization.

The repository is done only when a fresh developer can follow the README to start the local database, seed synthetic demo data, run the app, log in as each of the six roles, exercise the principal workflow, and run the documented checks. At the end, run the available lint, typecheck, tests, and production build. Report the actual commands and results. If a check cannot run, say why; do not mark it as passed.

Provide a manual offline smoke test that can be completed on a phone: load the app once, disconnect, create/edit a record, verify it remains visible and pending, reconnect, sync, verify server state and audit history, then test a version conflict and a locked period.

### Field-trial and iteration loop

Create a bilingual field-test plan/template that lets the project team test with synthetic or properly authorized data before real use. Include device/browser, app version, locale, role, connectivity conditions, steps, expected result, observed result, severity, and a safe reproduction note. Tell testers not to put beneficiary names, phone numbers, exact sensitive locations, credentials, or other personal data in screenshots or bug reports.

Make iteration practical: centralize indicator definitions, validation rules, translations, and form options; use migrations for schema changes; preserve queued offline records; and document how to turn an observed field issue into a reproducible test, a backward-compatible fix, and a release note. Do not change official GRI definitions based only on an unverified anecdote—record the proposed change and request M&E confirmation.

### Final response after implementation

Summarize what was implemented, link the key files, state how to run locally and deploy, list the demo role access method without exposing production secrets, provide the test commands and their actual results, and identify any provisional metric assumptions or remaining limitations. Be clear about whether the result is a local implementation, a tested build, or an actually deployed service.

---

## End of master prompt
