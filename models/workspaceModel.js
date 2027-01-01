/**
 * Modèle d'accès aux espaces privés (workspaces) et liens d'invitation.
 * @file models/workspaceModel.js
 * @security Les jetons d'invitation sont générés avec crypto.randomBytes(16).
 */
const crypto = require('crypto');
const db = require('../config/db');

function generateInviteToken() {
  return crypto.randomBytes(16).toString('hex');
}

function mapWorkspace(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    inviteToken: row.invite_token,
    ownerId: row.owner_id,
    createdAt: row.created_at,
  };
}

/**
 * Crée un nouvel espace privé avec un jeton d'invitation unique.
 * @param {string} name
 * @returns {object}
 */
function createWorkspace(name) {
  const token = generateInviteToken();
  const info = db
    .prepare('INSERT INTO workspaces (name, invite_token, owner_id) VALUES (?, ?, NULL)')
    .run(name.trim(), token);
  return findById(info.lastInsertRowid);
}

/**
 * Attribue le propriétaire initial d'un espace.
 * @param {number} workspaceId
 * @param {number} ownerId
 */
function setOwner(workspaceId, ownerId) {
  db.prepare('UPDATE workspaces SET owner_id = ? WHERE id = ?').run(Number(ownerId), Number(workspaceId));
}

/**
 * Recherche un espace par ID.
 * @param {number|string} id
 * @returns {object|null}
 */
function findById(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) return null;
  const row = db
    .prepare('SELECT id, name, invite_token, owner_id, created_at FROM workspaces WHERE id = ?')
    .get(numericId);
  return mapWorkspace(row);
}

/**
 * Recherche un espace par son jeton d'invitation.
 * @param {string} token
 * @returns {object|null}
 */
function findByInviteToken(token) {
  if (typeof token !== 'string' || !/^[a-f0-9]{16,64}$/i.test(token.trim())) {
    return null;
  }
  const row = db
    .prepare('SELECT id, name, invite_token, owner_id, created_at FROM workspaces WHERE invite_token = ?')
    .get(token.trim());
  return mapWorkspace(row);
}

/**
 * Régénère un nouveau lien d'invitation (invalide l'ancien).
 * @param {number} workspaceId
 * @returns {object|null}
 */
function regenerateInviteToken(workspaceId) {
  const token = generateInviteToken();
  db.prepare('UPDATE workspaces SET invite_token = ? WHERE id = ?').run(token, Number(workspaceId));
  return findById(workspaceId);
}

module.exports = {
  createWorkspace,
  setOwner,
  findById,
  findByInviteToken,
  regenerateInviteToken,
};
