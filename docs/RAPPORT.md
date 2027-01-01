# Rapport de projet — Waxtaan (Messagerie interne temps réel)

**Université** : UNCHK — Licence 2 IDA (Informatique, Développement d'Applications)  
**Intitulé** : Conception et développement d'une application web de messagerie instantanée  
**Auteurs** : Amath Alain Seck & Taibou  
**Année académique** : 2026

---

## 1. Introduction & contexte

Les équipes étudiantes et professionnelles ont besoin d'un outil d'échange interne simple, rapide, confidentiel et immédiatement compréhensible. **Waxtaan** répond à ce besoin sous la forme d'une application web de messagerie instantanée temps réel, inspirée de l'ergonomie sobre de WhatsApp Web, permettant :
- une **discussion générale** ouverte à tous les membres actifs ;
- des **échanges privés 1-à-1** strictement confidentiels ;
- le suivi en direct de la **présence** (en ligne / hors ligne) ;
- un **espace d'administration** permettant de gérer les comptes et d'annoncer automatiquement l'arrivée de nouveaux membres.

---

## 2. Cahier des charges & objectifs fonctionnels

| Module | Exigence | Statut |
| --- | --- | --- |
| Authentification | Connexion par identifiant/mot de passe haché (`bcryptjs`), gestion de session, déconnexion | Implémenté |
| Rôles & droits | Rôles `admin` et `member`, blocage `403` des non-administrateurs sur `/admin/*` | Implémenté |
| Administration | CRUD utilisateurs, activation/désactivation immédiate, protection contre l'auto-suppression | Implémenté |
| Notification système | Publication automatique dans `#général` à chaque ajout de membre (ex. *Mamadou Diop*) | Implémenté |
| Discussion générale | Envoi/réception temps réel sans rechargement, auteur, horodatage, distinction visuelle message / notif système | Implémenté |
| Messagerie privée | Historique persistant 1-à-1, confidentialité stricte anti-IDOR | Implémenté |
| Présence temps réel | Pastille en ligne / hors ligne mise à jour à chaque connexion / déconnexion (multi-onglets) | Implémenté |
| UX & Responsive | Cible desktop prioritaire (`>= 1024px`) + adaptation mobile basique (`390px`) | Implémenté |

---

## 3. Choix techniques & justification

- **Node.js + Express 5** : serveur léger, écosystème riche, idéal pour combiner rendu SSR (**EJS**) et WebSockets (**Socket.IO**).
- **EJS 7** : moteur de templates simple qui échappe automatiquement les données utilisateur (`<%= %>`) pour limiter les failles XSS.
- **Socket.IO 4** : communication bidirectionnelle temps réel robuste avec rooms (`general`, `dm:<min>:<max>`) et reconnexion automatique.
- **SQLite 3 (`better-sqlite3`)** : base relationnelle SQL complète (clés étrangères, `CHECK`, `UNIQUE`, index) sans dépendance à un serveur externe ni à Internet — un atout majeur pour une démonstration locale fiable devant un jury.
- **`bcryptjs` + `express-session`** : hachage sécurisé et sessions serveur partagées entre Express et Socket.IO.
- **HTML / CSS / JS vanilla** : zéro framework lourd, design plat fidèle au système **Waxtaan** (Stitch), transitions `0ms`.

---

## 4. Architecture & modèle de données

L'application respecte une séparation stricte des responsabilités :
- `routes/` — déclaration des URL et middlewares d'accès (`requireAuth`, `requireAdmin`)
- `controllers/` — validation des entrées, logique métier HTTP, appels aux modèles et rendu EJS
- `models/` — requêtes SQL paramétrées (`userModel.js`, `messageModel.js`)
- `middlewares/` — authentification active et contrôle de rôle administrateur
- `sockets/` — gestion du temps réel, des rooms privées et de la présence multi-onglets
- `views/` — templates EJS réutilisables (`partials/`, `admin/`, `errors/`)
- `public/` — styles modulaires (`tokens.css`, `style.css`, `chat.css`, `admin.css`) et scripts clients anti-XSS (`textContent`)

*(Insérer ici les diagrammes d'architecture, `erDiagram` et `sequenceDiagram` disponibles dans [docs/IMPLEMENTATION.md](IMPLEMENTATION.md).)*

### Tables SQLite (`db/schema.sql`)
1. **`users`** : `id`, `first_name`, `last_name`, `username` (UNIQUE, `COLLATE NOCASE`), `email` (optionnel `NULL`, UNIQUE), `password_hash`, `role` (`admin` | `member`), `is_active` (`0` | `1`), `color_key`, `created_at`, `updated_at`.
2. **`messages`** : `id`, `scope` (`general` | `dm`), `kind` (`user` | `system`), `sender_id` (FK → `users.id`), `recipient_id` (FK → `users.id`), `content` (`1..2000` caractères), `created_at`.

---

## 5. Sécurité & bonnes pratiques

- **Mots de passe** : hachés avec `bcryptjs` (coût `10`), jamais stockés en clair ni exposés dans les réponses/logs.
- **Injections SQL** : 100 % de requêtes préparées paramétrées (`?`).
- **Sessions** : cookies `HttpOnly`, `SameSite=Lax`, `secure` en production, `req.session.regenerate()` après login (anti-fixation).
- **Confidentialité DM (anti-IDOR)** : requêtes SQL scopées sur `req.user.id` et rooms Socket.IO `dm:<min>:<max>` empêchant tout tiers de lire ou recevoir un échange privé.
- **XSS** : échappement EJS strict (`<%= %>`) et création DOM côté client via `textContent` (aucun `innerHTML`).
- **Révocation immédiate** : vérification `is_active = 1` à chaque requête et événement Socket.IO + déconnexion forcée (`disconnectUserSockets`) dès qu'un admin désactive ou supprime un compte.
- **Hygiène Git** : `.env`, `*.db`, `*.db-wal`, `*.db-shm` ignorés dans `.gitignore` ; workflow par branches et Pull Requests documenté dans `agents/git-guard.md`.

### Limites connues & pistes d'amélioration
- Le store de session par défaut (`MemoryStore`) est adapté à la démonstration locale mais devrait être remplacé par un store persistant (SQLite / Redis) en production.
- Ajout possible d'un rate-limiting sur `/login`, de jetons CSRF dédiés, de pagination des messages et d'un chargement local des polices `Archivo` / `Commissioner`.

---

## 6. Interfaces réalisées

| Page | Capture | Rôle |
| --- | --- | --- |
| Connexion (`/login`) | `public/images/mockups/connexion.png` | Authentification sécurisée |
| Messagerie (`/chat`, `/messages/:id`) | `public/images/mockups/messagerie.png` | Discussion générale, notif `#FFEECD`, DM, présence |
| Administration (`/admin/users`) | `public/images/mockups/administration.png` | CRUD utilisateurs, filtres, modales |

*(À compléter avec les captures d'écran finales prises en cours de démonstration réelle.)*

---

## 7. Tests & validation

- **Initialisation DB** : `npm run db:init` vérifié idempotent (double exécution sans doublon), contraintes `CHECK` / `UNIQUE` validées.
- **Auth & RBAC** : `10/10` tests passés (redirection non connecté, erreurs `401` génériques, `403` compte désactivé / non-admin, changement de mot de passe, révocation live, déconnexion).
- **Bout-en-bout & Socket.IO** : `11/11` tests passés (notification système automatique *Mamadou Diop*, anti-auto-suppression, échappement XSS, anti-IDOR DM, handshake WS authentifié, présence multi-onglets, isolation `dm:1:2`, coupure live).
- **Inscription & discussions sur invitation** : tests passés (`verify_register_rooms.js`) — création d'un nouveau compte personne via `/register` (rôle `member`, rejet doublon `409`, notification système dans `#général`), création de salon de groupe (`/rooms`), blocage `403` des non-invités, invitation de nouveaux membres et échanges temps réel.
- **Audit HTML/CSS** : `8/8` routes valides (balises équilibrées, 0 ID dupliqué, 0 classe manquante, 0 asset cassé).
- **Test manuel navigateur** : validé en local avec le compte `admin` et création d'un nouveau compte utilisateur (*taibou diallo*, test des messages généraux et privés enregistrés en base SQLite).

---

## 8. Conclusion

Le projet **Waxtaan** atteint l'ensemble des objectifs fonctionnels et de sécurité attendus : une messagerie interne desktop claire, modulaire et temps réel, accompagnée d'un espace d'administration complet et d'une documentation technique structurée pour le travail en binôme.
