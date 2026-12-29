# Tâches du projet — FilDirect (Binôme)

Ce fichier sert à suivre **ce qui est fait**, **ce qu'il reste à faire** et **comment on se partage le travail à deux** jusqu'à la soutenance.

---

## Où on en est

| Étape | Statut |
|---|---|
| Interfaces front-end (pages EJS, CSS, JS, maquettes Stitch) | ✅ Fait (en prévisualisation) |
| Base de données SQLite & configuration session (`fix/db-session-config`) | ✅ Fait |
| Connexion, comptes & sécurité serveur | ⏳ À faire |
| Messages temps réel (général, privé, présence) | ⏳ À faire |
| Tests complets, `README.md` final & rapport | ⏳ À faire |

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

**Conseil binôme équilibré** : **Amath** prend **Socket.IO + présence** (🔴), **Taibou** prend **Auth + modèles + CRUD admin** (🔴/🟡) — vous avancez en parallèle sans vous bloquer.

---

## 1. À faire en premier (ensemble)

- [x] Choisir la base de données (**SQLite 3**).
- [x] Choisir les champs de la table `users` (`db/schema.sql`).
- [x] Créer la branche de correction `fix/db-session-config`.
- [ ] 🟢 Relire et merger `fix/db-session-config` dans `main`.
- [ ] 🟢 Se mettre d'accord sur la règle Git : **une branche par tâche + une Pull Request** (voir [agents/git-guard.md](../agents/git-guard.md)).
- [ ] 🟢 Ajouter `ADMIN_PASSWORD` dans le `.env` local de chacun, puis lancer `npm run db:init`.
- [ ] 🟢 Libérer le port `3000` si `npm run dev` affiche `EADDRINUSE`.

---

## 2. Répartition à deux

### Personne 1 (Amath Alain Seck) — Front, intégration & temps réel
- [ ] 🟢 Vérifier le rendu de toutes les pages sur ordinateur (`Ctrl + Shift + R`) : `/`, `/login`, `/chat`, `/messages`, `/messages/2`, `/admin/users`, `/profile`.
- [ ] 🟢 Corriger tout élément mal aligné ou qui se chevauche, et vérifier `0` erreur dans la console (`F12`).
- [ ] 🔴 Mettre en place le temps réel avec **Socket.IO** (`feat/socketio-realtime`) :
  - partager la session Express avec Socket.IO (refuser si non connecté) ;
  - discussion générale et messages privés sans recharger la page (`dm:<min>:<max>`) ;
  - pastille **en ligne / hors ligne** en direct (multi-onglets) ;
  - couper la connexion d'un compte désactivé ou supprimé.
- [ ] 🟡 Enlever le mode prévisualisation (`isPreviewMode: true` et `data/previewData.js`) une fois tout branché.
- [ ] 🟡 *(Bonus)* Adaptation mobile basique (`390px`) sur `/login`, `/chat`, `/messages` et `/admin/users`.

### Personne 2 (Taibou) — DB, auth, messages & admin
- [x] **Étape DB & Session** *(fait sur `fix/db-session-config`)* : `.gitignore`, `db/schema.sql`, `config/db.js`, `db/init.js`, `config/session.js`, `.env.example`.
- [ ] **Connexion & sécurité** (`feat/auth-sessions`) :
  - 🟡 `models/userModel.js` (lire, créer, modifier, activer/désactiver, supprimer) ;
  - 🔴 `middlewares/requireAuth.js` (bloque si non connecté ou compte désactivé) ;
  - 🔴 `middlewares/requireAdmin.js` (renvoie `403` si pas admin) ;
  - 🔴 `controllers/authController.js` + `routes/auth.js` (`bcryptjs`, `req.session.regenerate()`, déconnexion, mot de passe) ;
  - 🟢 brancher la session dans `app.js`.
- [ ] **Messages & Administration** (`feat/chat-admin`) :
  - 🟡 `models/messageModel.js` (historique général, historique privé, sauvegarde) ;
  - 🔴 `controllers/chatController.js` + `routes/chat.js` (anti-IDOR : un membre ne lit **que** ses propres MP) ;
  - 🟡 `controllers/adminController.js` + `routes/admin.js` (ajouter, modifier, activer/désactiver, supprimer, sans s'auto-supprimer) ;
  - 🔴 à chaque ajout de membre, publier automatiquement une **notification jaune** dans la discussion générale (ex. *« L'administrateur vient d'ajouter Mamadou Diop à la plateforme. Bienvenue à lui ! »*).

---

## 3. Tests à faire ensemble avant la soutenance

- [ ] 🟢 Deux onglets ouverts : un message envoyé apparaît tout de suite dans l'autre.
- [ ] 🟢 L'admin ajoute **Mamadou Diop** → la notification jaune apparaît en direct dans la discussion générale.
- [ ] 🟢 Un membre normal essaie d'ouvrir `/admin/users` → accès refusé (`403`).
- [ ] 🟢 Un 3ᵉ membre essaie de lire un message privé entre A et B → impossible.
- [ ] 🟢 Un compte désactivé ne peut plus se connecter.
- [ ] 🟢 Envoyer `<script>alert(1)</script>` dans un message → s'affiche comme du simple texte.
- [ ] 🟢 Lancer `npm run db:init` deux fois de suite → aucune erreur, pas de doublon.
- [ ] 🟢 Vérifier avec `git status` qu'aucun `.env` ni fichier `.db` n'est envoyé sur GitHub.

---

## 4. Livrables finaux (à partager)

- [ ] 🟢 `README.md` complet (installation, lancement, comptes de test).
- [ ] 🟢 Base propre avec `npm run db:init`.
- [ ] 🟡 Rapport du projet (choix de SQLite, schéma des tables, sécurité, captures d'écran).
- [ ] 🟢 Scénario de démo répété une fois en entier avant le jour J.

---

## Règle d'or Git (en 3 lignes)

1. Avant de commencer : `git checkout main` puis `git pull --rebase origin main`.
2. Pour travailler : `git checkout -b feat/nom-de-la-tache`.
3. Pour partager : `git push -u origin feat/nom-de-la-tache` puis ouvrir une Pull Request (l'autre relit et valide).
