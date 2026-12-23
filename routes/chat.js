/**
 * Routes de la messagerie : discussion générale et messages privés (mode prévisualisation UI).
 * TODO: protéger par requireAuth et brancher controllers/chatController.js & messageModel.js.
 */
const express = require('express');
const preview = require('../data/previewData');

const router = express.Router();

router.get('/chat', (req, res) => {
  res.render('chat', {
    title: 'Messagerie',
    isPreviewMode: true,
    currentUser: preview.currentUser,
    members: preview.users,
    generalSummary: preview.generalSummary,
    messages: preview.generalMessages,
  });
});

router.get('/messages', (req, res) => {
  res.render('messages', {
    title: 'Messages privés',
    isPreviewMode: true,
    currentUser: preview.currentUser,
    members: preview.users,
    generalSummary: preview.generalSummary,
    recipient: null,
    messages: [],
  });
});

router.get('/messages/:userId', (req, res) => {
  const targetId = Number(req.params.userId);
  if (!Number.isInteger(targetId) || targetId === preview.currentUser.id) {
    return res.redirect('/messages');
  }

  const recipient = preview.users.find((u) => u.id === targetId);
  if (!recipient) {
    return res.status(404).render('errors/404', {
      title: 'Utilisateur introuvable',
      isPreviewMode: true,
    });
  }

  const messages = preview.privateMessagesByUser[targetId] || [];
  res.render('messages', {
    title: `${recipient.firstName} ${recipient.lastName}`,
    isPreviewMode: true,
    currentUser: preview.currentUser,
    members: preview.users,
    generalSummary: preview.generalSummary,
    recipient,
    messages,
  });
});

module.exports = router;
