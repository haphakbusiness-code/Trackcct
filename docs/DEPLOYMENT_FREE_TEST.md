# Déploiement d’essai TrackCCT / TrackCCT test deployment

> Ce guide prépare un **environnement de test public**, pas une mise en production. N’y saisissez que des données synthétiques. Les quotas et conditions des offres gratuites évoluent; vérifiez l’éligibilité du compte et du projet chez chaque fournisseur avant de continuer.

## Français

### Pourquoi pas GitHub Pages ?

Le dépôt GitHub peut héberger le code et exécuter les vérifications CI, mais **GitHub Pages ne peut pas exécuter cette application complète** : TrackCCT utilise des Route Handlers Next.js pour l’authentification, les autorisations et la synchronisation, ainsi qu’un PostgreSQL pour la persistance. GitHub Pages ne sert que des fichiers statiques. Une version Pages demanderait de retirer ou remplacer ces fonctions et ne serait pas un essai fidèle du produit.

### Option recommandée pour un essai partageable

Utiliser **Vercel pour Next.js + un PostgreSQL de test sur Neon**. Vercel peut créer une prévisualisation à partir de la branche GitHub. Les deux fournisseurs proposent ou ont proposé des paliers gratuits, mais ces offres ont des limites et des conditions; vérifiez-les d’abord. Les offres gratuites d’hébergement peuvent ne pas être admissibles à un usage organisationnel/non commercial particulier. Si les conditions ne conviennent pas, gardez l’aperçu Arena temporaire ou choisissez un hébergeur autorisant explicitement votre usage.

### Étapes

1. **Publier la branche d’essai dans le dépôt GitHub.** Le dépôt est `haphakbusiness-code/Trackcct`; choisissez la branche `arena/d6af8d63-trackcct` lors de l’import. Ne sélectionnez pas `main` pour cet essai.
2. **Créer une base PostgreSQL distincte pour les essais** sur Neon (ou un fournisseur PostgreSQL de votre choix). Utilisez une base/branche de test, pas une base de production. Copiez l’URL de connexion recommandée pour les applications serverless et gardez-la privée.
3. **Importer le dépôt dans Vercel** avec GitHub et sélectionner la branche de test. Le projet Next.js est détecté automatiquement. Le fichier `vercel.json` lance `npm run db:deploy && npm run build` : les migrations sont appliquées à la base de test, puis le client Prisma est généré et l’application compilée. Pour les déploiements Preview, définissez `DATABASE_URL` dans l’environnement **Preview** de Vercel. Évitez de réutiliser cette base pour un futur environnement de production.
4. **Configurer les variables dans Vercel → Settings → Environment Variables** (ne les mettez jamais dans GitHub, une URL ou une conversation) :
   - `DATABASE_URL` — URL TLS de la base PostgreSQL de test.
   - `AUTH_SECRET` — secret aléatoire d’au moins 32 caractères. Vous pouvez en créer un localement avec `openssl rand -base64 48`, puis le coller directement dans le gestionnaire de secrets Vercel.
   - `REGISTRATION_INVITE_CODE` — facultatif : code aléatoire d’au moins 32 caractères pour activer l’inscription protégée depuis le navigateur. Gardez-le privé et retirez cette variable après l’essai; ne l’activez que sur une base de test isolée.
   - Ne définissez pas `NODE_ENV` manuellement; la plateforme choisit l’environnement. La connexion démo par changement de rôle reste désactivée hors développement.
5. **Redéployer la branche.** Vérifiez que la compilation se termine sans erreur. Le workflow CI GitHub vérifie aussi lint, types, tests, schéma Prisma et build; son résultat apparaît dans l’onglet **Actions**.
6. **Créer un compte de test depuis le navigateur** : après avoir défini `REGISTRATION_INVITE_CODE` et redéployé, ouvrir l’URL du site, choisir **Créer un compte de test**, puis saisir le code, l’adresse courriel, un mot de passe d’au moins 12 caractères (72 octets UTF-8 maximum), le pays et le rôle. Cette inscription crée un vrai compte dans la base utilisée par ce déploiement; le changement de rôle de démonstration reste désactivé hors développement. Utiliser uniquement des données fictives. Pour ajouter les jeux de données synthétiques en local, dans un clone de confiance avec un `.env` ignoré par Git, installer les dépendances et exécuter :

   ```bash
   npm ci
   npm run db:generate
   npm run db:deploy
   npm run db:seed
   ```

   Ensuite, définir temporairement dans l’environnement local `NEW_USER_EMAIL`, `NEW_USER_NAME`, `NEW_USER_ROLE`, `NEW_USER_PASSWORD` (12 caractères minimum, 72 octets UTF-8 maximum) et `NEW_USER_COUNTRIES`, puis exécuter `npm run create-user`. Pour voir les données synthétiques du seed, utiliser un compte de test limité aux pays présents dans le seed, par exemple `KE` ou `UG`. Pour essayer les six rôles, créer six comptes fictifs distincts. **Ne pas lancer le seed contre une base réelle ou de production.** Le script refuse les seeds lorsque son propre `NODE_ENV` vaut `production`.
