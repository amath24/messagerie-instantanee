# AGENTS.md — Coloration & lisibilité du code en binôme

> **Auteurs de référence** : Amath Alain Seck & coéquipière (binôme intégration front / code)  
> **Design system de référence** : `FilDirect — Messagerie Interne` (`stitch_messagerie_interne_style_whatsapp/`)

---

## 1. Conventions de nommage

| Élément | Convention | Exemple conforme | À éviter |
|---|---|---|---|
| Fichiers JS (backend / front) | `camelCase.js` | `messageModel.js`, `requireAuth.js` | `Message_Model.js` |
| Vues EJS & partials | `kebab-case.ejs` | `sidebar-members.ejs`, `message-item.ejs` | `SidebarMembers.ejs` |
| Feuilles CSS | `kebab-case.css` | `tokens.css`, `chat.css` | `StyleChat.css` |
| Classes CSS (BEM léger) | `.bloc__element--modificateur` | `.msg--sent`, `.msg--system` | `.greenBox`, `.div2` |
| Hooks JS dans le HTML | `.js-<rôle>` (jamais stylés en CSS) | `.js-chat-feed`, `.js-admin-search` | `.chat-feed` modifié à l'aveugle |
| Variables & fonctions JS | `camelCase` | `applyPresenceList()`, `recipientId` | `Apply_Presence()` |
| Constantes globales | `UPPER_SNAKE_CASE` | `MAX_LEN`, `DEFAULT_PORT` | `maxLenGlobal` |
| Tables & colonnes SQL | `snake_case` | `users`, `first_name`, `last_name`, `username`, `is_active` | `UsersTable`, `isActive` |
| Événements Socket.IO | `<domaine>:<action>` | `chat:general:send`, `dm:new`, `presence:update` | `sendMsg`, `newMessage2` |

### Règle d'or `.js-*` vs styles CSS
- Les classes sans préfixe (`.btn`, `.msg--system`, `.badge--active`) appartiennent **uniquement** au design CSS.
- Les classes préfixées `.js-*` appartiennent **uniquement** aux sélecteurs `document.querySelector()` dans `public/js/`.

---

## 2. Organisation stricte des couches

| Dossier | Responsabilité unique | Ne doit JAMAIS contenir |
|---|---|---|
| `routes/` | Déclaration des URL + middlewares (`requireAuth`, `requireAdmin`) | Requêtes SQL, logique métier longue |
| `controllers/` | Lecture `req`, validation, appel `services/` ou `models/`, réponse `res.render()` / `res.redirect()` | SQL brut |
| `services/` | Règles métier transverses (ex. création membre + notif système dans *Discussion générale*) | Objets `req` / `res` Express |
| `models/` | Accès SQL paramétrés (`better-sqlite3`) | HTML, logique HTTP |
| `middlewares/` | Contrôle session, rôles (`admin`/`member`), statut `is_active`, erreurs | Rendu métier complexe |
| `sockets/` | Auth via session partagée, rooms (`general`, `dm:min:max`), présence temps réel | Validation uniquement côté client |
| `views/` | Templates EJS propres + `partials/` réutilisables | SQL ou gros blocs JS inline |
| `public/css/` | `tokens.css` (palette Stitch), `style.css`, `chat.css`, `admin.css` | Couleurs hexadécimales en dur répétées |
| `public/js/` | Scripts modulaires (`app.js`, `auth.js`, `chat.js`, `messages.js`, `admin.js`) | `innerHTML` avec des données utilisateur |
| `db/` | `schema.sql` et script `init.js` idempotent | Mots de passe en clair |

---

## 3. Règles de commentaires & JSDoc

1. En-tête de fichier court (`@file`) précisant son rôle.
2. JSDoc obligatoire sur toute fonction exportée ou helper partagé (`@param`, `@returns`, `@security`).
3. Commentaires EJS valides uniquement : `<%# commentaire %>` (jamais `<%-- --%>`, invalide en EJS 7).
4. Commenter le *pourquoi* (règle métier ou contrainte sécurité), pas l'évidence.
5. Marqueurs `TODO` normés : `// TODO(amath): ...` ou `// TODO(binome): ...`.

---

## 4. Coloration syntaxique & VS Code en binôme

- **Thème recommandé** : *One Dark Pro* ou *GitHub Dark Default*.
- **Police** : `JetBrains Mono` ou `Cascadia Code`.
- **Extensions** : `DigitalBrainstem.javascript-ejs-support`, `esbenp.prettier-vscode`, `dbaeumer.vscode-eslint`, `naumovs.color-highlight`, `eamodio.gitlens`.

```json
{
  "editor.tabSize": 2,
  "editor.insertSpaces": true,
  "editor.formatOnSave": true,
  "editor.bracketPairColorization.enabled": true,
  "editor.guides.bracketPairs": "active",
  "editor.semanticHighlighting.enabled": true,
  "editor.rulers": [100],
  "files.associations": { "*.ejs": "html" }
}
```

---

## 5. Tokens CSS FilDirect (`public/css/tokens.css`)

Toute nouvelle couleur **doit** utiliser une variable CSS de `public/css/tokens.css` (zéro dégradé, zéro `backdrop-blur`, transitions `0ms`) :

| Rôle sémantique | Variable CSS | Valeur |
|---|---|---|
| Action principale & bandeau login | `--color-primary` | `#008069` |
| Survol action principale | `--color-primary-hover` | `#006b58` |
| Fond conversation | `--chat-canvas` | `#efeae2` |
| Bulle message envoyé (moi) | `--msg-sent-bg` | `#d9fdd3` |
| Bulle message reçu | `--msg-received-bg` | `#ffffff` |
| **Notification système centrée** | `--msg-system-bg` | `#ffeecd` |
| En-têtes panneau & barre d'envoi | `--color-surface-low` | `#f0f2f5` |
| Bordures fines `1px` | `--color-border` | `#e9edef` |
| Pastille en ligne / hors ligne | `--color-online` / `--color-offline` | `#25d366` / `#8696a0` |
| Badge statut `Actif` | `--color-secondary-container` / `--color-on-secondary-container` | `#c4ebdd` / `#00382c` |
| Erreurs & suppression | `--color-error` | `#ba1a1a` |
