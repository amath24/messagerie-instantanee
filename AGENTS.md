# AGENTS.md — FilDirect (Messagerie interne L2)

Guide d'entrée pour tout contributeur humain ou assistant IA travaillant sur ce dépôt (**Amath Alain Seck** & équipe, L2 IDA — UNCHK).

## Documents normatifs obligatoires

Avant d'écrire du code, d'ouvrir une branche ou de lancer un `git push` / une Pull Request, lire impérativement :

1. **[Coloration & lisibilité du code en binôme](agents/color-code.md)** — conventions de nommage, séparation des couches, JSDoc, commentaires EJS, réglages VS Code et tokens CSS **FilDirect** (Stitch).
2. **[Garde-fou Git & IA](agents/git-guard.md)** — interdictions strictes (`push --force`, commit direct sur `main`), workflow `pull --rebase`, checklist anti-hallucination IA, format de commit et template de Pull Request.

## Stack & contraintes non négociables

- **Stack** : Node.js (`>= 20`), Express 5, EJS 7, Socket.IO 4, HTML/CSS/JS vanilla, SQLite (`better-sqlite3`).
- **Design** : fidélité au design system **FilDirect** (`stitch_messagerie_interne_style_whatsapp/`) — plat, sobre, zéro dégradé, zéro `backdrop-blur`, transitions `0ms`.
- **Sécurité** : échappement EJS strict (`<%= %>`, jamais `<%- %>` sur des données utilisateur), DOM client construit via `textContent` (jamais `innerHTML`), contrôle d'accès serveur systématique sur `/admin/*` et les messages privés.
