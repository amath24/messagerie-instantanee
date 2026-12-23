---
name: "FilDirect — Messagerie Interne"
description: "Système de design simple, familier et fonctionnel en français, inspiré de l'ergonomie de WhatsApp Web, sans fioritures, sans images, sans dégradés ni animations."
---

## Overview

**FilDirect** est une application de messagerie instantanée interne destinée aux équipes d'une organisation. L'interface privilégie la clarté, la familiarité et la rapidité de prise en main.

- **Personnalité :** Directe, fiable, sobre et immédiatement familière.
- **Public :** Collaborateurs et administrateurs d'entreprise sur ordinateur et téléphone.
- **Style :** Plat, fonctionnel et épuré, inspiré de l'ergonomie éprouvée de WhatsApp Web. Aucune fioriture décorative : pas d'images, pas de dégradés, pas d'animations.

## Colors

La palette repose sur le vert WhatsApp (`#008069`) pour les actions principales, associé à un panneau de gauche blanc pur (`#FFFFFF`), une zone de discussion beige très clair (`#EFEAE2`) et un texte gris foncé (`#111B21`) pour un contraste optimal.

- **Primary (`#008069`) :** Boutons d'action principaux ("Se connecter", "Ajouter un utilisateur", "Enregistrer", bouton d'envoi) et repères actifs.
- **Chat Canvas (`#EFEAE2`) :** Fond beige très clair de la zone de discussion.
- **Surface (`#FFFFFF`) :** Fond du panneau des conversations, des modales, du tableau d'administration et des bulles reçues.
- **Bubble Sent (`#D9FDD3`) :** Fond vert très clair des messages envoyés par l'utilisateur connecté.
- **System Notice (`#FFEECD`) :** Fond jaune très pâle des notifications automatiques centrées.
- **Status (`#25D366` / `#8696A0`) :** Pastilles rondes indiquant l'état en ligne (vert) ou hors ligne (gris).

```yaml
colors:
  primary: "#008069"
  on-primary: "#FFFFFF"
  primary-hover: "#006B58"
  secondary: "#42655A"
  on-secondary: "#FFFFFF"
  secondary-container: "#C4EBDD"
  on-secondary-container: "#00382C"
  surface: "#FFFFFF"
  on-surface: "#111B21"
  surface-container-low: "#F0F2F5"
  surface-container: "#E9EDEF"
  surface-container-high: "#DFE4E0"
  on-surface-variant: "#54656F"
  outline: "#8696A0"
  outline-variant: "#E9EDEF"
  chat-canvas: "#EFEAE2"
  bubble-sent: "#D9FDD3"
  on-bubble-sent: "#111B21"
  bubble-received: "#FFFFFF"
  on-bubble-received: "#111B21"
  system-notice: "#FFEECD"
  on-system-notice: "#54656F"
  status-online: "#25D366"
  status-offline: "#8696A0"
  avatar-group: "#008069"
  avatar-user-a: "#027EB5"
  avatar-user-b: "#8E4232"
  avatar-user-c: "#6C4AB6"
  avatar-user-d: "#2B6CB0"
  on-avatar: "#FFFFFF"
  sender-a: "#027EB5"
  sender-b: "#8E4232"
  sender-c: "#6C4AB6"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  error-container: "#FFDAD6"
  on-error-container: "#93000A"
```

## Typography

Une typographie sans-serif standard, lisible et neutre : **Archivo** pour les titres et en-têtes, **Commissioner** pour le corps de texte, les messages et les libellés d'interface, et **Spline Sans Mono** pour les identifiants techniques si nécessaire.

```yaml
typography:
  headline-lg:
    fontFamily: "Archivo"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Archivo"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Commissioner"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  title-sm:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-md:
    fontFamily: "Commissioner"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Commissioner"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.2px
```

## Layout & Spacing

L'interface s'adapte fluidement entre ordinateur (1280px, vue deux colonnes panneau gauche 360px + zone de discussion fluide) et téléphone (390px, liste des conversations plein écran puis conversation plein écran avec bouton retour). L'échelle d'espacement suit un pas de 4px.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
```

## Elevation & Depth

Surface strictement plate : la hiérarchie repose uniquement sur les contrastes de fond (`#FFFFFF`, `#F0F2F5`, `#EFEAE2`) et des bordures fines de `1px` (`#E9EDEF`). Les bulles de message et les modales peuvent utiliser une ombre extrêmement légère et diffuse pour se détacher du fond beige, sans aucun flou d'arrière-plan (`backdrop-blur` interdit) ni dégradé.

## Shapes

Coins arrondis doux et constants sur l'ensemble de l'application : champs de saisie et bulles arrondis (`8px`), barre de saisie de message en pilule (`9999px`), avatars circulaires avec initiales (`9999px`).

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

**Aucune animation.** Les changements d'état (survol, ouverture de menu, sélection de conversation, ouverture de fenêtre de confirmation) sont instantanés (`0ms`), conformément à l'exigence de sobriété et d'absence d'animations.

```yaml
motion:
  instant:
    duration: 0ms
    delay: 0ms
    timingFunction: linear
```

## Voice & Content Strategy

- **Langue :** Français uniquement, ton professionnel simple, direct et courtois.
- **Libellés courts :** Verbes d'action directs ("Se connecter", "Envoyer", "Modifier", "Désactiver", "Supprimer", "Enregistrer", "Déconnexion", "Retour à la messagerie").
- **États vides et erreurs :** Phrases courtes et explicites ("Sélectionnez une conversation", "Identifiant ou mot de passe incorrect.").
- **Formats :** Heures au format 24h (`14:32`), dates courtes (`23/12/2026 14:32`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Avatar** → `@components/avatar.html` — `avatar-image`, `avatar-editable`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
