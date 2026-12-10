# TrackCCT

**CCT / CCMP & GRI 1–5 field tracking — bilingual, mobile-first and offline-first.**

## Français

TrackCCT est une application progressive pour saisir et examiner les données CCT/CCMP et les indicateurs GRI 1–5. Elle comprend un mode de démonstration avec données synthétiques, une file de synchronisation locale IndexedDB, une API Next.js avec contrôle de rôles, un schéma Prisma/PostgreSQL et des exports XLSX (API SheetJS compatible sécurisée), CSV et JSON.

### Démarrer rapidement pour tester

Prérequis : Node.js 20.19+ et npm 10+.

```bash
npm ci
npm run dev
```

Ouvrir `http://localhost:3000`. En développement, l’application ouvre automatiquement une session de démonstration `field_collector`; le sélecteur en haut à droite permet de tester les six rôles. La première ouverture initialise des données synthétiques dans IndexedDB et un magasin JSON local de développement (`.data/trackcct-dev-store.json`). Ces données ne représentent pas des personnes ni des programmes réels.

Pour tester hors ligne : charger l’application une première fois, passer le navigateur en mode hors ligne, créer une entrée, vérifier son état **À synchroniser**, puis rétablir le réseau et utiliser **Synchroniser**. Le navigateur doit autoriser IndexedDB et les service workers.

### Utiliser PostgreSQL localement

```bash
cp .env.example .env
docker compose up -d postgres
```

Définir dans `.env` un `AUTH_SECRET` aléatoire d’au moins 32 caractères, puis préparer la base :

```bash
npm run db:generate
npm run db:deploy
npm run db:seed
npm run dev
```

Le seed PostgreSQL crée des comptes de démonstration fictifs pour les essais et refuse de les créer quand `NODE_ENV=production`. Sans `DATABASE_URL`, l’application utilise uniquement le magasin JSON de développement; ce mode ne convient pas à une mise en production. Les mots de passe de démonstration ne sont pas nécessaires : le bouton de changement de rôle utilise une session signée et n’est disponible qu’en développement.

### Vérifications

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

`npm run build` génère le client Prisma si `DATABASE_URL` ou `PRISMA_GENERATE=true` est défini. Pour un déploiement PostgreSQL, fournir ces variables au processus de build et exécuter `npm run db:deploy` avant de servir le trafic.

### Déploiement

GitHub héberge le code et exécute la CI; **GitHub Pages seul ne peut pas héberger** les Route Handlers ni PostgreSQL. Pour un essai public temporaire, utiliser Vercel avec une base PostgreSQL de test (par exemple Neon), sous réserve des quotas et conditions actuels de leurs offres gratuites. Le guide détaillé bilingue est dans [Déploiement gratuit de test](docs/DEPLOYMENT_FREE_TEST.md). Pour un déploiement classique, utiliser un hébergeur compatible avec Next.js/Node et PostgreSQL managé.

1. Connecter le dépôt GitHub à un hébergeur compatible Next.js ou construire l’image avec `Dockerfile`.
2. Définir `DATABASE_URL`, `AUTH_SECRET` (secret aléatoire de 32+ caractères), `NODE_ENV=production` et les paramètres propres à l’hébergeur. Pour PostgreSQL avec pool de connexions, configurer le pool conformément à l’hébergeur.
3. Exécuter `npm run db:deploy` une seule fois par release avant le nouveau trafic; ne pas lancer le seed de démonstration en production.
4. Pour un essai contrôlé sur une base de test isolée, définir `REGISTRATION_INVITE_CODE` avec un code aléatoire d’au moins 32 caractères dans Vercel. Le lien **Créer un compte de test** apparaît alors sur l’écran de connexion; le code protège l’inscription et n’est jamais exposé dans l’interface publique. Retirer cette variable après l’essai. Pour les comptes réels permanents, utiliser `npm run create-user` avec `NEW_USER_EMAIL`, `NEW_USER_NAME`, `NEW_USER_ROLE`, `NEW_USER_PASSWORD` (12 caractères minimum, 72 octets UTF-8 maximum), `NEW_USER_COUNTRIES` et, pour un `church_leader`, `NEW_USER_CHURCH_IDS`, via un environnement d’administration sûr.
5. Utiliser HTTPS pour l’installation PWA et tester l’URL `/api/health` après le démarrage.

Le service worker ne met en cache que l’app shell et les fichiers statiques; les réponses API et les exports privés ne sont pas placés dans son cache HTTP. Les sessions de production utilisent un cookie signé `HttpOnly` et le changement de rôle de démonstration est désactivé côté serveur.

### Indicateurs et essai terrain

