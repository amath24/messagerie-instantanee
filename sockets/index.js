/**
 * Couche temps réel Socket.IO : authentification par session partagée, présence
 * multi-onglets, salon général, messages privés isolés (rooms dm:min:max) et
 * coupure immédiate des comptes désactivés/supprimés.
 * @file sockets/index.js
 */
const userModel = require('../models/userModel');
const messageModel = require('../models/messageModel');

const MAX_CONTENT_LENGTH = 2000;

/**
 * Construit un identifiant de room Socket.IO symétrique et unique pour deux utilisateurs.
 * @param {number|string} userA
 * @param {number|string} userB
 * @returns {string}
 */
function getDmRoomId(userA, userB) {
  const [min, max] = [Number(userA), Number(userB)].sort((a, b) => a - b);
  return `dm:${min}:${max}`;
}

/**
 * Initialise les événements Socket.IO sur le serveur `io`.
 * @param {import('socket.io').Server} io
 */
function initSockets(io) {
  /** @type {Map<number, Set<string>>} */
  const onlineSocketsByUser = new Map();

  function getOnlineUserIds() {
    return Array.from(onlineSocketsByUser.keys());
  }

  function addPresence(userId, socketId) {
    let sockets = onlineSocketsByUser.get(userId);
    const wasOffline = !sockets || sockets.size === 0;
    if (!sockets) {
      sockets = new Set();
      onlineSocketsByUser.set(userId, sockets);
    }
    sockets.add(socketId);
    return wasOffline;
  }

  function removePresence(userId, socketId) {
    const sockets = onlineSocketsByUser.get(userId);
    if (!sockets) return false;
    sockets.delete(socketId);
    if (sockets.size === 0) {
      onlineSocketsByUser.delete(userId);
      return true;
    }
    return false;
  }

  function emitSystemMessage(message) {
    io.to('general').emit('chat:system:new', message);
  }

  function emitGeneralMessage(message) {
    io.to('general').emit('chat:general:new', message);
  }

  function emitPrivateMessage(message) {
    const room = getDmRoomId(message.senderId, message.recipientId);
    io.to(room).emit('dm:new', message);
  }

  /**
   * Déconnecte immédiatement toutes les sockets actives d'un utilisateur désactivé ou supprimé.
   * @param {number|string} userId
   */
  function disconnectUserSockets(userId) {
    const id = Number(userId);
    const socketIds = onlineSocketsByUser.get(id);
    if (!socketIds) return;

    for (const sid of Array.from(socketIds)) {
      const sock = io.sockets.sockets.get(sid);
      if (sock) {
        sock.emit('chat:error', { message: 'Votre compte a été désactivé ou supprimé.' });
        sock.disconnect(true);
      }
    }
    onlineSocketsByUser.delete(id);
    io.emit('presence:update', {
      userId: id,
      isOnline: false,
      onlineUserIds: getOnlineUserIds(),
    });
  }

  // Authentification obligatoire au handshake via la session Express partagée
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

    const fullName = `${user.firstName} ${user.lastName}`.trim();
    const becameOnline = addPresence(user.id, socket.id);

    socket.join('general');
    socket.join(`user:${user.id}`);

    // État initial des connectés pour ce client
    socket.emit('presence:list', { onlineUserIds: getOnlineUserIds() });

    if (becameOnline) {
      io.emit('presence:update', {
        userId: user.id,
        userName: fullName,
        isOnline: true,
        onlineUserIds: getOnlineUserIds(),
      });
    }

    // Discussion générale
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

      const saved = messageModel.createGeneralMessage(activeUser.id, content);
      emitGeneralMessage(saved);
    });

    socket.on('chat:typing', (payload) => {
      const activeUser = getFreshActiveUser(socket);
      if (!activeUser) return;
      socket.to('general').emit('chat:typing', {
        scope: 'general',
        userId: activeUser.id,
        userName: `${activeUser.firstName} ${activeUser.lastName}`.trim(),
        isTyping: Boolean(payload && payload.isTyping),
      });
    });

    // Messagerie privée 1-à-1 avec contrôle strict d'appartenance (anti-IDOR)
    socket.on('dm:join', (payload) => {
      const activeUser = getFreshActiveUser(socket);
      if (!activeUser) return;

      const targetId = Number(payload && payload.recipientId);
      if (!Number.isInteger(targetId) || targetId <= 0 || targetId === activeUser.id) {
        socket.emit('dm:error', { message: 'Conversation privée invalide.' });
        return;
      }

      const target = userModel.findById(targetId);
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

      const target = userModel.findById(targetId);
      if (!target || !target.isActive) {
        socket.emit('dm:error', { message: 'Ce destinataire est introuvable ou désactivé.' });
        return;
      }

      const room = getDmRoomId(activeUser.id, target.id);
      socket.join(room);

      const saved = messageModel.createPrivateMessage(activeUser.id, target.id, content);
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

    socket.on('disconnect', () => {
      const wentOffline = removePresence(user.id, socket.id);
      if (wentOffline) {
        io.emit('presence:update', {
          userId: user.id,
          userName: fullName,
          isOnline: false,
          onlineUserIds: getOnlineUserIds(),
        });
      }
    });
  });

  return {
    getOnlineUserIds,
    emitSystemMessage,
    emitGeneralMessage,
    emitPrivateMessage,
    disconnectUserSockets,
    getDmRoomId,
  };
}

module.exports = initSockets;
