# FilDirect — Messagerie interne temps réel (Projet L2)

Application web desktop de messagerie instantanée temps réel réalisée avec **Node.js**, **Express 5**, **EJS 7**, **Socket.IO 4**, **express-session**, **bcryptjs** et **SQLite 3 (`better-sqlite3`)** dans le cadre du cursus **IDA (UNCHK)**.

## Aperçu des 3 écrans principaux (maquettes Stitch)

| 1. Connexion (`/login`) | 2. Messagerie (`/chat` & `/messages/:id`) | 3. Administration (`/admin/users`) |
| :---: | :---: | :---: |
| ![Connexion FilDirect](public/images/mockups/connexion.png) | ![Messagerie FilDirect](public/images/mockups/messagerie.png) | ![Administration FilDirect](public/images/mockups/administration.png) |

---

## Fonctionnalités implémentées

- **Base de données SQLite 3 (`better-sqlite3`)** :
  - Schéma relationnel `users` et `messages` ([db/schema.sql](db/schema.sql)) avec contraintes `CHECK`, clés étrangères et index.
  - Script d'initialisation idempotent ([db/init.js](db/init.js)) avec création du compte administrateur et message système de bienvenue.
- **Authentification & sécurité serveur** :
  - Hachage des mots de passe avec `bcryptjs`.
  - Sessions `express-session` (`HttpOnly`, `SameSite=Lax`, `secure` en production) partagées avec Socket.IO.
  - Régénération de session après connexion (`req.session.regenerate()`) et message d'erreur générique anti-énumération.
  - Middlewares `requireAuth` (révocation immédiate si compte désactivé/supprimé) et `requireAdmin` (`403` pour les non-admins).
  - Protection XSS stricte : échappement EJS (`<%= %>`) et construction DOM via `textContent`.
- **Discussion générale temps réel (`/chat`)** :
  - Envoi/réception instantanés via Socket.IO sans rechargement, auteur, horodatage `DD/MM/YYYY HH:MM` et indicateur de frappe.
  - Distinction visuelle stricte entre messages utilisateurs et notifications système centrées (`#FFEECD`).
- **Messagerie privée 1-à-1 (`/messages` & `/messages/:userId`)** :
  - Historique persistant symétrique et isolation stricte anti-IDOR (rooms Socket.IO `dm:<min>:<max>` et requêtes SQL scopées sur `req.user.id`).
- **Présence temps réel** :
  - Pastilles vert/gris mises à jour instantanément à chaque connexion/déconnexion (support multi-onglets).
- **Espace d'administration (`/admin/users`)** :
  - CRUD complet (ajouter, modifier, activer/désactiver, supprimer) avec protection contre l'auto-désactivation/auto-suppression.
  - Notification système automatique dans la **Discussion générale** (ex. *« L'administrateur vient d'ajouter Mamadou Diop à la plateforme. Bienvenue à lui ! »*) diffusée en direct via Socket.IO.
  - Déconnexion immédiate des sockets actives lors d'une désactivation ou suppression.

---

## Installation & démarrage rapide

### 1. Installer les dépendances
```bash
npm install
```

### 2. Configurer l'environnement
Copier `.env.example` en `.env` puis renseigner des valeurs fortes (ne jamais commiter `.env`) :
```env
PORT=3000
SESSION_SECRET=une_longue_chaine_aleatoire
DB_PATH=./data/messagerie.db
ADMIN_FIRST_NAME=Admin
ADMIN_LAST_NAME=FilDirect
ADMIN_USERNAME=admin
ADMIN_EMAIL=
ADMIN_PASSWORD=un_mot_de_passe_fort_8_car_min
```

### 3. Initialiser la base SQLite (idempotent)
```bash
npm run db:init
```

### 4. Lancer l'application
```bash
npm run dev
# ou en production :
npm start
```

Ouvrir `http://localhost:3000/login` dans un navigateur desktop.

---

## Pages disponibles

| URL | Accès | Rôle |
| --- | --- | --- |
| `/` | Public | Accueil & galerie des 3 maquettes Stitch |
| `/login` | Public | Connexion |
| `/chat` | Authentifié | Discussion générale temps réel |
| `/messages` | Authentifié | Sélection d'une conversation privée |
| `/messages/:userId` | Authentifié | Discussion privée 1-à-1 confidentielle |
| `/profile` | Authentifié | Profil & changement de mot de passe |
| `/admin/users` | Admin uniquement (`403` sinon) | Gestion CRUD des utilisateurs |

---

## Architecture du dépôt

```text
messagerie-instantanee/
├── AGENTS.md                 # Guide d'entrée contributeurs & assistants IA
├── agents/
│   ├── color-code.md         # Conventions de nommage, couches, VS Code & tokens FilDirect
│   └── git-guard.md          # Garde-fou Git & checklist anti-hallucination IA
├── docs/
│   └── TASKS.md              # Suivi des tâches en binôme (Amath & Taibou)
├── app.js                    # Point d'entrée Express 5 + HTTP + Socket.IO
├── config/                   # db.js (SQLite WAL) & session.js (express-session)
├── db/                       # schema.sql & init.js (seed admin idempotent)
├── middlewares/              # requireAuth.js & requireAdmin.js
├── models/                   # userModel.js & messageModel.js
├── controllers/              # authController.js, chatController.js & adminController.js
├── routes/                   # auth.js, chat.js & admin.js
├── sockets/                  # index.js (auth, présence, general, dm)
├── views/                    # Templates EJS (pages, partials/, admin/, errors/)
└── public/                   # css/ (tokens, style, chat, admin), js/, images/mockups/
```

## Documentation d'équipe

- [Plan des tâches (Amath & Taibou)](docs/TASKS.md)
- [Guide d'entrée IA & contributeurs](AGENTS.md)
- [Coloration & lisibilité du code](agents/color-code.md)
- [Garde-fou Git & IA](agents/git-guard.md)
