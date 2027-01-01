/**
 * Contrôleur des discussions de groupe et invitations, scopé par workspace_id.
 * @file controllers/roomController.js
 */
const roomModel = require('../models/roomModel');
const messageModel = require('../models/messageModel');
const { buildSidebarMembers, buildSidebarRooms } = require('./chatController');

const MAX_CONTENT_LENGTH = 2000;

function formatUserList(users) {
  return users.map((u) => `${u.firstName} ${u.lastName}`.trim()).join(', ');
}

function createRoom(req, res) {
  const wsId = req.user.workspaceId;
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const rawMembers = req.body.memberIds || [];

  if (!name || name.length > 80) {
    return res.redirect('/chat');
  }

  const { room, invitedUsers } = roomModel.createRoom({
    workspaceId: wsId,
    name,
    creatorId: req.user.id,
    memberIds: rawMembers,
  });

  const creatorName = `${req.user.firstName} ${req.user.lastName}`.trim();
  const sysText = invitedUsers.length > 0
    ? `${creatorName} a créé la discussion « ${room.name} » et a invité ${formatUserList(invitedUsers)}.`
    : `${creatorName} a créé la discussion « ${room.name} ».`;

  messageModel.createRoomSystemMessage(wsId, room.id, sysText);
  return res.redirect(`/rooms/${room.id}`);
}

function showRoom(req, res) {
  const wsId = req.user.workspaceId;
  const roomId = Number(req.params.roomId);
  const room = roomModel.findById(roomId);
  if (!room || room.workspaceId !== wsId) {
    return res.status(404).render('errors/404', {
      title: 'Discussion introuvable',
      isPreviewMode: false,
      currentUser: req.user,
    });
  }

  if (!roomModel.isMember(room.id, req.user.id)) {
    return res.status(403).render('errors/403', {
      title: 'Accès refusé',
      isPreviewMode: false,
      currentUser: req.user,
      message: "Vous n'avez pas été invité dans cette discussion.",
    });
  }

  const members = buildSidebarMembers(req);
  const rooms = buildSidebarRooms(req);
  const roomMembers = roomModel.getMembers(room.id);
  const memberIdsSet = new Set(roomMembers.map((m) => m.id));
  const invitableUsers = members.filter((m) => m.isActive && !memberIdsSet.has(m.id));
  const messages = messageModel.getRoomMessages(wsId, room.id);
  const generalSummary = messageModel.getGeneralSummary(wsId);

  return res.render('room', {
    title: room.name,
    isPreviewMode: false,
    currentUser: req.user,
    members,
    rooms,
    room,
    roomMembers,
    invitableUsers,
    generalSummary,
    messages,
  });
}

function postRoomMessage(req, res) {
  const wsId = req.user.workspaceId;
  const roomId = Number(req.params.roomId);
  const room = roomModel.findById(roomId);

  if (!room || room.workspaceId !== wsId || !roomModel.isMember(roomId, req.user.id)) {
    return res.status(403).render('errors/403', {
      title: 'Accès refusé',
      isPreviewMode: false,
      currentUser: req.user,
      message: "Vous n'êtes pas membre de cette discussion.",
    });
  }

  const content = typeof req.body.content === 'string' ? req.body.content.trim() : '';
  if (!content || content.length > MAX_CONTENT_LENGTH) {
    return res.redirect(`/rooms/${roomId}`);
  }

  const saved = messageModel.createRoomMessage(wsId, req.user.id, roomId, content);
  const realtime = req.app.get('realtime');
  if (realtime) realtime.emitRoomMessage(saved);

  return res.redirect(`/rooms/${roomId}`);
}

function inviteMembers(req, res) {
  const wsId = req.user.workspaceId;
  const roomId = Number(req.params.roomId);
  const room = roomModel.findById(roomId);
  if (!room || room.workspaceId !== wsId) {
    return res.status(404).render('errors/404', {
      title: 'Discussion introuvable',
      isPreviewMode: false,
      currentUser: req.user,
    });
  }

  if (!roomModel.isMember(room.id, req.user.id)) {
    return res.status(403).render('errors/403', {
      title: 'Accès refusé',
      isPreviewMode: false,
      currentUser: req.user,
      message: "Vous n'êtes pas membre de cette discussion.",
    });
  }

  const rawMembers = req.body.memberIds || [];
  const added = roomModel.addMembers(wsId, room.id, rawMembers, req.user.id);

  if (added.length > 0) {
    const inviterName = `${req.user.firstName} ${req.user.lastName}`.trim();
    const systemMsg = messageModel.createRoomSystemMessage(
      wsId,
      room.id,
      `${inviterName} a invité ${formatUserList(added)} dans la discussion.`
    );
    const realtime = req.app.get('realtime');
    if (realtime) realtime.emitRoomSystemMessage(systemMsg);
  }

  return res.redirect(`/rooms/${room.id}`);
}

module.exports = {
  createRoom,
  showRoom,
  postRoomMessage,
  inviteMembers,
};
