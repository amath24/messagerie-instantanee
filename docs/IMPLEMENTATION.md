# Fiche d'implémentation — Waxtaan (Messagerie interne temps réel)

> **Projet** : Conception et développement d'une application web de messagerie instantanée (L2 IDA — UNCHK)  
> **Binôme** : Amath Alain Seck & Taibou  
> **État de référence** : branche `feat/auth-sessions` (commit `a0e7abd`, basée sur `fix/db-session-config` / `e3f995b`)  
> **Dernière mise à jour** : 30 décembre 2026

---

## 1. Fiche d'identité & stack technique

| Composant | Technologie / Version | Rôle |
| --- | --- | --- |
| Runtime | Node.js `v24.15.0` (CommonJS) | Exécution serveur |
| Framework HTTP | Express `^5.3.0` | Routage, middlewares, rendu EJS |
| Moteur de vues | EJS `^7.0.2` | Génération HTML côté serveur (`<%= %>`) |
| Temps réel | Socket.IO `^4.8.4` | Diffusion instantanée, DM privés, présence |
| Base de données | SQLite 3 (`better-sqlite3` `^13.2.0`) | Persistance relationnelle locale (mode `WAL`) |
| Authentification | `bcryptjs` `^3.0.3` + `express-session` `^1.19.0` | Hachage mots de passe & sessions HTTP/WS |
| Configuration | `dotenv` `^18.0.10` | Variables d'environnement (`.env`) |
| Développement | `nodemon` `^3.1.14` | Redémarrage automatique (`npm run dev`) |
| Front-end | HTML5, CSS3 (tokens Stitch), JS vanilla | Interface desktop **Waxtaan** sans framework externe |

---

## 2. Ce qui a été fait (✅)

### 2.1 Base de données & configuration
- [db/schema.sql](../db/schema.sql) — tables `users` et `messages`, clés étrangères, contraintes `CHECK`, `UNIQUE` insensible à la casse sur `username`, index de performance (`idx_messages_general`, `idx_messages_dm`, `idx_users_active`).
- [config/db.js](../config/db.js) — connexion SQLite (`./data/messagerie.db` ou `DB_PATH`), mode `WAL`, `foreign_keys = ON`, application idempotente de `db/schema.sql` avec erreur explicite si absent.
- [db/init.js](../db/init.js) — script `npm run db:init` **idempotent** (seed administrateur via `ADMIN_*` dans `.env` + message système de bienvenue dans `#général`, aucun secret affiché ni codé en dur).
- [config/session.js](../config/session.js) — middleware `express-session` (`waxtaan.sid`, `HttpOnly`, `SameSite=Lax`, `secure` en production, expiration 8h).
- [.gitignore](../.gitignore) & [.env.example](../.env.example) — exclusion de `.env`, `*.db`, `*.db-wal`, `*.db-shm`, `*.sqlite*` et documentation complète des variables.

### 2.2 Couche backend MVC + services temps réel
- **Modèles** :
  - [models/userModel.js](../models/userModel.js) — CRUD complet SQL paramétré (`?`), `password_hash` exclu des fonctions publiques (`findAll`, `findById`, `findByUsername`).
  - [models/messageModel.js](../models/messageModel.js) — historique `#général`, historique privé symétrique, résumés sidebar, création messages `user` / `system`, formatage `DD/MM/YYYY HH:MM`.
- **Middlewares** :
  - [middlewares/requireAuth.js](../middlewares/requireAuth.js) — vérifie la session, recharge le compte en base à chaque requête et révoque immédiatement tout compte désactivé/supprimé.
  - [middlewares/requireAdmin.js](../middlewares/requireAdmin.js) — renvoie `403` ([views/errors/403.ejs](../views/errors/403.ejs)) pour tout utilisateur non administrateur.
- **Contrôleurs** :
  - [controllers/authController.js](../controllers/authController.js) — login `bcryptjs`, message générique anti-énumération, `req.session.regenerate()` (anti-fixation), logout (`clearCookie`), profil & changement de mot de passe.
  - [controllers/chatController.js](../controllers/chatController.js) — `#général`, sélecteur `/messages`, fil privé `/messages/:userId` scopé sur `req.user.id` (anti-IDOR), fallbacks `POST`.
  - [controllers/adminController.js](../controllers/adminController.js) — CRUD utilisateurs, blocage auto-désactivation/auto-suppression/auto-rétrogradation, **notification système automatique dans `#général`** à chaque ajout de membre, coupure live des sockets à la désactivation/suppression.
- **Routes & point d'entrée** :
  - [routes/auth.js](../routes/auth.js), [routes/chat.js](../routes/chat.js), [routes/admin.js](../routes/admin.js), [app.js](../app.js) (session partagée Express + Socket.IO via `io.engine.use(sessionMiddleware)` et gestionnaires `404` / `500` Express 5).
