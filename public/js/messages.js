/**
 * FilDirect — Messagerie privée temps réel (1-à-1)
 * @file public/js/messages.js
 */
(() => {
  'use strict';

  const app = window.FilDirect;
  const feed = document.getElementById('dm-feed');
  const form = document.querySelector('.js-dm-composer');
  const input = document.querySelector('.js-composer-input');
  const errorEl = document.querySelector('.js-composer-error');
  const typingRow = document.querySelector('.js-typing-indicator');
  const typingText = document.querySelector('.js-typing-text');

  if (!feed || !form || !input || !app) return;

  const recipientId = feed.dataset.recipientId || '';
  const recipientName = feed.dataset.recipientName || 'ce contact';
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

  function matchesConversation(message) {
    const me = String(app.currentUser.id);
    const target = String(recipientId);
    return (
      (String(message.senderId) === me && String(message.recipientId) === target) ||
      (String(message.senderId) === target && String(message.recipientId) === me)
    );
  }

  if (app.socket && recipientId) {
    app.socket.emit('dm:join', { recipientId });
  }

  input.addEventListener('input', () => {
    clearError();
    if (app.socket && app.socket.connected) {
      app.socket.emit('dm:typing', { recipientId, isTyping: input.value.trim().length > 0 });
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
      app.socket.emit('dm:send', { recipientId, content });
    } else if (app.appMode === 'preview') {
      feed.appendChild(app.buildMessageNode({
        id: `dm-demo-${Date.now()}`,
        type: 'user',
        senderId: app.currentUser.id,
        content,
        createdAt: new Date().toISOString(),
      }, false));
      app.toast('Message privé affiché en prévisualisation locale (non persisté).', 'info');
    } else {
      showError('Connexion temps réel indisponible.');
      return;
    }

    input.value = '';
    scrollToBottom(true);
    input.focus();
  });

  if (app.socket) {
    app.socket.on('dm:new', (msg) => {
      if (!msg || !matchesConversation(msg)) return;
      feed.appendChild(app.buildMessageNode({ ...msg, type: 'user' }, false));
      scrollToBottom(false);
    });
    app.socket.on('dm:typing', (payload) => {
      if (!payload || String(payload.senderId) !== String(recipientId) || !typingRow || !typingText) return;
      if (payload.isTyping) {
        typingText.textContent = `${recipientName} écrit…`;
        typingRow.classList.remove('is-hidden');
        window.clearTimeout(typingTimer);
        typingTimer = window.setTimeout(() => typingRow.classList.add('is-hidden'), 3000);
      } else {
        typingRow.classList.add('is-hidden');
      }
    });
    app.socket.on('dm:error', (payload) => {
      showError((payload && payload.message) || 'Accès refusé ou destinataire indisponible.');
    });
  }

  scrollToBottom(true);
})();
