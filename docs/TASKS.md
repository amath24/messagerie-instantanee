# Tâches du projet — Waxtaan (Binôme)

Ce fichier sert à suivre **ce qui est fait**, **ce qu'il reste à faire** et **comment on se partage le travail à deux** jusqu'à la soutenance.

---

## Où on en est

| Étape | Statut |
|---|---|
| Interfaces front-end (pages EJS, CSS, JS, maquettes Stitch) | ✅ Fait (branché sur le vrai backend) |
| Base de données SQLite & configuration session (`fix/db-session-config`) | ✅ Fait (poussé) |
| Connexion, comptes & sécurité serveur (`feat/auth-sessions`) | ✅ Fait & testé (10/10) |
| Messages général/privé, admin CRUD & notif système | ✅ Fait & testé (11/11) |
| Temps réel Socket.IO & présence multi-onglets | ✅ Fait & testé |
| Tests complets, `README.md`, fiche technique & rapport | ✅ Fait (reste merges PR & démo) |

---

## Ce qui est déjà décidé

- **Base de données** : SQLite 3 (`better-sqlite3`), fichier local `./data/messagerie.db`.
- **Utilisateurs** : `prénom`, `nom`, `identifiant` (unique), `email` (optionnel), `mot de passe` haché, `rôle` (`admin` ou `member`), `actif/désactivé`.
- **Écran prioritaire** : ordinateur (desktop), + adaptation mobile simple (`390px`) en bonus.
- **Git** : on travaille **toujours sur une branche dédiée** (plus de push direct sur `main`).

---

## Légende de difficulté

- 🔴 **Complexe** — logique sensible / sécurité / temps réel (à relire ensemble)
- 🟡 **Moyenne** — demande de la rigueur mais sans gros piège
- 🟢 **Facile** — rapide, idéal pour avancer vite

---

## 1. À faire en premier (ensemble)

- [x] Choisir la base de données (**SQLite 3**).
- [x] Choisir les champs de la table `users` (`db/schema.sql`).
- [x] Créer la branche de correction `fix/db-session-config` (poussée).
- [ ] 🟢 Relire et merger `fix/db-session-config` puis `feat/auth-sessions` dans `main` (PR).
- [ ] 🟢 Se mettre d'accord sur la règle Git : **une branche par tâche + une Pull Request** (voir [agents/git-guard.md](../agents/git-guard.md)).
- [ ] 🟢 Ajouter `ADMIN_PASSWORD` dans le `.env` local de chacun, puis lancer `npm run db:init`.
- [ ] 🟢 Libérer le port `3000` si `npm run dev` affiche `EADDRINUSE`.

---

## 2. Répartition à deux

### Personne 1 (Amath Alain Seck) — Front, intégration & temps réel
- [ ] 🟢 Vérifier le rendu réel dans un navigateur sur ordinateur (`Ctrl + Shift + R`) : `/`, `/login`, `/chat`, `/messages`, `/messages/2`, `/admin/users`, `/profile`.
- [ ] 🟢 Corriger tout élément mal aligné ou qui se chevauche, et vérifier `0` erreur dans la console (`F12`).
- [x] 🔴 Mettre en place le temps réel avec **Socket.IO** (`sockets/index.js`) :
  - session Express partagée avec Socket.IO (refus si non connecté ou désactivé) ;
  - discussion générale et messages privés isolés (`dm:<min>:<max>`) ;
  - pastille **en ligne / hors ligne** en direct (multi-onglets) ;
  - coupure immédiate d'un compte désactivé ou supprimé.
- [x] 🟡 Enlever le mode prévisualisation (`isPreviewMode: false` et `data/previewData.js` supprimé).
- [x] 🟡 *(Bonus)* Adaptation mobile basique (`390px`) sur `/login`, `/chat`, `/messages` et `/admin/users` (bouton retour, bascule liste/conversation, modales & barre d'outils adaptées — desktop intact).

### Personne 2 (Taibou) — DB, auth, messages & admin
- [x] **Étape DB & Session** *(fait sur `fix/db-session-config`)* : `.gitignore`, `db/schema.sql`, `config/db.js`, `db/init.js`, `config/session.js`, `.env.example`.
- [x] **Connexion & sécurité** *(fait sur `feat/auth-sessions`)* :
  - [x] 🟡 `models/userModel.js` ;
  - [x] 🔴 `middlewares/requireAuth.js` ;
  - [x] 🔴 `middlewares/requireAdmin.js` (`403`) ;
  - [x] 🔴 `controllers/authController.js` + `routes/auth.js` (`bcryptjs`, `req.session.regenerate()`, logout, mot de passe) ;
  - [x] 🟢 session branchée dans `app.js` et partagée avec `io.engine.use`.
- [x] **Messages & Administration** *(fait & testé)* :
  - [x] 🟡 `models/messageModel.js` ;
  - [x] 🔴 `controllers/chatController.js` + `routes/chat.js` (anti-IDOR) ;
  - [x] 🟡 `controllers/adminController.js` + `routes/admin.js` (CRUD, anti-auto-suppression) ;
  - [x] 🔴 notification jaune automatique dans la discussion générale à chaque ajout de membre.

---

## 3. Tests à faire ensemble dans le navigateur avant la soutenance

- [x] Tests automatisés backend (`verify_b1.js`, `verify_auth.js`, `verify_full_app.js`, `verify_register_rooms.js`) : **tous passés**.
- [ ] 🟢 **Test manuel création de compte (`/register`)** : créer une nouvelle personne (ex. *Fatou Ndiaye*) → connexion automatique avec rôle `member` + notification système visible dans `#général`.
- [ ] 🟢 **Test manuel ajout admin (`Mamadou Diop`)** : l'admin crée une personne → la notification jaune apparaît en direct dans `#général`.
- [ ] 🟢 **Test manuel discussion & invitation (`/rooms`)** : créer un salon privé, inviter une personne, vérifier qu'un non-invité reçoit `403` puis qu'il y accède après invitation.
- [ ] 🟢 **Test manuel 2 navigateurs / onglets** : message général reçu sans rechargement.
- [ ] 🟢 **Test manuel `403`** : membre normal bloqué sur `/admin/users`.
- [ ] 🟢 **Test manuel confidentialité DM** : un 3ᵉ membre ne voit pas l'échange privé entre A et B.
- [ ] 🟢 **Test manuel désactivation live** : compte désactivé déconnecté immédiatement.
- [ ] 🟢 **Test manuel XSS** : `<script>alert(1)</script>` affiché comme du simple texte.
- [ ] 🟢 Vérifier avec `git status` qu'aucun `.env` ni fichier `.db` n'est envoyé sur GitHub.

---

## 4. Livrables finaux (à partager)

- [x] 🟢 `README.md` mis à jour (installation, `npm run db:init`, lancement, comptes de test).
- [x] 🟢 Base propre avec `npm run db:init`.
- [x] 🟡 Rapport du projet ([docs/RAPPORT.md](RAPPORT.md)) et fiche technique ([docs/IMPLEMENTATION.md](IMPLEMENTATION.md)) rédigés — reste à ajouter les captures finales si souhaité.
- [ ] 🟢 Scénario de démo répété une fois en entier avant le jour J.

---

## Règle d'or Git (en 3 lignes)

1. Avant de commencer : `git checkout main` puis `git pull --rebase origin main`.
2. Pour travailler : `git checkout -b feat/nom-de-la-tache`.
3. Pour partager : `git push -u origin feat/nom-de-la-tache` puis ouvrir une Pull Request (l'autre relit et valide).
