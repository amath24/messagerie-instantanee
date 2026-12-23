/**
 * FilDirect — Discussion générale temps réel
 * @file public/js/chat.js
 */
(() => {
  'use strict';

  const app = window.FilDirect;
  const feed = document.getElementById('chat-feed');
  const form = document.querySelector('.js-general-composer');
  const input = document.querySelector('.js-composer-input');
  const errorEl = document.querySelector('.js-composer-error');
  const typingRow = document.querySelector('.js-typing-indicator');
  const typingText = document.querySelector('.js-typing-text');

  if (!feed || !form || !input || !app) return;

  const MAX_LEN = 2000;
  let typingTimer = null;

  function scrollToBottom(force = false) {
    const nearBottom = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 140;
    if (force || nearBottom) feed.scrollTop = feed.scrollHeight;
  }

  function showError(msg) {
    if (!errorEl) return;
    errorEl.textContent = msg;
    errorEl.classList.remove('is-hidden');
  }

  function clearError() {
    if (!errorEl) return;
    errorEl.textContent = '';
    errorEl.classList.add('is-hidden');
  }

  function appendMessage(payload) {
    const emptyState = feed.querySelector('.js-empty-state');
    if (emptyState) emptyState.remove();
    feed.appendChild(app.buildMessageNode(payload, true));
    scrollToBottom(false);
  }

  input.addEventListener('input', () => {
    clearError();
    if (app.socket && app.socket.connected) {
      app.socket.emit('chat:typing', { scope: 'general', isTyping: input.value.trim().length > 0 });
    }
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const content = input.value.trim();
    if (!content) return;
    if (content.length > MAX_LEN) {
      showError(`Le message ne doit pas dépasser ${MAX_LEN} caractères.`);
      return;
    }
    clearError();

    if (app.socket && app.socket.connected) {
      app.socket.emit('chat:general:send', { content });
    } else if (app.appMode === 'preview') {
      appendMessage({
        id: `demo-${Date.now()}`,
        type: 'user',
        senderId: app.currentUser.id,
        senderName: app.currentUser.fullName,
        content,
        createdAt: new Date().toISOString(),
      });
      app.toast('Message affiché en prévisualisation locale (non persisté).', 'info');
    } else {
      showError('Connexion temps réel indisponible.');
      return;
    }

    input.value = '';
    scrollToBottom(true);
    input.focus();
  });

  if (app.socket) {
    app.socket.on('chat:general:new', (msg) => appendMessage({ ...msg, type: 'user' }));
    app.socket.on('chat:system:new', (notif) => appendMessage({ ...notif, type: 'system' }));
    app.socket.on('chat:typing', (payload) => {
      if (!payload || payload.scope !== 'general' || !typingRow || !typingText) return;
      if (String(payload.userId) === String(app.currentUser.id)) return;
      if (payload.isTyping) {
        typingText.textContent = `${payload.userName || 'Un membre'} écrit…`;
        typingRow.classList.remove('is-hidden');
        window.clearTimeout(typingTimer);
        typingTimer = window.setTimeout(() => typingRow.classList.add('is-hidden'), 3000);
      } else {
        typingRow.classList.add('is-hidden');
      }
    });
    app.socket.on('chat:error', (payload) => {
      showError((payload && payload.message) || "Impossible d'envoyer le message.");
    });
  }

  scrollToBottom(true);
})();
