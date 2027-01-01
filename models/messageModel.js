/**
 * Modèle d'accès aux données Messages, strictement cloisonné par workspace_id.
 * @file models/messageModel.js
 */
const db = require('../config/db');

function formatTimestamp(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const iso = raw.includes('T') ? raw : `${raw.replace(' ', 'T')}Z`;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return raw;
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day}/${month}/${year} ${hours}:${minutes}`;
}

function formatShortTime(raw) {
  const full = formatTimestamp(raw);
  const parts = full.split(' ');
  return parts.length === 2 ? parts[1] : full;
}

function mapMessage(row) {
  const isSystem = row.kind === 'system';
  const senderName = row.first_name
    ? `${row.first_name} ${row.last_name}`.trim()
    : 'Ancien membre';

  return {
    id: row.id,
    workspaceId: row.workspace_id,
    scope: row.scope,
    type: isSystem ? 'system' : 'user',
    kind: row.kind,
    senderId: row.sender_id,
    recipientId: row.recipient_id,
    roomId: row.room_id || null,
    senderName: isSystem ? null : senderName,
    senderColorKey: isSystem ? null : row.color_key || 'a',
    content: row.content,
    createdAt: row.created_at,
    timeLabel: formatTimestamp(row.created_at),
  };
}

function getGeneralMessages(workspaceId, limit = 200) {
  const wsId = Number(workspaceId);
  const rows = db
    .prepare(`
      SELECT * FROM (
        SELECT m.id, m.workspace_id, m.scope, m.kind, m.sender_id, m.recipient_id, m.room_id, m.content, m.created_at,
               u.first_name, u.last_name, u.color_key
        FROM messages m
        LEFT JOIN users u ON u.id = m.sender_id
        WHERE m.workspace_id = ? AND m.scope = 'general'
        ORDER BY m.id DESC
        LIMIT ?
      ) sub
      ORDER BY id ASC
    `)
    .all(wsId, limit);
  return rows.map(mapMessage);
}

function getPrivateMessages(workspaceId, userA, userB, limit = 200) {
  const wsId = Number(workspaceId);
  const a = Number(userA);
  const b = Number(userB);
  if (!Number.isInteger(wsId) || !Number.isInteger(a) || !Number.isInteger(b) || a <= 0 || b <= 0 || a === b) {
    return [];
  }

  const rows = db
    .prepare(`
      SELECT * FROM (
        SELECT m.id, m.workspace_id, m.scope, m.kind, m.sender_id, m.recipient_id, m.room_id, m.content, m.created_at,
               u.first_name, u.last_name, u.color_key
        FROM messages m
        LEFT JOIN users u ON u.id = m.sender_id
        WHERE m.workspace_id = ? AND m.scope = 'dm'
          AND ((m.sender_id = ? AND m.recipient_id = ?) OR (m.sender_id = ? AND m.recipient_id = ?))
        ORDER BY m.id DESC
        LIMIT ?
      ) sub
      ORDER BY id ASC
    `)
    .all(wsId, a, b, b, a, limit);

  return rows.map(mapMessage);
}

function getRoomMessages(workspaceId, roomId, limit = 200) {
  const wsId = Number(workspaceId);
  const rId = Number(roomId);
  if (!Number.isInteger(wsId) || !Number.isInteger(rId) || rId <= 0) return [];

  const rows = db
    .prepare(`
      SELECT * FROM (
        SELECT m.id, m.workspace_id, m.scope, m.kind, m.sender_id, m.recipient_id, m.room_id, m.content, m.created_at,
               u.first_name, u.last_name, u.color_key
        FROM messages m
        LEFT JOIN users u ON u.id = m.sender_id
        WHERE m.workspace_id = ? AND m.scope = 'room' AND m.room_id = ?
        ORDER BY m.id DESC
        LIMIT ?
      ) sub
      ORDER BY id ASC
    `)
    .all(wsId, rId, limit);
  return rows.map(mapMessage);
}

function createGeneralMessage(workspaceId, senderId, content) {
  const result = db
    .prepare(`
      INSERT INTO messages (workspace_id, scope, kind, sender_id, recipient_id, room_id, content)
      VALUES (?, 'general', 'user', ?, NULL, NULL, ?)
    `)
    .run(Number(workspaceId), Number(senderId), content.trim());

  return findById(result.lastInsertRowid);
}

function createSystemMessage(workspaceId, content) {
  const result = db
    .prepare(`
      INSERT INTO messages (workspace_id, scope, kind, sender_id, recipient_id, room_id, content)
      VALUES (?, 'general', 'system', NULL, NULL, NULL, ?)
    `)
    .run(Number(workspaceId), content.trim());

  return findById(result.lastInsertRowid);
}

function createPrivateMessage(workspaceId, senderId, recipientId, content) {
  const result = db
    .prepare(`
      INSERT INTO messages (workspace_id, scope, kind, sender_id, recipient_id, room_id, content)
      VALUES (?, 'dm', 'user', ?, ?, NULL, ?)
    `)
    .run(Number(workspaceId), Number(senderId), Number(recipientId), content.trim());

  return findById(result.lastInsertRowid);
}

function createRoomMessage(workspaceId, senderId, roomId, content) {
  const result = db
    .prepare(`
      INSERT INTO messages (workspace_id, scope, kind, sender_id, recipient_id, room_id, content)
      VALUES (?, 'room', 'user', ?, NULL, ?, ?)
    `)
    .run(Number(workspaceId), Number(senderId), Number(roomId), content.trim());

  return findById(result.lastInsertRowid);
}

function createRoomSystemMessage(workspaceId, roomId, content) {
  const result = db
    .prepare(`
      INSERT INTO messages (workspace_id, scope, kind, sender_id, recipient_id, room_id, content)
      VALUES (?, 'room', 'system', NULL, NULL, ?, ?)
    `)
    .run(Number(workspaceId), Number(roomId), content.trim());

  return findById(result.lastInsertRowid);
}

function findById(id) {
  const row = db
    .prepare(`
      SELECT m.id, m.workspace_id, m.scope, m.kind, m.sender_id, m.recipient_id, m.room_id, m.content, m.created_at,
             u.first_name, u.last_name, u.color_key
      FROM messages m
      LEFT JOIN users u ON u.id = m.sender_id
      WHERE m.id = ?
    `)
    .get(Number(id));
  return row ? mapMessage(row) : null;
}

function getGeneralSummary(workspaceId) {
  const row = db
    .prepare(`
      SELECT m.kind, m.content, m.created_at, u.first_name, u.last_name
      FROM messages m
      LEFT JOIN users u ON u.id = m.sender_id
      WHERE m.workspace_id = ? AND m.scope = 'general'
      ORDER BY m.id DESC
      LIMIT 1
    `)
    .get(Number(workspaceId));

  if (!row) {
    return { preview: 'Aucun message pour l’instant', time: '' };
  }

  const author = row.kind === 'system' ? null : `${row.first_name || 'Membre'} ${row.last_name || ''}`.trim();
  const preview = row.kind === 'system' ? row.content : `${author} : ${row.content}`;
  return { preview, time: formatShortTime(row.created_at) };
}

function getPrivateSummariesForUser(workspaceId, currentUserId) {
  const wsId = Number(workspaceId);
  const me = Number(currentUserId);
  const rows = db
    .prepare(`
      SELECT m.sender_id, m.recipient_id, m.content, m.created_at
      FROM messages m
      WHERE m.workspace_id = ? AND m.scope = 'dm' AND (m.sender_id = ? OR m.recipient_id = ?)
      ORDER BY m.id DESC
    `)
    .all(wsId, me, me);

  const summaries = new Map();
  for (const row of rows) {
    const otherId = row.sender_id === me ? row.recipient_id : row.sender_id;
    if (!summaries.has(otherId)) {
      summaries.set(otherId, {
        preview: row.content,
        time: formatShortTime(row.created_at),
      });
    }
  }
  return summaries;
}

function getRoomSummariesForUser(workspaceId, userId) {
  const wsId = Number(workspaceId);
  const me = Number(userId);
  const rows = db
    .prepare(`
      SELECT m.room_id, m.kind, m.content, m.created_at, u.first_name, u.last_name
      FROM messages m
      JOIN room_members rm ON rm.room_id = m.room_id AND rm.user_id = ?
      LEFT JOIN users u ON u.id = m.sender_id
      WHERE m.workspace_id = ? AND m.scope = 'room'
      ORDER BY m.id DESC
    `)
    .all(me, wsId);

  const summaries = new Map();
  for (const row of rows) {
    if (!summaries.has(row.room_id)) {
      const author = row.kind === 'system' ? null : `${row.first_name || 'Membre'} ${row.last_name || ''}`.trim();
      summaries.set(row.room_id, {
        preview: row.kind === 'system' ? row.content : `${author} : ${row.content}`,
        time: formatShortTime(row.created_at),
      });
    }
  }
  return summaries;
}

module.exports = {
  formatTimestamp,
  formatShortTime,
  getGeneralMessages,
  getPrivateMessages,
  getRoomMessages,
  createGeneralMessage,
  createSystemMessage,
  createPrivateMessage,
  createRoomMessage,
  createRoomSystemMessage,
  findById,
  getGeneralSummary,
  getPrivateSummariesForUser,
  getRoomSummariesForUser,
};
