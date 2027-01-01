/**
 * Modèle d'accès aux données Utilisateur (SQLite 3 / better-sqlite3), scopé par workspace_id.
 * @file models/userModel.js
 * @security Toutes les requêtes sont paramétrées (?). password_hash n'est jamais
 *           renvoyé par les méthodes publiques.
 */
const db = require('../config/db');

const PUBLIC_COLUMNS = `
  id,
  workspace_id,
  first_name,
  last_name,
  username,
  email,
  role,
  is_active,
  color_key,
  created_at,
  updated_at
`;

const ALLOWED_COLORS = ['a', 'b', 'c', 'd', 'e'];

function mapUser(row, includePassword = false) {
  if (!row) return null;
  const user = {
    id: row.id,
    workspaceId: row.workspace_id,
    firstName: row.first_name,
    lastName: row.last_name,
    username: row.username,
    email: row.email || null,
    role: row.role,
    isActive: row.is_active === 1,
    colorKey: row.color_key || 'a',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
  if (includePassword) {
    user.passwordHash = row.password_hash;
  }
  return user;
}

/**
 * Liste tous les utilisateurs d'un espace donné (sans mot de passe).
 * @param {number} workspaceId
 * @returns {Array<object>}
 */
function findAllByWorkspace(workspaceId) {
  const wsId = Number(workspaceId);
  if (!Number.isInteger(wsId) || wsId <= 0) return [];
  const rows = db
    .prepare(`
      SELECT ${PUBLIC_COLUMNS}
      FROM users
      WHERE workspace_id = ?
      ORDER BY CASE role WHEN 'admin' THEN 0 ELSE 1 END, first_name ASC, last_name ASC
    `)
    .all(wsId);
  return rows.map((row) => mapUser(row));
}

function findById(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) return null;
  const row = db.prepare(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = ?`).get(numericId);
  return mapUser(row);
}

/**
 * Recherche un utilisateur uniquement s'il appartient à l'espace indiqué.
 * @param {number|string} id
 * @param {number} workspaceId
 * @returns {object|null}
 */
function findByIdInWorkspace(id, workspaceId) {
  const numericId = Number(id);
  const wsId = Number(workspaceId);
  if (!Number.isInteger(numericId) || numericId <= 0 || !Number.isInteger(wsId) || wsId <= 0) {
    return null;
  }
  const row = db
    .prepare(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = ? AND workspace_id = ?`)
    .get(numericId, wsId);
  return mapUser(row);
}

function findByUsername(username) {
  if (typeof username !== 'string' || username.trim() === '') return null;
  const row = db
    .prepare(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE username = ?`)
    .get(username.trim());
  return mapUser(row);
}

function findByUsernameWithPassword(username) {
  if (typeof username !== 'string' || username.trim() === '') return null;
  const row = db
    .prepare(`SELECT ${PUBLIC_COLUMNS}, password_hash FROM users WHERE username = ?`)
    .get(username.trim());
  return mapUser(row, true);
}

function findByIdWithPassword(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) return null;
  const row = db
    .prepare(`SELECT ${PUBLIC_COLUMNS}, password_hash FROM users WHERE id = ?`)
    .get(numericId);
  return mapUser(row, true);
}

function createUser({ workspaceId, firstName, lastName, username, email = null, passwordHash, role = 'member', colorKey }) {
  const wsId = Number(workspaceId);
  const countRow = db.prepare('SELECT COUNT(*) AS count FROM users WHERE workspace_id = ?').get(wsId);
  const pickedColor = colorKey || (role === 'admin' && countRow.count === 0 ? 'group' : ALLOWED_COLORS[countRow.count % ALLOWED_COLORS.length]);
  const normalizedEmail = email && email.trim() !== '' ? email.trim() : null;

  const result = db
    .prepare(`
      INSERT INTO users (workspace_id, first_name, last_name, username, email, password_hash, role, is_active, color_key)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
    `)
    .run(wsId, firstName.trim(), lastName.trim(), username.trim(), normalizedEmail, passwordHash, role, pickedColor);

  return findById(result.lastInsertRowid);
}

function updateUser(id, { firstName, lastName, username, email = null, role, passwordHash = null }) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) return null;
  const normalizedEmail = email && email.trim() !== '' ? email.trim() : null;

  if (passwordHash) {
    db.prepare(`
      UPDATE users
      SET first_name = ?, last_name = ?, username = ?, email = ?, role = ?, password_hash = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(firstName.trim(), lastName.trim(), username.trim(), normalizedEmail, role, passwordHash, numericId);
  } else {
    db.prepare(`
      UPDATE users
      SET first_name = ?, last_name = ?, username = ?, email = ?, role = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(firstName.trim(), lastName.trim(), username.trim(), normalizedEmail, role, numericId);
  }

  return findById(numericId);
}

function updatePassword(id, passwordHash) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) return false;
  const result = db
    .prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?")
    .run(passwordHash, numericId);
  return result.changes > 0;
}

function toggleActive(id) {
  const existing = findById(id);
  if (!existing) return null;
  const nextActive = existing.isActive ? 0 : 1;
  db.prepare("UPDATE users SET is_active = ?, updated_at = datetime('now') WHERE id = ?")
    .run(nextActive, existing.id);
  return findById(existing.id);
}

function deleteUser(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) return false;
  const result = db.prepare('DELETE FROM users WHERE id = ?').run(numericId);
  return result.changes > 0;
}

module.exports = {
  findAllByWorkspace,
  findById,
  findByIdInWorkspace,
  findByUsername,
  findByUsernameWithPassword,
  findByIdWithPassword,
  createUser,
  updateUser,
  updatePassword,
  toggleActive,
  deleteUser,
};
