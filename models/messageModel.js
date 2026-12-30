/**
 * Modèle d'accès aux données Messages (général, privé 1-à-1 et notifications système).
 * @file models/messageModel.js
 * @security Toutes les requêtes sont paramétrées (?). Le formatage reste purement
 *           textuel — l'échappement HTML est assuré par EJS (<%= %>) et textContent.
 */
const db = require('../config/db');

/**
 * Formate un horodatage SQLite UTC ("YYYY-MM-DD HH:MM:SS") ou ISO en "DD/MM/YYYY HH:MM".
 * @param {string} raw
 * @returns {string}
 */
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

/**
 * Formate une heure courte "HH:MM" pour la liste des conversations.
 * @param {string} raw
 * @returns {string}
 */
function formatShortTime(raw) {
  const full = formatTimestamp(raw);
  const parts = full.split(' ');
  return parts.length === 2 ? parts[1] : full;
}

/**
 * Convertit une ligne message SQLite + jointure auteur en objet prêt pour EJS/Socket.IO.
 * @param {object} row
 * @returns {object}
 */
function mapMessage(row) {
  const isSystem = row.kind === 'system';
  const senderName = row.first_name
    ? `${row.first_name} ${row.last_name}`.trim()
    : 'Ancien membre';

  return {
    id: row.id,
    scope: row.scope,
    type: isSystem ? 'system' : 'user',
    kind: row.kind,
    senderId: row.sender_id,
    recipientId: row.recipient_id,
    senderName: isSystem ? null : senderName,
    senderColorKey: isSystem ? null : row.color_key || 'a',
    content: row.content,
    createdAt: row.created_at,
    timeLabel: formatTimestamp(row.created_at),
  };
}

/**
 * Récupère l'historique du salon général (ordre chronologique).
 * @param {number} [limit=200]
 * @returns {Array<object>}
 */
function getGeneralMessages(limit = 200) {
  const rows = db
    .prepare(`
      SELECT * FROM (
        SELECT m.id, m.scope, m.kind, m.sender_id, m.recipient_id, m.content, m.created_at,
               u.first_name, u.last_name, u.color_key
        FROM messages m
        LEFT JOIN users u ON u.id = m.sender_id
        WHERE m.scope = 'general'
        ORDER BY m.id DESC
        LIMIT ?
      ) sub
      ORDER BY id ASC
    `)
    .all(limit);
  return rows.map(mapMessage);
}

/**
 * Récupère l'historique privé symétrique entre deux utilisateurs uniquement.
 * @param {number|string} userA
 * @param {number|string} userB
 * @param {number} [limit=200]
 * @returns {Array<object>}
 */
function getPrivateMessages(userA, userB, limit = 200) {
  const a = Number(userA);
  const b = Number(userB);
  if (!Number.isInteger(a) || !Number.isInteger(b) || a <= 0 || b <= 0 || a === b) {
    return [];
  }

  const rows = db
    .prepare(`
      SELECT * FROM (
        SELECT m.id, m.scope, m.kind, m.sender_id, m.recipient_id, m.content, m.created_at,
               u.first_name, u.last_name, u.color_key
        FROM messages m
        LEFT JOIN users u ON u.id = m.sender_id
        WHERE m.scope = 'dm'
          AND ((m.sender_id = ? AND m.recipient_id = ?) OR (m.sender_id = ? AND m.recipient_id = ?))
        ORDER BY m.id DESC
        LIMIT ?
      ) sub
      ORDER BY id ASC
    `)
    .all(a, b, b, a, limit);

  return rows.map(mapMessage);
}

/**
 * Crée un message utilisateur dans la discussion générale.
 * @param {number} senderId
 * @param {string} content
 * @returns {object}
 */
function createGeneralMessage(senderId, content) {
  const result = db
    .prepare(`
      INSERT INTO messages (scope, kind, sender_id, recipient_id, content)
      VALUES ('general', 'user', ?, NULL, ?)
    `)
    .run(Number(senderId), content.trim());

  return findById(result.lastInsertRowid);
}

/**
 * Crée une notification système automatique dans la discussion générale.
 * @param {string} content
 * @returns {object}
 */
function createSystemMessage(content) {
  const result = db
    .prepare(`
      INSERT INTO messages (scope, kind, sender_id, recipient_id, content)
      VALUES ('general', 'system', NULL, NULL, ?)
    `)
    .run(content.trim());

  return findById(result.lastInsertRowid);
}

/**
 * Crée un message privé 1-à-1 entre deux utilisateurs distincts.
 * @param {number} senderId
 * @param {number} recipientId
 * @param {string} content
 * @returns {object}
 */
function createPrivateMessage(senderId, recipientId, content) {
  const result = db
    .prepare(`
      INSERT INTO messages (scope, kind, sender_id, recipient_id, content)
      VALUES ('dm', 'user', ?, ?, ?)
    `)
    .run(Number(senderId), Number(recipientId), content.trim());

  return findById(result.lastInsertRowid);
}

/**
 * Recherche un message enrichi par son ID.
 * @param {number|string} id
 * @returns {object|null}
 */
function findById(id) {
  const row = db
    .prepare(`
      SELECT m.id, m.scope, m.kind, m.sender_id, m.recipient_id, m.content, m.created_at,
             u.first_name, u.last_name, u.color_key
      FROM messages m
      LEFT JOIN users u ON u.id = m.sender_id
      WHERE m.id = ?
    `)
    .get(Number(id));
  return row ? mapMessage(row) : null;
}

/**
 * Retourne le résumé du dernier message du salon général pour la barre latérale.
 * @returns {{ preview: string, time: string }}
 */
function getGeneralSummary() {
  const row = db
    .prepare(`
      SELECT m.kind, m.content, m.created_at, u.first_name, u.last_name
      FROM messages m
      LEFT JOIN users u ON u.id = m.sender_id
      WHERE m.scope = 'general'
      ORDER BY m.id DESC
      LIMIT 1
    `)
    .get();

  if (!row) {
    return { preview: 'Aucun message pour l’instant', time: '' };
  }

  const author = row.kind === 'system' ? 'Système' : `${row.first_name || 'Membre'} ${row.last_name || ''}`.trim();
  const preview = row.kind === 'system' ? row.content : `${author} : ${row.content}`;
  return { preview, time: formatShortTime(row.created_at) };
}

/**
 * Retourne une Map<otherUserId, { preview, time }> pour afficher le dernier message de chaque DM.
 * @param {number} currentUserId
 * @returns {Map<number, { preview: string, time: string }>}
 */
function getPrivateSummariesForUser(currentUserId) {
  const me = Number(currentUserId);
  const rows = db
    .prepare(`
      SELECT m.sender_id, m.recipient_id, m.content, m.created_at
      FROM messages m
      WHERE m.scope = 'dm' AND (m.sender_id = ? OR m.recipient_id = ?)
      ORDER BY m.id DESC
    `)
    .all(me, me);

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

module.exports = {
  formatTimestamp,
  formatShortTime,
  getGeneralMessages,
  getPrivateMessages,
  createGeneralMessage,
  createSystemMessage,
  createPrivateMessage,
  findById,
  getGeneralSummary,
  getPrivateSummariesForUser,
};
