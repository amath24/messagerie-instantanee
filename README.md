# FilDirect — Messagerie instantanée interne (Projet L2)

Application web desktop de messagerie instantanée temps réel réalisée avec **Node.js**, **Express 5**, **EJS 7**, **Socket.IO 4** et **SQLite (`better-sqlite3`)** dans le cadre du cursus **IDA (UNCHK)**.

## Aperçu des 3 maquettes intégrées (Stitch)

| 1. Connexion (`/login`) | 2. Messagerie (`/chat` & `/messages/:id`) | 3. Administration (`/admin/users`) |
| :---: | :---: | :---: |
| ![Connexion FilDirect](public/images/mockups/connexion.png) | ![Messagerie FilDirect](public/images/mockups/messagerie.png) | ![Administration FilDirect](public/images/mockups/administration.png) |

---

## Où on en est (État d'avancement)

### ✅ Fait (Front-end FilDirect & gouvernance)
- **Intégration fidèle du design system Stitch** (`stitch_messagerie_interne_style_whatsapp/`) :
  - Palette exacte **FilDirect** (`#008069` vert principal, `#EFEAE2` fond discussion, `#D9FDD3` bulle envoyée, `#FFFFFF` bulle reçue, `#FFEECD` notification système, `#25D366` / `#8696A0` présence).
  - Interface plate, sobre, sans dégradé, sans `backdrop-blur`, sans animation superflue (`0ms`).
  - Les 3 images Stitch sont copiées dans `public/images/mockups/` et affichées sur la page d'accueil (`/`) ainsi que dans ce `README.md`.
- **Correction EJS 7** : remplacement des commentaires JSP invalides (`<%-- ... --%>`) par `<%# ... %>`.
- **Partials EJS réutilisables** (`views/partials/`) : `head.ejs`, `sidebar-members.ejs` (en-tête utilisateur + menu `⋮` + *Discussion générale* épinglée + contacts), `message-item.ejs` (notif système `#FFEECD` vs bulles), `connection-banner.ejs`, `scripts.ejs`.
- **Vues desktop complètes** (`views/`) :
  - `index.ejs` — accueil avec galerie des 3 écrans Stitch
  - `login.ejs` — connexion (bandeau vert `#008069`, carte centrée, identifiant + mot de passe)
  - `chat.ejs` — *Discussion générale* temps réel (style WhatsApp Web 2 colonnes)
  - `messages.ejs` — messagerie privée 1-à-1 + état vide *« Sélectionnez une conversation »*
  - `admin/users.ejs` — tableau d'administration (`Nom`, `Prénom`, `Identifiant`, `Rôle`, `Statut`, `Actions` + filtres + modales ajouter / modifier / supprimer)
  - `profile.ejs` — profil et changement de mot de passe
  - `errors/403.ejs`, `errors/404.ejs`, `errors/500.ejs` — pages d'erreur
- **CSS modulaire** (`public/css/`) : `tokens.css`, `style.css`, `chat.css`, `admin.css`.
- **JS client modulaire & anti-XSS** (`public/js/`) : `app.js`, `auth.js`, `chat.js`, `messages.js`, `admin.js` (aucun `innerHTML` sur données utilisateur — `textContent` uniquement).
- **Routes de prévisualisation UI** (`app.js`, `routes/auth.js`, `routes/chat.js`, `routes/admin.js`, `data/previewData.js`).
- **Guides d'équipe & IA** :
  - [AGENTS.md](AGENTS.md) — index racine
  - [agents/color-code.md](agents/color-code.md) — conventions de nommage, couches, JSDoc, VS Code & tokens **FilDirect**
  - [agents/git-guard.md](agents/git-guard.md) — garde-fou Git & checklist anti-hallucination IA

### ⏳ Reste à faire (Backend & livrables)
- [ ] Implémenter `db/schema.sql`, `db/init.js` (tables `users` avec `first_name`/`last_name`/`username`, `messages` + seed admin/membres) et `config/db.js`.
- [ ] Configurer `config/session.js` et partager la session avec Socket.IO (`io.engine.use(...)`).
- [ ] Implémenter `middlewares/requireAuth.js`, `middlewares/requireAdmin.js` et vérification `is_active`.
- [ ] Implémenter `models/`, `services/` et `controllers/` (auth bcrypt, CRUD admin + notification système jaune dans *Discussion générale*, historique général & DM anti-IDOR).
- [ ] Implémenter `sockets/index.js` (présence temps réel, `chat:general:*`, `dm:*`, déconnexion live des comptes désactivés).
- [ ] Supprimer `data/previewData.js` une fois le backend branché.
- [ ] Compléter le rapport final.

---

## Démarrage rapide (mode prévisualisation UI)

```bash
npm install
npm run dev
```

Puis ouvrir `http://localhost:3000` dans un navigateur desktop.

Pages disponibles :
- `/` — Accueil & galerie des 3 écrans Stitch
- `/login` — Connexion
- `/chat` — Discussion générale
- `/messages` et `/messages/2` — Messagerie privée
- `/admin/users` — Administration des utilisateurs
- `/profile` — Mon profil
