/**
 * Contrôleur de la messagerie : discussion générale, DM et lien d'invitation d'espace.
 * @file controllers/chatController.js
 */
const userModel = require('../models/userModel');
const messageModel = require('../models/messageModel');
const roomModel = require('../models/roomModel');
const workspaceModel = require('../models/workspaceModel');

const MAX_CONTENT_LENGTH = 2000;

function buildSidebarMembers(req) {
  const wsId = req.user.workspaceId;
  const realtime = req.app.get('realtime');
  const onlineSet = new Set(realtime ? realtime.getOnlineUserIds(wsId) : []);
  const dmSummaries = messageModel.getPrivateSummariesForUser(wsId, req.user.id);

  return userModel.findAllByWorkspace(wsId).map((member) => {
    const summary = dmSummaries.get(member.id);
    return {
      ...member,
      isOnline: onlineSet.has(member.id) && member.isActive,
      lastMessagePreview: summary ? summary.preview : '',
      lastMessageTime: summary ? summary.time : '',
    };
  });
}

function buildSidebarRooms(req) {
  const wsId = req.user.workspaceId;
  const roomSummaries = messageModel.getRoomSummariesForUser(wsId, req.user.id);
  return roomModel.findRoomsForUser(wsId, req.user.id).map((room) => {
    const summary = roomSummaries.get(room.id);
    return {
      ...room,
      lastMessagePreview: summary ? summary.preview : `${room.memberCount} participant(s)`,
      lastMessageTime: summary ? summary.time : '',
    };
  });
}

function buildInviteUrl(req, workspace) {
  if (!workspace || !workspace.inviteToken) return '';
  return `${req.protocol}://${req.get('host')}/invite/${workspace.inviteToken}`;
}

function showGeneralChat(req, res) {
  const wsId = req.user.workspaceId;
  const members = buildSidebarMembers(req);
  const rooms = buildSidebarRooms(req);
  const messages = messageModel.getGeneralMessages(wsId);
  const generalSummary = messageModel.getGeneralSummary(wsId);
  const workspace = workspaceModel.findById(wsId);

  return res.render('chat', {
    title: 'Messagerie',
    isPreviewMode: false,
    currentUser: req.user,
    workspace,
    inviteUrl: buildInviteUrl(req, workspace),
    members,
    rooms,
    generalSummary,
    messages,
  });
}

function postGeneralMessage(req, res) {
  const wsId = req.user.workspaceId;
  const content = typeof req.body.content === 'string' ? req.body.content.trim() : '';
  if (!content || content.length > MAX_CONTENT_LENGTH) {
    return res.redirect('/chat');
  }

  const saved = messageModel.createGeneralMessage(wsId, req.user.id, content);
  const realtime = req.app.get('realtime');
  if (realtime) realtime.emitGeneralMessage(wsId, saved);

  return res.redirect('/chat');
}

function regenerateInviteLink(req, res) {
  workspaceModel.regenerateInviteToken(req.user.workspaceId);
  return res.redirect('/chat');
}

function showMessagesHome(req, res) {
  const wsId = req.user.workspaceId;
  const members = buildSidebarMembers(req);
  const rooms = buildSidebarRooms(req);
  const generalSummary = messageModel.getGeneralSummary(wsId);

  return res.render('messages', {
    title: 'Messages privés',
    isPreviewMode: false,
    currentUser: req.user,
    members,
    rooms,
    generalSummary,
    recipient: null,
    messages: [],
  });
}

function showPrivateConversation(req, res) {
  const wsId = req.user.workspaceId;
  const targetId = Number(req.params.userId);
  if (!Number.isInteger(targetId) || targetId <= 0 || targetId === req.user.id) {
    return res.redirect('/messages');
  }

  const members = buildSidebarMembers(req);
  const rooms = buildSidebarRooms(req);
  const recipient = members.find((m) => m.id === targetId);
  if (!recipient) {
    return res.status(404).render('errors/404', {
      title: 'Utilisateur introuvable',
      isPreviewMode: false,
      currentUser: req.user,
    });
  }

  const messages = messageModel.getPrivateMessages(wsId, req.user.id, targetId);
  const generalSummary = messageModel.getGeneralSummary(wsId);

  return res.render('messages', {
    title: `${recipient.firstName} ${recipient.lastName}`,
    isPreviewMode: false,
    currentUser: req.user,
    members,
    rooms,
    generalSummary,
    recipient,
    messages,
  });
}

function postPrivateMessage(req, res) {
  const wsId = req.user.workspaceId;
  const targetId = Number(req.params.userId);
  if (!Number.isInteger(targetId) || targetId <= 0 || targetId === req.user.id) {
    return res.redirect('/messages');
  }

  const recipient = userModel.findByIdInWorkspace(targetId, wsId);
  if (!recipient || !recipient.isActive) {
    return res.redirect('/messages');
  }

  const content = typeof req.body.content === 'string' ? req.body.content.trim() : '';
  if (!content || content.length > MAX_CONTENT_LENGTH) {
    return res.redirect(`/messages/${targetId}`);
  }

  const saved = messageModel.createPrivateMessage(wsId, req.user.id, targetId, content);
  const realtime = req.app.get('realtime');
  if (realtime) realtime.emitPrivateMessage(saved);

  return res.redirect(`/messages/${targetId}`);
}

module.exports = {
  buildSidebarMembers,
  buildSidebarRooms,
  showGeneralChat,
  postGeneralMessage,
  regenerateInviteLink,
  showMessagesHome,
  showPrivateConversation,
  postPrivateMessage,
};