7. Ouvrir l’URL Preview fournie par Vercel. `/api/health` doit signaler `storage: "postgres"` et `database: "ready"`. Connectez-vous avec le compte de test, vérifiez le périmètre pays et testez la langue, les formulaires, la synchronisation et les exports avec des données fictives.

### Limites et précautions

- L’aperçu Arena est immédiat mais temporaire; l’URL Vercel est plus facile à partager, mais dépend des limites/conditions des fournisseurs gratuits.
- La prévisualisation en ligne doit utiliser une base séparée de toute production. Une sauvegarde et un plan de restauration restent nécessaires avant un usage réel.
- Les secrets doivent rester dans Vercel ou dans un fichier `.env` local ignoré par Git. Ne pas les ajouter aux secrets GitHub pour ce guide, ne pas les envoyer ici, et ne pas exposer les mots de passe de test publiquement.
- Les règles de calcul GRI 1, 4 et 5 sont provisoires. Faire valider les définitions M&E avant d’utiliser les résultats comme chiffres officiels.
- Un résultat CI réussi ne constitue pas un essai terrain; suivre aussi [le plan d’essai terrain](FIELD_TEST_PLAN.md).

## English

### Why not GitHub Pages?

GitHub can host the source and run CI, but **GitHub Pages cannot run this complete application**. TrackCCT uses Next.js Route Handlers for authentication, authorization, and synchronization, plus PostgreSQL for persistence. Pages serves static files only. A Pages build would require replacing or removing those features and would not be a faithful test of the product.

### Recommended shareable test option

Use **Vercel for Next.js + a dedicated Neon PostgreSQL test database**. Vercel can create a preview deployment from a GitHub branch. Both providers offer or have offered free tiers, but their quotas and terms change; check eligibility first. A free hosting plan may not permit a particular organizational/non-commercial use. If the terms do not fit, keep using the temporary Arena preview or choose a host whose terms explicitly allow your use.

### Steps

1. **Publish the test branch to GitHub.** The repository is `haphakbusiness-code/Trackcct`; select `arena/d6af8d63-trackcct` when importing. Do not select `main` for this test.
2. **Create a separate PostgreSQL test database** on Neon (or another PostgreSQL provider). Use a test database/branch, not production. Copy the serverless-friendly connection URL and keep it private.
3. **Import the GitHub repository into Vercel** and select the test branch. Vercel detects Next.js. `vercel.json` runs `npm run db:deploy && npm run build`: migrations are applied to the test database, then Prisma Client is generated and the app is built. For Preview deployments, set `DATABASE_URL` in Vercel's **Preview** environment. Do not reuse this database for a future production environment.
4. **Set environment variables in Vercel → Settings → Environment Variables** (never put them in GitHub, a URL, or chat):
   - `DATABASE_URL` — TLS connection URL for the test PostgreSQL database.
   - `AUTH_SECRET` — a random secret of at least 32 characters. You can generate one locally with `openssl rand -base64 48`, then paste it directly into Vercel's secret manager.
   - `REGISTRATION_INVITE_CODE` — optional: a random code of at least 32 characters to enable invitation-protected browser sign-up. Keep it private and remove it after the test; enable it only on an isolated test database.
   - Do not set `NODE_ENV` manually; the platform selects it. Development role-switch demo login remains disabled outside development.
5. **Redeploy the branch.** Confirm the build completes. GitHub Actions also checks lint, types, tests, Prisma schema, and build; view the result in the repository's **Actions** tab.
6. **Create a test account in the browser**: after setting `REGISTRATION_INVITE_CODE` and redeploying, open the site, choose **Create a test account**, then enter the code, email, a password of at least 12 characters (72 UTF-8 bytes maximum), country, and role. This creates a real account in the database used by that deployment; development demo role switching remains disabled outside development. Use fictional data only. To add synthetic datasets locally, use a trusted clone with a Git-ignored `.env`, install dependencies, and run:

   ```bash
   npm ci
   npm run db:generate
   npm run db:deploy
   npm run db:seed
   ```

   Then temporarily set `NEW_USER_EMAIL`, `NEW_USER_NAME`, `NEW_USER_ROLE`, `NEW_USER_PASSWORD` (at least 12 characters, at most 72 UTF-8 bytes), and `NEW_USER_COUNTRIES` in the local environment, and run `npm run create-user`. To see the seed's synthetic data, use a test account scoped to countries in the seed, such as `KE` or `UG`. To exercise all six roles, create six distinct fictional accounts. **Never run the seed against real or production data.** The seed script refuses to run when its own `NODE_ENV` is `production`.
7. Open the Preview URL provided by Vercel. `/api/health` should report `storage: "postgres"` and `database: "ready"`. Sign in with the test account, verify country scope, and test locale, forms, sync, and exports using synthetic data only.

### Limits and safeguards

- The Arena preview is immediate but temporary; a Vercel URL is easier to share but remains subject to provider free-tier limits and terms.
- The online preview must use a database separate from production. Backups and a restore plan are required before real use.
- Keep secrets in Vercel or a local `.env` ignored by Git. Do not add them to GitHub or send them here, and do not publish test passwords.
- GRI 1, 4, and 5 calculations are provisional. Confirm M&E definitions before using results as official figures.
- A passing CI run is not a field trial; also follow the [field-trial plan](FIELD_TEST_PLAN.md).