- **Socket.IO** :
  - [sockets/index.js](../sockets/index.js) — handshake authentifié par session partagée, présence multi-onglets (`Map<userId, Set<socketId>>`), salon `general`, rooms privées `dm:<min>:<max>`, indicateurs de frappe, déconnexion forcée en direct (`disconnectUserSockets`).

### 2.3 Front-end Waxtaan (EJS + CSS + JS vanilla)
- **Vues** : [index.ejs](../views/index.ejs), [login.ejs](../views/login.ejs), [chat.ejs](../views/chat.ejs), [messages.ejs](../views/messages.ejs), [admin/users.ejs](../views/admin/users.ejs), [profile.ejs](../views/profile.ejs), [errors/403.ejs](../views/errors/403.ejs), [errors/404.ejs](../views/errors/404.ejs), [errors/500.ejs](../views/errors/500.ejs).
- **Partials** : `head.ejs`, `sidebar-members.ejs`, `message-item.ejs`, `connection-banner.ejs`, `scripts.ejs`.
- **Styles plats Stitch** : `tokens.css`, `style.css`, `chat.css`, `admin.css` (palette `#008069`, `#EFEAE2`, `#D9FDD3`, `#FFEECD`, zéro dégradé, zéro `backdrop-blur`, transitions `0ms`).
- **JS client anti-XSS (`textContent` uniquement)** : `app.js`, `auth.js`, `chat.js`, `messages.js`, `admin.js`.
- **Assets** : 3 captures Stitch copiées dans `public/images/mockups/`.
- **Nettoyage** : suppression de `data/previewData.js` (0 référence restante) et de `views/partials/rail.ejs`.

### 2.4 Documentation, gouvernance & Git
- [AGENTS.md](../AGENTS.md), [agents/color-code.md](../agents/color-code.md), [agents/git-guard.md](../agents/git-guard.md).
- [docs/TASKS.md](TASKS.md) (suivi en binôme Amath & Taibou avec niveaux de difficulté).
- [README.md](../README.md) mis à jour pour refléter l'état complet du projet.
- **Branches poussées sur GitHub** (zéro push direct sur `main`, zéro `.env` / `.db` suivi) :
  - `fix/db-session-config` (`e3f995b`)
  - `feat/auth-sessions` (`a0e7abd`)

---

## 3. Ce qui n'a PAS été fait (⏳)

| Élément | Statut | Raison / Priorité |
| --- | --- | --- |
| **Merge des Pull Requests dans `main`** | Non fait | En attente de relecture/merge avec Taibou (`fix/db-session-config` puis `feat/auth-sessions`). |
| **Adaptation mobile (`390px`)** | Non fait | Bonus optionnel — le projet est prioritairement desktop (`>= 1024px`). |
| **Audit visuel automatisé dans Chrome** | Non fait | Le débogage distant Chrome (`DevToolsActivePort`) n'était pas activé dans l'environnement ; test manuel fait par Amath. |
| **Chargement des polices `Archivo` / `Commissioner`** | Non fait | Polices système de repli utilisées pour éviter une dépendance CDN externe (fonctionnement hors-ligne). |
| **Store de session persistant (SQLite / Redis)** | Non fait | `MemoryStore` par défaut d'`express-session` — suffisant en démo locale, mais réinitialisé à chaque redémarrage serveur. |
| **Protection CSRF par token dédié** | Non fait | Mitigation partielle via `SameSite=Lax` sur le cookie de session (suffisant en L2, à mentionner comme limite). |
| **Rate-limiting sur `/login`** | Non fait | Amélioration de sécurité hors périmètre minimal L2. |
| **Suppression / édition de messages & pagination** | Non fait | Non exigé par le socle fonctionnel (historique limité à `200` derniers messages). |
| **Rapport académique & slides de soutenance** | Non fait | Livrables finaux à rédiger (cette fiche sert de base technique directe). |
| **Renforcement de `SESSION_SECRET` local** | À faire en local | La valeur locale actuelle fait 9 caractères ; remplacer par une chaîne aléatoire longue avant déploiement. |

---

## 4. Aspects techniques détaillés

### 4.1 Architecture applicative

