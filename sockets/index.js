/**
 * Couche temps réel Socket.IO : cloisonnée par workspace_id (présence, #général, DM, salons).
 * @file sockets/index.js
 */
const userModel = require('../models/userModel');
const messageModel = require('../models/messageModel');
const roomModel = require('../models/roomModel');

const MAX_CONTENT_LENGTH = 2000;

function getDmRoomId(userA, userB) {
  const [min, max] = [Number(userA), Number(userB)].sort((a, b) => a - b);
  return `dm:${min}:${max}`;
}

function getGeneralRoomId(workspaceId) {
  return `general:${Number(workspaceId)}`;
}

function initSockets(io) {
  /** @type {Map<number, Map<number, Set<string>>>} workspaceId -> (userId -> socketIds) */
  const presenceByWorkspace = new Map();

  function getWorkspaceMap(workspaceId) {
    const wsId = Number(workspaceId);
    let map = presenceByWorkspace.get(wsId);
    if (!map) {
      map = new Map();
      presenceByWorkspace.set(wsId, map);
    }
    return map;
  }

  function getOnlineUserIds(workspaceId) {
    const map = presenceByWorkspace.get(Number(workspaceId));
    return map ? Array.from(map.keys()) : [];
  }

  function addPresence(workspaceId, userId, socketId) {
    const map = getWorkspaceMap(workspaceId);
    let sockets = map.get(userId);
    const wasOffline = !sockets || sockets.size === 0;
    if (!sockets) {
      sockets = new Set();
      map.set(userId, sockets);
    }
    sockets.add(socketId);
    return wasOffline;
  }

  function removePresence(workspaceId, userId, socketId) {
    const map = presenceByWorkspace.get(Number(workspaceId));
    if (!map) return false;
    const sockets = map.get(userId);
    if (!sockets) return false;
    sockets.delete(socketId);
    if (sockets.size === 0) {
      map.delete(userId);
      return true;
    }
    return false;
  }

  function emitSystemMessage(workspaceId, message) {
    io.to(getGeneralRoomId(workspaceId)).emit('chat:system:new', message);
  }

  function emitGeneralMessage(workspaceId, message) {
    io.to(getGeneralRoomId(workspaceId)).emit('chat:general:new', message);
  }

  function emitPrivateMessage(message) {
    const room = getDmRoomId(message.senderId, message.recipientId);
    io.to(room).emit('dm:new', message);
  }

  function emitRoomMessage(message) {
    io.to(`room:${message.roomId}`).emit('room:new', message);
  }

  function emitRoomSystemMessage(message) {
    io.to(`room:${message.roomId}`).emit('room:system:new', message);
  }

  function disconnectUserSockets(userId, workspaceId = null) {
    const id = Number(userId);
    let wsId = workspaceId ? Number(workspaceId) : null;
    if (!wsId) {
      const user = userModel.findById(id);
      wsId = user ? user.workspaceId : null;
    }
    if (!wsId) return;

    const map = presenceByWorkspace.get(wsId);
    if (!map) return;
    const socketIds = map.get(id);
    if (!socketIds) return;

    for (const sid of Array.from(socketIds)) {
      const sock = io.sockets.sockets.get(sid);
      if (sock) {
        sock.emit('chat:error', { message: 'Votre compte a été désactivé ou supprimé.' });
        sock.disconnect(true);
      }
    }
    map.delete(id);
    io.to(getGeneralRoomId(wsId)).emit('presence:update', {
      userId: id,
      isOnline: false,
      onlineUserIds: getOnlineUserIds(wsId),
    });
  }

  io.use((socket, next) => {
    const session = socket.request && socket.request.session;
    const userId = session && session.userId;
    if (!userId) {
      return next(new Error('Authentification requise'));
    }

    const user = userModel.findById(userId);
    if (!user || !user.isActive) {
      return next(new Error('Compte désactivé ou introuvable'));
    }

    socket.data.userId = user.id;
    socket.data.workspaceId = user.workspaceId;
    return next();
  });

  function getFreshActiveUser(socket) {
    const user = userModel.findById(socket.data.userId);
    if (!user || !user.isActive) {
      socket.emit('chat:error', { message: 'Votre session n’est plus valide.' });
      socket.disconnect(true);
      return null;
    }
    return user;
  }

  io.on('connection', (socket) => {
    const user = getFreshActiveUser(socket);
    if (!user) return;

    const wsId = user.workspaceId;
    const generalRoom = getGeneralRoomId(wsId);
    const fullName = `${user.firstName} ${user.lastName}`.trim();
    const becameOnline = addPresence(wsId, user.id, socket.id);

    socket.join(generalRoom);
    socket.join(`user:${user.id}`);

    socket.emit('presence:list', { onlineUserIds: getOnlineUserIds(wsId) });

    if (becameOnline) {
      io.to(generalRoom).emit('presence:update', {
        userId: user.id,
        userName: fullName,
        isOnline: true,
        onlineUserIds: getOnlineUserIds(wsId),
      });
    }

    socket.on('chat:general:send', (payload) => {
      const activeUser = getFreshActiveUser(socket);
      if (!activeUser) return;

      const content = payload && typeof payload.content === 'string' ? payload.content.trim() : '';
      if (!content || content.length > MAX_CONTENT_LENGTH) {
        socket.emit('chat:error', {
          message: `Le message doit contenir entre 1 et ${MAX_CONTENT_LENGTH} caractères.`,
        });
        return;
      }

      const saved = messageModel.createGeneralMessage(activeUser.workspaceId, activeUser.id, content);
      emitGeneralMessage(activeUser.workspaceId, saved);
    });

    socket.on('chat:typing', (payload) => {
      const activeUser = getFreshActiveUser(socket);
      if (!activeUser) return;
      socket.to(getGeneralRoomId(activeUser.workspaceId)).emit('chat:typing', {
        scope: 'general',
        userId: activeUser.id,
        userName: `${activeUser.firstName} ${activeUser.lastName}`.trim(),
        isTyping: Boolean(payload && payload.isTyping),
      });
    });

    socket.on('dm:join', (payload) => {
      const activeUser = getFreshActiveUser(socket);
      if (!activeUser) return;

      const targetId = Number(payload && payload.recipientId);
      if (!Number.isInteger(targetId) || targetId <= 0 || targetId === activeUser.id) {
        socket.emit('dm:error', { message: 'Conversation privée invalide.' });
        return;
      }

      const target = userModel.findByIdInWorkspace(targetId, activeUser.workspaceId);
      if (!target) {
        socket.emit('dm:error', { message: 'Destinataire introuvable.' });
        return;
      }

      socket.join(getDmRoomId(activeUser.id, target.id));
    });

    socket.on('dm:send', (payload) => {
      const activeUser = getFreshActiveUser(socket);
      if (!activeUser) return;

      const targetId = Number(payload && payload.recipientId);
      const content = payload && typeof payload.content === 'string' ? payload.content.trim() : '';

      if (!Number.isInteger(targetId) || targetId <= 0 || targetId === activeUser.id) {
        socket.emit('dm:error', { message: 'Destinataire invalide.' });
        return;
      }

      if (!content || content.length > MAX_CONTENT_LENGTH) {
        socket.emit('dm:error', {
          message: `Le message doit contenir entre 1 et ${MAX_CONTENT_LENGTH} caractères.`,
        });
        return;
      }

      const target = userModel.findByIdInWorkspace(targetId, activeUser.workspaceId);
      if (!target || !target.isActive) {
        socket.emit('dm:error', { message: 'Ce destinataire est introuvable ou désactivé.' });
        return;
      }

      const room = getDmRoomId(activeUser.id, target.id);
      socket.join(room);

      const saved = messageModel.createPrivateMessage(activeUser.workspaceId, activeUser.id, target.id, content);
      emitPrivateMessage(saved);
    });

    socket.on('dm:typing', (payload) => {
      const activeUser = getFreshActiveUser(socket);
      if (!activeUser) return;

      const targetId = Number(payload && payload.recipientId);
      if (!Number.isInteger(targetId) || targetId <= 0 || targetId === activeUser.id) return;

      const room = getDmRoomId(activeUser.id, targetId);
      if (!socket.rooms.has(room)) return;

      socket.to(room).emit('dm:typing', {
        senderId: activeUser.id,
        isTyping: Boolean(payload && payload.isTyping),
      });
    });

    socket.on('room:join', (payload) => {
      const activeUser = getFreshActiveUser(socket);
      if (!activeUser) return;

      const roomId = Number(payload && payload.roomId);
      const room = roomModel.findById(roomId);
      if (!room || room.workspaceId !== activeUser.workspaceId || !roomModel.isMember(roomId, activeUser.id)) {
        socket.emit('room:error', { message: 'Accès refusé à cette discussion.' });
        return;
      }

      socket.join(`room:${roomId}`);
    });

    socket.on('room:send', (payload) => {
      const activeUser = getFreshActiveUser(socket);
      if (!activeUser) return;

      const roomId = Number(payload && payload.roomId);
      const room = roomModel.findById(roomId);
      const content = payload && typeof payload.content === 'string' ? payload.content.trim() : '';

      if (!room || room.workspaceId !== activeUser.workspaceId || !roomModel.isMember(roomId, activeUser.id)) {
        socket.emit('room:error', { message: 'Vous n’êtes pas membre de cette discussion.' });
        return;
      }

      if (!content || content.length > MAX_CONTENT_LENGTH) {
        socket.emit('room:error', {
          message: `Le message doit contenir entre 1 et ${MAX_CONTENT_LENGTH} caractères.`,
        });
        return;
      }

      socket.join(`room:${roomId}`);
      const saved = messageModel.createRoomMessage(activeUser.workspaceId, activeUser.id, roomId, content);
      emitRoomMessage(saved);
    });

    socket.on('room:typing', (payload) => {
      const activeUser = getFreshActiveUser(socket);
      if (!activeUser) return;

      const roomId = Number(payload && payload.roomId);
      if (!Number.isInteger(roomId) || roomId <= 0) return;

      const channel = `room:${roomId}`;
      if (!socket.rooms.has(channel)) return;

      socket.to(channel).emit('room:typing', {
        roomId,
        userId: activeUser.id,
        userName: `${activeUser.firstName} ${activeUser.lastName}`.trim(),
        isTyping: Boolean(payload && payload.isTyping),
      });
    });

    socket.on('disconnect', () => {
      const wentOffline = removePresence(wsId, user.id, socket.id);
      if (wentOffline) {
        io.to(getGeneralRoomId(wsId)).emit('presence:update', {
          userId: user.id,
          userName: fullName,
          isOnline: false,
          onlineUserIds: getOnlineUserIds(wsId),
        });
      }
    });
  });

  return {
    getOnlineUserIds,
    emitSystemMessage,
    emitGeneralMessage,
    emitPrivateMessage,
    emitRoomMessage,
    emitRoomSystemMessage,
    disconnectUserSockets,
    getDmRoomId,
    getGeneralRoomId,
  };
}

module.exports = initSockets;
