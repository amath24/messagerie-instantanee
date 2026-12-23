# AGENTS.md — Garde-fou Git & assistance IA

> **Portée** : obligatoire pour **tous** les membres du groupe (et particulièrement en cas d'utilisation d'un assistant IA — Copilot, ChatGPT, Claude, Gemini, etc.) avant tout `git pull`, `git push` ou ouverture de Pull Request / Merge Request.

---

## 1. Interdictions absolues (Tolérance zéro)

- ❌ **Jamais** de `git push --force` ou `git push -f` sur `main` ou `develop` (même `--force-with-lease` est interdit sur les branches partagées).
- ❌ **Jamais** de commit direct sur `main`. Toute modification passe par une branche dédiée (`feat/...`, `fix/...`, `docs/...`, `refactor/...`) et une PR relue par au moins un binôme.
- ❌ **Jamais** de commit de secrets ou fichiers générés :
  - `.env` (seul `.env.example` est versionné)
  - `*.db`, `*.sqlite`, `*.sqlite-wal`, `*.sqlite-shm`
  - `node_modules/`
  - Mots de passe réels ou clés privées en dur dans le code ou les seeds.
- ❌ **Jamais** laisser un assistant IA exécuter `git push`, `git reset --hard`, `git clean -fd` ou réécrire l'historique sans validation humaine explicite du `git diff`.

---

## 2. Workflow obligatoire avant `pull`, `push` et PR

### Avant de commencer une tâche
```bash
git checkout main
git pull --rebase origin main
git checkout -b feat/nom-court-de-la-tache
```

### Avant chaque `git push`
1. Vérifier l'état et le diff exact (aucun fichier parasite généré par l'IA) :
   ```bash
   git status
   git diff --stat
   ```
2. Récupérer et rebaser proprement sur la branche de référence :
   ```bash
   git fetch origin
   git pull --rebase origin main
   ```
3. En cas de conflit :
   - Ouvrir chaque fichier en conflit et **lire les deux versions** (ne jamais cliquer aveuglément sur « Accepter tout ce que l'IA propose »).
   - Après résolution : `git add <fichiers>` puis `git rebase --continue`.
   - Relancer la vérification locale avant de pousser !
4. Pousser uniquement sa branche :
   ```bash
   git push -u origin feat/nom-court-de-la-tache
   ```

---

## 3. Checklist anti-hallucination IA (à cocher avant chaque push)

Si un assistant IA a écrit ou modifié ne serait-ce qu'une ligne, vérifier **manuellement** chaque point :

- [ ] **Imports & dépendances** : tous les `require(...)` et scripts `/js/...` existent réellement dans le dépôt ou dans `package.json` (pas de package inventé, pas de `express` v4 mélangé à v5, pas de `mysql2` importé alors que `better-sqlite3` est installé).
- [ ] **Secrets & `.env`** : aucune clé `SESSION_SECRET`, identifiant admin ou token en dur ; `git status` ne contient ni `.env` ni `*.sqlite`.
- [ ] **Base de données & migrations** : toute modification de table est reflétée dans `db/schema.sql`, les requêtes SQL sont **paramétrées** (`?`), aucune concaténation de chaîne utilisateur dans le SQL.
- [ ] **Sécurité EJS & DOM** :
  - Aucun `<%-` sur des données venant des utilisateurs ou de la DB (utiliser `<%=`).
  - Aucun commentaire JSP `<%-- --%>` (utiliser `<%# %>`).
  - Aucun `innerHTML` dans `public/js/` avec des messages ou noms d'utilisateurs (utiliser `textContent`).
- [ ] **Périmètre desktop respecté** : pas de suppression du layout 3 colonnes desktop ni d'ajout de dépendances CSS/UI externes non validées par l'équipe.
- [ ] **Zéro régression Auth / Socket.IO** :
  - Les routes `/admin/*` vérifient `requireAuth` **et** `requireAdmin`.
  - Les DM vérifient que l'utilisateur connecté est bien l'un des deux participants (anti-IDOR).
  - Les comptes désactivés (`is_active = 0`) ne peuvent ni se connecter ni émettre sur Socket.IO.
  - Les notifications système (`type: 'system'`) restent visuellement distinctes des messages utilisateurs.

---

## 4. Format obligatoire des commits (Conventional Commits)

```text
<type>(<scope>): <résumé impératif court en français>
```

- **Types autorisés** : `feat`, `fix`, `ui`, `refactor`, `docs`, `chore`, `test`, `security`
- **Scopes recommandés** : `auth`, `chat`, `dm`, `admin`, `presence`, `views`, `css`, `db`, `socket`, `git`

Exemples valides :
- `feat(admin): ajouter modale création membre et notification #général`
- `fix(socket): couper la session live d'un compte désactivé`
- `ui(views): compléter la page profil et les erreurs 403/404`
- `security(dm): vérifier l'appartenance à la conversation côté serveur`
- `docs(git): ajouter le garde-fou Git & IA pour le binôme`

À éviter : `update`, `fix bug`, `changes by ai`, `final v2`.

---

## 5. Template obligatoire de Pull Request / Merge Request

Copier-coller et remplir ce modèle à chaque ouverture de PR :

```markdown
## Résumé
<!-- Expliquer en 2-4 lignes ce que fait cette PR et pourquoi -->

## Type de changement
- [ ] Fonctionnalité (`feat`)
- [ ] Correction (`fix`)
- [ ] Interface / CSS (`ui`)
- [ ] Sécurité (`security`)
- [ ] Documentation / config (`docs` / `chore`)

## Fichiers principaux touchés
- `views/...`
- `public/css/...` ou `public/js/...`
- `routes/...` / `controllers/...` / `db/...`

## Tests manuels réalisés
- [ ] Serveur démarré sans erreur (`npm run dev` ou `npm start`)
- [ ] Test multi-onglets (ex. 2 onglets / 2 comptes simultanés pour temps réel & présence)
- [ ] Vérification des rôles (`admin` accède à `/admin/users`, `member` reçoit `403`)
- [ ] Aucune erreur dans la console navigateur (F12) ni dans le terminal Node.js
- [ ] Rendu desktop vérifié (1280px+ sans débordement horizontal)

## Assistance IA
- [ ] Aucune assistance IA utilisée
- [ ] Assistance IA utilisée (outil : _________) — j'ai relu le diff et validé la checklist anti-hallucination de `agents/git-guard.md`.

## Points d'attention / TODO restants
- ...
```