```mermaid
flowchart TB
  Browser["Navigateur desktop (EJS + JS vanilla + Socket.IO client)"]
  Express["app.js — Express 5 + HTTP + Socket.IO 4"]
  Session["config/session.js (express-session)"]
  AuthMW["middlewares/requireAuth.js & requireAdmin.js"]
  Routes["routes/ (auth, chat, admin)"]
  Controllers["controllers/ (auth, chat, admin)"]
  Sockets["sockets/index.js (présence, general, dm)"]
  Models["models/ (userModel, messageModel)"]
  DB["config/db.js — SQLite 3 (WAL, foreign_keys=ON)"]

  Browser <-->|HTTP / EJS| Express
  Browser <-->|WebSocket| Sockets
  Express --> Session
  Sockets --> Session
  Express --> Routes --> AuthMW --> Controllers
  Controllers --> Models --> DB
  Controllers -->|emitSystemMessage / disconnectUserSockets| Sockets
  Sockets --> Models
```

### 4.2 Justification du choix SQLite 3 (`better-sqlite3`)
- Base **relationnelle SQL complète** (clés étrangères, `CHECK`, `UNIQUE`, transactions, index).
- **Zéro dépendance réseau ni serveur externe** : idéal pour une soutenance hors-ligne sur n'importe quel poste (contrairement à Supabase qui demande Internet et met en pause les projets gratuits inactifs).
- Déjà installé dans `package.json`, requêtes synchrones simples, sûres (paramétrées `?`) et très rapides.
- Schéma facilement transposable vers MySQL 8 ou PostgreSQL si nécessaire.

### 4.3 Schéma relationnel de la base de données

```mermaid
erDiagram
  USERS ||--o{ MESSAGES : "sender_id (NULL si system)"
  USERS ||--o{ MESSAGES : "recipient_id (NULL si general)"

  USERS {
    INTEGER id PK
    TEXT first_name
    TEXT last_name
    TEXT username UK
    TEXT email UK "NULL autorisé"
    TEXT password_hash
    TEXT role "admin | member"
    INTEGER is_active "0 | 1"
    TEXT color_key "group | a | b | c | d | e"
    TEXT created_at
    TEXT updated_at
  }

  MESSAGES {
    INTEGER id PK
    TEXT scope "general | dm"
    TEXT kind "user | system"
    INTEGER sender_id FK "NULL si system"
    INTEGER recipient_id FK "NULL si general"
    TEXT content "1..2000 caractères"
    TEXT created_at
  }
```

**Contraintes métier garanties par SQLite** :
- `users.username` unique insensible à la casse (`COLLATE NOCASE`).
- Un message `general` a obligatoirement `recipient_id IS NULL`.
- Un message `dm` est obligatoirement `kind = 'user'`, avec `sender_id` et `recipient_id` non nuls et **distincts** (`sender_id != recipient_id`).
- `content` non vide (`length(trim(content)) BETWEEN 1 AND 2000`).
- Mode `WAL` activé + `foreign_keys = ON`.

### 4.4 Flux d'authentification & partage de session

```mermaid
sequenceDiagram
  actor U as Utilisateur
  participant C as authController
  participant M as userModel / SQLite
  participant S as express-session
  participant WS as Socket.IO

  U->>C: POST /login (username, password)
  C->>M: findByUsernameWithPassword(username)
  C->>C: bcrypt.compare(password, passwordHash)
  C->>S: req.session.regenerate() + userId + save()
  S-->>U: 302 /chat + Cookie waxtaan.sid (HttpOnly, SameSite=Lax)
  U->>WS: Handshake Socket.IO (cookie envoyé automatiquement)
  WS->>M: findById(session.userId) & vérifie isActive
  WS-->>U: Connexion acceptée + presence:list
```

### 4.5 Contrat des événements Socket.IO

| Événement | Sens | Payload principal | Sécurité / Règle |
| --- | --- | --- | --- |
| `presence:list` | Serveur → Client | `{ onlineUserIds }` | Envoyé au handshake |
| `presence:update` | Serveur → Tous | `{ userId, userName, isOnline, onlineUserIds }` | Gère le multi-onglets (`Map<userId, Set<socketId>>`) |
| `chat:general:send` | Client → Serveur | `{ content }` | Re-vérifie `isActive`, valide `1..2000` car. |
| `chat:general:new` | Serveur → `general` | `{ id, type:'user', senderId, senderName, senderColorKey, content, timeLabel }` | Sauvegardé avant diffusion |
| `chat:system:new` | Serveur → `general` | `{ id, type:'system', content, timeLabel }` | Déclenché par `adminController.createUser` |
| `chat:typing` | Bidirectionnel | `{ scope:'general', userId, userName, isTyping }` | Diffusé aux autres clients du salon |
| `dm:join` | Client → Serveur | `{ recipientId }` | Rejoint `dm:<min>:<max>` après contrôle |
| `dm:send` | Client → Serveur | `{ recipientId, content }` | Destinataire actif requis, `!= self` |
| `dm:new` | Serveur → `dm:<min>:<max>` | `{ id, senderId, recipientId, content, timeLabel, ... }` | Isolé : aucun 3ᵉ utilisateur ne reçoit |
| `dm:typing` | Bidirectionnel | `{ senderId, isTyping }` | Uniquement dans la room privée |
| `chat:error` / `dm:error` | Serveur → Client | `{ message }` | Retour propre d'erreur / refus |

