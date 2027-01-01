/**
 * Waxtaan — Utilitaires clients partagés, Socket.IO, présence, menu ⋮ & modales
 * @file public/js/app.js
 * @security Aucune insertion innerHTML de données utilisateur (utiliser textContent).
 */
(() => {
  'use strict';

  const body = document.body;
  const appMode = body.dataset.appMode || 'live';
  const currentUser = {
    id: body.dataset.currentUserId || '',
    fullName: body.dataset.currentUserName || '',
    role: body.dataset.currentUserRole || 'member',
  };

  /**
   * Formate un horodatage ISO ou Date au format court DD/MM/YYYY HH:MM (fr-FR).
   * @param {string|Date} [value]
   * @returns {string}
   */
  function formatTimestamp(value) {
    const date = value ? new Date(value) : new Date();
    if (Number.isNaN(date.getTime())) return '';
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${minutes}`;
  }

  /**
   * Crée un élément DOM avec classes et texte sécurisé.
   * @param {string} tag
   * @param {string} [className]
   * @param {string} [text]
   * @returns {HTMLElement}
   */
  function createEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (typeof text === 'string') el.textContent = text;
    return el;
  }

  /**
   * Affiche une notification toast discrète.
   * @param {string} message
   * @param {'info'|'success'|'warning'|'error'} [variant='info']
   */
  function toast(message, variant = 'info') {
    const stack = document.querySelector('.js-toast-stack');
    if (!stack) return;
    const item = createEl('div', `toast toast--${variant}`, message);
    item.setAttribute('role', 'status');
    stack.appendChild(item);
    window.setTimeout(() => item.remove(), 3400);
  }

  /**
   * Met à jour l'état de connexion affiché (en-tête & bandeau).
   * @param {'online'|'connecting'|'offline'|'preview'} state
   * @param {string} label
   * @param {string} [bannerText]
   */
  function setConnectionStatus(state, label, bannerText) {
    const pill = document.querySelector('.js-conn-pill');
    const pillText = document.querySelector('.js-conn-pill-text');
    if (pill && pillText) {
      pill.classList.remove('conn-pill--online', 'conn-pill--connecting', 'conn-pill--offline');
      if (state === 'online') pill.classList.add('conn-pill--online');
      else if (state === 'connecting' || state === 'preview') pill.classList.add('conn-pill--connecting');
      else pill.classList.add('conn-pill--offline');
      pillText.textContent = label;
    }

    const banner = document.querySelector('.js-connection-banner');
    const bannerLabel = document.querySelector('.js-connection-banner-text');
    if (!banner || !bannerLabel) return;

    if (state === 'online') {
      banner.classList.add('is-hidden');
      return;
    }
    if (bannerText) {
      banner.classList.remove('is-hidden', 'status-banner--error');
      if (state === 'offline') banner.classList.add('status-banner--error');
      bannerLabel.textContent = bannerText;
    }
  }

  /**
   * Construit un nœud DOM de message (bulle reçue/envoyée ou notif système #FFEECD).
   * @param {object} msg
   * @param {boolean} [showSenderName=false]
   * @returns {HTMLElement}
   */
  function buildMessageNode(msg, showSenderName = false) {
    if (msg.type === 'system' || msg.kind === 'system') {
      const sys = createEl('div', 'msg--system', msg.content || '');
      sys.setAttribute('role', 'status');
      if (msg.id) sys.dataset.messageId = String(msg.id);
      return sys;
    }

    const isSent = currentUser.id !== '' && String(msg.senderId) === String(currentUser.id);
    const article = createEl('article', `msg--user ${isSent ? 'msg--sent' : 'msg--received'}`);
    if (msg.id) article.dataset.messageId = String(msg.id);
    if (msg.senderId) article.dataset.senderId = String(msg.senderId);

    if (!isSent && showSenderName && msg.senderName) {
      const colorKey = msg.senderColorKey || 'a';
      article.appendChild(createEl('span', `msg__sender msg__sender--${colorKey}`, msg.senderName));
    }

    article.appendChild(createEl('p', 'msg__text', msg.content || ''));
    const timeLabel = msg.timeLabel || formatTimestamp(msg.createdAt);
    if (timeLabel) article.appendChild(createEl('time', 'msg__time', timeLabel));
    return article;
  }

  /**
   * Met à jour les pastilles et libellés de présence en ligne / hors ligne.
   * @param {Array<string|number>} onlineIds
   */
  function applyPresenceList(onlineIds) {
    const onlineSet = new Set((onlineIds || []).map((id) => String(id)));

    document.querySelectorAll('.js-presence-dot[data-presence-user]').forEach((dot) => {
      const isOnline = onlineSet.has(dot.dataset.presenceUser);
      dot.classList.toggle('presence-dot--online', isOnline);
      dot.classList.toggle('presence-dot--offline', !isOnline);
    });

    document.querySelectorAll('.js-presence-label[data-presence-label]').forEach((label) => {
      if (label.textContent.trim() === 'Compte désactivé') return;
      const isOnline = onlineSet.has(label.dataset.presenceLabel);
      label.textContent = isOnline ? 'En ligne' : 'Hors ligne';
    });
  }

  /**
   * Initialise le menu déroulant ⋮ de l'en-tête gauche.
   */
  function initDropdownMenu() {
    const toggle = document.querySelector('.js-menu-toggle');
    const menu = document.querySelector('.js-menu-dropdown');
    if (!toggle || !menu) return;

    toggle.addEventListener('click', (event) => {
      event.stopPropagation();
      const willOpen = menu.classList.contains('is-hidden');
      menu.classList.toggle('is-hidden', !willOpen);
      toggle.setAttribute('aria-expanded', String(willOpen));
    });

    document.addEventListener('click', (event) => {
      if (!menu.contains(event.target) && !toggle.contains(event.target)) {
        menu.classList.add('is-hidden');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        menu.classList.add('is-hidden');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /**
   * Initialise l'ouverture/fermeture des modales accessibles.
   */
  function initModals() {
    const closeAll = () => {
      document.querySelectorAll('.modal').forEach((m) => m.classList.add('is-hidden'));
    };

    document.querySelectorAll('.js-open-modal').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const target = document.getElementById(trigger.dataset.modalTarget);
        if (!target) return;
        target.classList.remove('is-hidden');
        const firstInput = target.querySelector('input, select, button');
        if (firstInput) firstInput.focus();
      });
    });

    document.querySelectorAll('.js-close-modal').forEach((btn) => {
      btn.addEventListener('click', () => {
        const modal = btn.closest('.modal');
        if (modal) modal.classList.add('is-hidden');
      });
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeAll();
    });
  }

  let socket = null;
  if (appMode === 'preview') {
    setConnectionStatus(
      'preview',
      'Prévisualisation',
      'Mode prévisualisation UI — données simulées en attendant le branchement SQLite / Socket.IO.'
    );
  } else if (typeof window.io === 'function') {
    socket = window.io({ autoConnect: true, reconnection: true });

    socket.on('connect', () => setConnectionStatus('online', 'En ligne'));
    socket.on('disconnect', () =>
      setConnectionStatus('offline', 'Déconnecté', 'Connexion temps réel interrompue. Reconnexion…')
    );
    socket.on('connect_error', () =>
      setConnectionStatus('offline', 'Hors ligne', 'Impossible de joindre le serveur temps réel.')
    );
    socket.on('presence:list', (payload) => {
      if (payload && Array.isArray(payload.onlineUserIds)) applyPresenceList(payload.onlineUserIds);
    });
    socket.on('presence:update', (payload) => {
      if (payload && Array.isArray(payload.onlineUserIds)) applyPresenceList(payload.onlineUserIds);
    });
  }

  /**
   * Initialise le basculement thème clair / thème sombre (persisté dans localStorage).
   */
  function initThemeToggle() {
    const buttons = document.querySelectorAll('.js-theme-toggle');
    if (buttons.length === 0) return;

    const syncButtons = (isDark) => {
      const labelText = isDark ? 'Passer au thème clair' : 'Passer au thème sombre';
      buttons.forEach((btn) => {
        btn.setAttribute('aria-pressed', String(isDark));
        btn.setAttribute('aria-label', labelText);
        btn.setAttribute('title', labelText);
      });
    };

    const isInitiallyDark = document.documentElement.getAttribute('data-theme') === 'dark';
    syncButtons(isInitiallyDark);

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextDark = document.documentElement.getAttribute('data-theme') !== 'dark';
        if (nextDark) {
          document.documentElement.setAttribute('data-theme', 'dark');
        } else {
          document.documentElement.removeAttribute('data-theme');
        }
        try {
          localStorage.setItem('waxtaan-theme', nextDark ? 'dark' : 'light');
        } catch (e) {}
        syncButtons(nextDark);
      });
    });
  }

  /**
   * Initialise les boutons de copie de lien d'invitation.
   */
  function initCopyInvite() {
    document.querySelectorAll('.js-copy-invite').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const input = document.getElementById(btn.dataset.copyTarget);
        if (!input) return;
        input.select();
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(input.value);
          } else {
            document.execCommand('copy');
          }
          toast("Lien d'invitation copié !", 'success');
        } catch (err) {
          toast('Sélectionnez le lien et copiez-le manuellement.', 'warning');
        }
      });
    });
  }

  initThemeToggle();
  initDropdownMenu();
  initModals();
  initCopyInvite();

  window.Waxtaan = {
    appMode,
    currentUser,
    socket,
    formatTimestamp,
    createEl,
    toast,
    buildMessageNode,
    applyPresenceList,
    setConnectionStatus,
  };
})();