Les règles exactes d’éligibilité de chaque indicateur ne sont pas toutes définies dans le brief initial. Les agrégations GRI 1, 4 et 5 sont donc signalées comme **provisoires**; confirmer les règles avec le point focal M&E avant toute utilisation officielle. GRI 2 et GRI 3 restent séparés. La déduplication soustrait un chevauchement vérifié avec l’ensemble déjà compté; elle ne collecte pas de noms de bénéficiaires.

- [Prompt principal d’implémentation](docs/IMPLEMENTATION_PROMPT.md)
- [Plan d’essai terrain bilingue](docs/FIELD_TEST_PLAN.md)

Ne saisir aucune donnée personnelle réelle dans ce build de test. Avant un essai en contexte réel, faire valider les règles M&E, les autorisations, la protection des données et les procédures de sauvegarde.

## English

TrackCCT is a progressive web application for entering and reviewing CCT/CCMP and GRI 1–5 data. It includes a synthetic demo, a local IndexedDB sync queue, a Next.js API with role checks, a Prisma/PostgreSQL schema, and XLSX (via a security-patched SheetJS-compatible fork), CSV, and JSON exports.

### Start a test build

Requirements: Node.js 20.19+ and npm 10+.

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`. Development mode automatically signs in as the demo `field_collector`; use the top-right role selector to test all six roles. The first visit initializes synthetic data in IndexedDB and a local development JSON store (`.data/trackcct-dev-store.json`). This data does not represent real people or programmes.

To test offline behavior: load the app once, switch the browser to offline mode, create a record and confirm it is **Pending sync**, then reconnect and select **Sync now**. The browser must allow IndexedDB and service workers.

### Run with local PostgreSQL

```bash
cp .env.example .env
docker compose up -d postgres
```

Set a random `AUTH_SECRET` of at least 32 characters in `.env`, then prepare the database:

```bash
npm run db:generate
npm run db:deploy
npm run db:seed
npm run dev
```

The PostgreSQL seed creates fictional demo accounts for testing and refuses to create them when `NODE_ENV=production`. Without `DATABASE_URL`, the app uses only the development JSON store; that mode is not production persistence. Demo passwords are not needed: the role switcher uses a signed development session and is available only in development.

### Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

`npm run build` generates Prisma Client when `DATABASE_URL` or `PRISMA_GENERATE=true` is set. For a PostgreSQL deployment, provide those variables during build and run `npm run db:deploy` before serving traffic.

### Deployment

GitHub hosts the source and runs CI; **GitHub Pages alone cannot host** the Route Handlers and PostgreSQL backend. For a temporary public test, use Vercel with a separate PostgreSQL test database (for example Neon), subject to the providers’ current free-tier quotas and terms. See the bilingual [free test deployment guide](docs/DEPLOYMENT_FREE_TEST.md). For a standard deployment, use a Next.js/Node-compatible host and managed PostgreSQL.

1. Connect the GitHub repository to a Next.js-compatible host or build the `Dockerfile` image.
2. Configure `DATABASE_URL`, `AUTH_SECRET` (random secret, 32+ characters), `NODE_ENV=production`, and host-specific settings. Configure connection pooling if required by the PostgreSQL provider.
3. Run `npm run db:deploy` once per release before routing traffic; never run the demo seed in production.
4. For a controlled test on an isolated test database, set `REGISTRATION_INVITE_CODE` to a random code of at least 32 characters in Vercel. A **Create test account** link then appears on the sign-in screen; the code gates registration and is never exposed in the public interface. Remove the variable after the test. For permanent real accounts, use `npm run create-user` with `NEW_USER_EMAIL`, `NEW_USER_NAME`, `NEW_USER_ROLE`, `NEW_USER_PASSWORD` (at least 12 characters, at most 72 UTF-8 bytes), `NEW_USER_COUNTRIES`, and, for a `church_leader`, `NEW_USER_CHURCH_IDS`, through a secure administrative environment.
5. Use HTTPS for PWA installation and verify `/api/health` after startup.

The service worker caches only the app shell and static assets; it does not place API responses or private exports in its HTTP cache. Production sessions use a signed `HttpOnly` cookie, and demo role switching is disabled server-side.

### Indicators and field trial

The initial brief does not define every indicator eligibility rule. GRI 1, 4, and 5 rollups are therefore marked **provisional**; confirm them with the M&E focal point before official use. GRI 2 and GRI 3 remain separate. The deduplication flow subtracts verified overlap against the previously counted union and does not collect beneficiary names.

- [Master implementation prompt](docs/IMPLEMENTATION_PROMPT.md)
- [Bilingual field-trial plan](docs/FIELD_TEST_PLAN.md)

Do not enter real personal data in this test build. Before a real field trial, confirm M&E definitions, permissions, data-protection safeguards, and backup procedures.
