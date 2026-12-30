/**
 * Contrôleur de la messagerie : salon général et messages privés 1-à-1.
 * @file controllers/chatController.js
 * @security Anti-IDOR : l'historique privé est toujours interrogé à partir de req.user.id.
 */
const userModel = require('../models/userModel');
const messageModel = require('../models/messageModel');

const MAX_CONTENT_LENGTH = 2000;

/**
 * Enrichit la liste des membres avec l'état en ligne et le dernier message DM.
 * @param {import('express').Request} req
 * @returns {Array<object>}
 */
function buildSidebarMembers(req) {
  const realtime = req.app.get('realtime');
  const onlineSet = new Set(realtime ? realtime.getOnlineUserIds() : []);
  const dmSummaries = messageModel.getPrivateSummariesForUser(req.user.id);

  return userModel.findAll().map((member) => {
    const summary = dmSummaries.get(member.id);
    return {
      ...member,
      isOnline: onlineSet.has(member.id) && member.isActive,
      lastMessagePreview: summary ? summary.preview : '',
      lastMessageTime: summary ? summary.time : '',
    };
  });
}

function showGeneralChat(req, res) {
  const members = buildSidebarMembers(req);
  const messages = messageModel.getGeneralMessages();
  const generalSummary = messageModel.getGeneralSummary();

  return res.render('chat', {
    title: 'Messagerie',
    isPreviewMode: false,
    currentUser: req.user,
    members,
    generalSummary,
    messages,
  });
}

function postGeneralMessage(req, res) {
  const content = typeof req.body.content === 'string' ? req.body.content.trim() : '';
  if (!content || content.length > MAX_CONTENT_LENGTH) {
    return res.redirect('/chat');
  }

  const saved = messageModel.createGeneralMessage(req.user.id, content);
  const realtime = req.app.get('realtime');
  if (realtime) realtime.emitGeneralMessage(saved);

  return res.redirect('/chat');
}

function showMessagesHome(req, res) {
  const members = buildSidebarMembers(req);
  const generalSummary = messageModel.getGeneralSummary();

  return res.render('messages', {
    title: 'Messages privés',
    isPreviewMode: false,
    currentUser: req.user,
    members,
    generalSummary,
    recipient: null,
    messages: [],
  });
}

function showPrivateConversation(req, res) {
  const targetId = Number(req.params.userId);
  if (!Number.isInteger(targetId) || targetId <= 0 || targetId === req.user.id) {
    return res.redirect('/messages');
  }

  const members = buildSidebarMembers(req);
  const recipient = members.find((m) => m.id === targetId);
  if (!recipient) {
    return res.status(404).render('errors/404', {
      title: 'Utilisateur introuvable',
      isPreviewMode: false,
      currentUser: req.user,
    });
  }

  const messages = messageModel.getPrivateMessages(req.user.id, targetId);
  const generalSummary = messageModel.getGeneralSummary();

  return res.render('messages', {
    title: `${recipient.firstName} ${recipient.lastName}`,
    isPreviewMode: false,
    currentUser: req.user,
    members,
    generalSummary,
    recipient,
    messages,
  });
}

function postPrivateMessage(req, res) {
  const targetId = Number(req.params.userId);
  if (!Number.isInteger(targetId) || targetId <= 0 || targetId === req.user.id) {
    return res.redirect('/messages');
  }

  const recipient = userModel.findById(targetId);
  if (!recipient || !recipient.isActive) {
    return res.redirect('/messages');
  }

  const content = typeof req.body.content === 'string' ? req.body.content.trim() : '';
  if (!content || content.length > MAX_CONTENT_LENGTH) {
    return res.redirect(`/messages/${targetId}`);
  }

  const saved = messageModel.createPrivateMessage(req.user.id, targetId, content);
  const realtime = req.app.get('realtime');
  if (realtime) realtime.emitPrivateMessage(saved);

  return res.redirect(`/messages/${targetId}`);
}

module.exports = {
  showGeneralChat,
  postGeneralMessage,
  showMessagesHome,
  showPrivateConversation,
  postPrivateMessage,
};