### 4.6 Mesures de sécurité mises en place

| Risque | Protection appliquée |
| --- | --- |
| Mots de passe compromis | `bcryptjs` (facteur de coût `10`), `password_hash` jamais retourné par les fonctions publiques |
| Injection SQL | 100 % de requêtes préparées paramétrées (`?`) avec `better-sqlite3` |
| Fixation de session | `req.session.regenerate()` après authentification réussie |
| Vol de cookie JS / CSRF basique | Cookie `HttpOnly`, `SameSite=Lax`, `secure` en production |
| Énumération de comptes | Même message `Identifiant ou mot de passe incorrect.` si login ou mot de passe invalide |
| Escalade de privilèges | `requireAuth` + `requireAdmin` (`403`) sur **toutes** les routes `/admin/*` |
| IDOR (lecture DM d'un tiers) | Requêtes SQL filtrées par `req.user.id` + rooms Socket.IO `dm:<min>:<max>` |
| XSS (stored / DOM) | Échappement EJS strict (`<%= %>`) + construction DOM via `textContent` (aucun `innerHTML`) |
| Compte désactivé encore actif | Re-vérification `is_active` à chaque requête HTTP **et** à chaque événement WS + `disconnectUserSockets()` |
| Auto-blocage administrateur | Interdiction serveur de s'auto-désactiver, s'auto-supprimer ou se retirer le rôle `admin` |
| Fuite de secrets Git | `.env` et `*.db*` ignorés dans `.gitignore`, aucun mot de passe en dur |

### 4.7 Design system **Waxtaan** (fidélité Stitch)
- Surface strictement plate : zéro dégradé, zéro `backdrop-blur`, transitions `0ms`.
- Palette : `#008069` (vert principal), `#EFEAE2` (fond discussion), `#D9FDD3` (bulle envoyée), `#FFFFFF` (bulle reçue), `#FFEECD` (notification système centrée), `#25D366` / `#8696A0` (présence en ligne / hors ligne).
- Séparation CSS / JS stricte : classes `.js-*` réservées aux scripts, jamais stylées en CSS.

---

## 5. Vérifications & tests réalisés

| Suite de vérification | Résultat | Ce qui a été validé |
| --- | --- | --- |
| `audit_html_css.js` | ✅ 8/8 routes | Balises HTML équilibrées, 0 ID dupliqué, 0 classe CSS manquante, 0 asset cassé, 0 style inline |
| `verify_b1.js` (DB & session) | ✅ Passé | Idempotence double `db:init`, contraintes `CHECK`/`UNIQUE`, `config/session.js` sans effet de bord DB |
| `verify_auth.js` (Auth & RBAC) | ✅ 10/10 | `302 /login`, `401` générique, `403` compte désactivé, cookie `HttpOnly`, changement mot de passe, révocation live, logout |
| `verify_full_app.js` (E2E + WS) | ✅ 11/11 | Notif système *Mamadou Diop*, anti-auto-suppression, `403` membre sur `/admin/*`, échappement XSS, anti-IDOR DM, Socket.IO (auth, multi-onglets, isolation `dm:1:2`, coupure live) |
| Test réel sur `./data/messagerie.db` | ✅ Passé | `.env` vérifié (7 clés), `npm run db:init` idempotent (`admin` + message de bienvenue), test manuel utilisateur validé (`ce bon`) |

---

## 6. Lancement & scénario de démonstration jury

### Lancement
```bash
npm install
# Remplir .env à partir de .env.example (SESSION_SECRET long + ADMIN_PASSWORD 8+ car.)
npm run db:init
npm run dev
```

### Scénario de démo recommandé (5 minutes)
1. **Connexion admin** (`http://localhost:3000/login`) avec `admin`.
2. **Espace admin** (`⋮` → *Administration*) : créer **Mamadou Diop** (`m.diop`).
3. **Notification système temps réel** : montrer dans `#général` la bannière jaune *« L'administrateur vient d'ajouter Mamadou Diop à la plateforme. Bienvenue à lui ! »*.
4. **Temps réel & présence** : ouvrir une fenêtre privée avec `m.diop` → montrer la pastille verte en direct et l'échange sans rechargement dans `#général`.
5. **Sécurité & confidentialité** :
   - montrer qu'un membre normal obtient `403 Accès refusé` sur `/admin/users` ;
   - échanger un message privé et expliquer l'isolation `dm:<min>:<max>` ;
   - désactiver `m.diop` depuis l'admin → déconnexion immédiate.
