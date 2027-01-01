/**
 * Waxtaan — Discussion de groupe temps réel sur invitation
 * @file public/js/rooms.js
 */
(() => {
  'use strict';

  const app = window.Waxtaan;
  const feed = document.getElementById('room-feed');
  const form = document.querySelector('.js-room-composer');
  const input = document.querySelector('.js-composer-input');
  const errorEl = document.querySelector('.js-composer-error');
  const typingRow = document.querySelector('.js-typing-indicator');
  const typingText = document.querySelector('.js-typing-text');

  if (!feed || !form || !input || !app) return;

  const roomId = Number(feed.dataset.roomId);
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

  if (app.socket && roomId) {
    app.socket.emit('room:join', { roomId });
  }

  input.addEventListener('input', () => {
    clearError();
    if (app.socket && app.socket.connected) {
      app.socket.emit('room:typing', { roomId, isTyping: input.value.trim().length > 0 });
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
      app.socket.emit('room:send', { roomId, content });
    } else {
      showError('Connexion temps réel indisponible.');
      return;
    }

    input.value = '';
    scrollToBottom(true);
    input.focus();
  });

  if (app.socket) {
    app.socket.on('room:new', (msg) => {
      if (!msg || Number(msg.roomId) !== roomId) return;
      appendMessage({ ...msg, type: 'user' });
    });

    app.socket.on('room:system:new', (notif) => {
      if (!notif || Number(notif.roomId) !== roomId) return;
      appendMessage({ ...notif, type: 'system' });
    });

    app.socket.on('room:typing', (payload) => {
      if (!payload || Number(payload.roomId) !== roomId || !typingRow || !typingText) return;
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

    app.socket.on('room:error', (payload) => {
      showError((payload && payload.message) || "Impossible d'envoyer le message.");
    });
  }

  scrollToBottom(true);
})();
