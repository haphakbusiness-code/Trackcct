# TrackCCT — Plan d’essai terrain / Field trial plan

> **Statut / Status:** modèle à compléter avant chaque essai. Ce fichier n’atteste pas qu’une application est déjà déployée. Utiliser des données synthétiques ou des données dont l’usage a été autorisé conformément aux règles du projet.

## 1. Informations sur l’essai / Trial details

| Champ / Field | Valeur / Value |
|---|---|
| Version de l’application / App version | |
| Environnement / Environment (local, staging, production) | |
| Date / Date | |
| Pays / Country or test scope | |
| Appareil et OS / Device and OS | |
| Navigateur / Browser | |
| Langue / Locale (FR / EN) | |
| Rôle de test / Test role | |
| Type de connexion / Connectivity (stable, slow, intermittent, offline) | |
| Facilitateur de l’essai / Test coordinator | |

## 2. Règles de protection des données / Data-protection rules

- Ne pas saisir de vrais noms de bénéficiaires, numéros de téléphone, identifiants personnels ou récits sensibles dans les données de test.
- Ne pas joindre de capture d’écran contenant des données personnelles, des identifiants, des coordonnées exactes ou des informations sensibles sur une communauté.
- Utiliser un compte de test et un jeu de données synthétiques. Si des données réelles sont indispensables, obtenir d’abord l’autorisation et suivre les règles de protection des données du programme.
- Décrire le problème avec un exemple fictif et indiquer le pays ou le périmètre de façon non sensible.

## 3. Parcours à essayer / Scenarios to test

Cocher **Réussi / Pass / Échec / Fail / Non testé / Not tested** et noter un identifiant de retour si nécessaire.

| ID | Parcours / Scenario | Résultat attendu / Expected result | Résultat / Result | Référence du retour / Feedback ID |
|---|---|---|---|---|
| T01 | Connexion et vérification du rôle | L’utilisateur voit uniquement les fonctions et données de son périmètre. | | |
| T02 | Changement de langue FR ↔ EN | Navigation, formulaires, erreurs et statuts restent compréhensibles dans la langue choisie. | | |
| T03 | Saisie d’une église hors ligne | La sauvegarde locale est confirmée, le brouillon reste visible et le compteur de synchronisation augmente. | | |
| T04 | Saisie d’une entrée GRI 2 et d’une entrée GRI 3 | Les deux types restent séparés; `total` correspond à `male + female`. | | |
| T05 | Groupes ou initiatives avec chevauchement | Le chevauchement vérifié n’est déduit qu’une fois; la méthode et les ajustements restent visibles. | | |
| T06 | Retour en ligne et synchronisation | Les éléments en attente sont synchronisés sans duplication et leur statut devient clair. | | |
| T07 | Conflit de modification | L’application signale le conflit; aucune version n’écrase silencieusement l’autre. | | |
| T08 | Soumission et demande de correction | Les rôles autorisés peuvent agir; la demande de correction exige un commentaire et apparaît dans l’historique. | | |
| T09 | Validation pays puis région | Les transitions suivent l’ordre prévu; l’acteur, l’heure et le commentaire sont audités. | | |
| T10 | Période verrouillée | Une tentative de modification est refusée côté serveur et expliquée à l’utilisateur. | | |
| T11 | Tableau de bord officiel et aperçu | Seuls les statuts configurés comme validés alimentent les totaux officiels; les aperçus sont étiquetés. | | |
| T12 | Export XLSX, CSV et JSON | Les filtres, la langue, la période et le périmètre autorisé sont respectés. | | |
| T13 | Reconnexion / fermeture de l’application | Les données locales en attente restent disponibles après fermeture et redémarrage. | | |
| T14 | Test d’autorisation refusée | Un appel API direct ne permet pas de contourner les permissions de l’interface. | | |

## 4. Fiche de retour / Feedback report

Créer une fiche par problème ou amélioration proposée. Ne joindre aucune donnée personnelle.

| Champ / Field | À compléter / Fill in |
|---|---|
| Identifiant / ID | |
| Date et heure approximatives / Approx. date and time | |
| Version de l’application / App version | |
| Rôle et langue / Role and locale | |
| Appareil, OS et navigateur / Device, OS and browser | |
| Connectivité / Connectivity | |
| Écran ou parcours / Screen or scenario | |
| Étapes de reproduction avec données fictives / Reproduction steps using synthetic data | |
| Résultat attendu / Expected result | |
| Résultat observé / Actual result | |
| Fréquence / Frequency (always, sometimes, once) | |
| Gravité / Severity (S1–S4) | |
| Impact sur le travail / Work impact | |
| Capture expurgée, si nécessaire / Redacted screenshot, if needed | |
| Proposition ou question M&E / Suggested fix or M&E question | |

### Niveau de gravité / Severity

- **S1 — Bloquant / Critical:** perte ou exposition de données, contournement d’autorisation, ou impossibilité de poursuivre le travail sans solution de contournement sûre.
- **S2 — Majeur / High:** une fonction essentielle est indisponible ou les données risquent d’être mal comptées, mais un contournement documenté existe.
- **S3 — Modéré / Medium:** gêne importante ou incohérence limitée avec un contournement simple.
- **S4 — Mineur / Low:** amélioration de confort, de texte, de mise en page ou de traduction sans risque de données.

## 5. Décisions et suivi / Decisions and follow-up

| ID du retour / Feedback ID | Décision / Decision (corriger, confirmer M&E, reporter) | Responsable / Owner | Échéance / Due date | Test de régression / Regression test | Version corrigée / Fixed version |
|---|---|---|---|---|---|
| | | | | | |

Avant de modifier une règle officielle GRI ou CCMP, demander une confirmation du point focal M&E concerné, documenter la décision et ajouter un test de régression. Après chaque correction, rejouer le scénario concerné ainsi que les parcours hors ligne, de synchronisation et de validation associés.
