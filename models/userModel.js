/**
 * Modèle d'accès aux données Utilisateur (SQLite 3 / better-sqlite3).
 * @file models/userModel.js
 * @security Toutes les requêtes sont paramétrées (?). password_hash n'est jamais
 *           renvoyé par les méthodes publiques (utiliser *WithPassword uniquement pour l'auth).
 */
const db = require('../config/db');

const PUBLIC_COLUMNS = `
  id,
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

/**
 * Convertit une ligne SQLite snake_case en objet camelCase prêt pour les vues/contrôleurs.
 * @param {object|undefined} row
 * @param {boolean} [includePassword=false]
 * @returns {object|null}
 */
function mapUser(row, includePassword = false) {
  if (!row) return null;
  const user = {
    id: row.id,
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
 * Liste tous les utilisateurs (sans mot de passe), triés par rôle puis prénom/nom.
 * @returns {Array<object>}
 */
function findAll() {
  const rows = db
    .prepare(`SELECT ${PUBLIC_COLUMNS} FROM users ORDER BY CASE role WHEN 'admin' THEN 0 ELSE 1 END, first_name ASC, last_name ASC`)
    .all();
  return rows.map((row) => mapUser(row));
}

/**
 * Recherche un utilisateur public par identifiant numérique.
 * @param {number|string} id
 * @returns {object|null}
 */
function findById(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) return null;
  const row = db.prepare(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = ?`).get(numericId);
  return mapUser(row);
}

/**
 * Recherche un utilisateur public par identifiant de connexion (insensible à la casse).
 * @param {string} username
 * @returns {object|null}
 */
function findByUsername(username) {
  if (typeof username !== 'string' || username.trim() === '') return null;
  const row = db
    .prepare(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE username = ?`)
    .get(username.trim());
  return mapUser(row);
}

/**
 * Recherche un utilisateur avec son hash de mot de passe (usage interne auth uniquement).
 * @param {string} username
 * @returns {object|null}
 */
function findByUsernameWithPassword(username) {
  if (typeof username !== 'string' || username.trim() === '') return null;
  const row = db
    .prepare(`SELECT ${PUBLIC_COLUMNS}, password_hash FROM users WHERE username = ?`)
    .get(username.trim());
  return mapUser(row, true);
}

/**
 * Recherche un utilisateur par ID avec son hash de mot de passe (changement de mot de passe).
 * @param {number|string} id
 * @returns {object|null}
 */
function findByIdWithPassword(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) return null;
  const row = db
    .prepare(`SELECT ${PUBLIC_COLUMNS}, password_hash FROM users WHERE id = ?`)
    .get(numericId);
  return mapUser(row, true);
}

/**
 * Crée un nouvel utilisateur en base.
 * @param {object} payload
 * @param {string} payload.firstName
 * @param {string} payload.lastName
 * @param {string} payload.username
 * @param {string|null} [payload.email]
 * @param {string} payload.passwordHash
 * @param {'admin'|'member'} [payload.role='member']
 * @param {string} [payload.colorKey]
 * @returns {object} Utilisateur public créé
 */
function createUser({ firstName, lastName, username, email = null, passwordHash, role = 'member', colorKey }) {
  const countRow = db.prepare('SELECT COUNT(*) AS count FROM users').get();
  const pickedColor = colorKey || ALLOWED_COLORS[countRow.count % ALLOWED_COLORS.length];
  const normalizedEmail = email && email.trim() !== '' ? email.trim() : null;

  const result = db
    .prepare(`
      INSERT INTO users (first_name, last_name, username, email, password_hash, role, is_active, color_key)
      VALUES (?, ?, ?, ?, ?, ?, 1, ?)
    `)
    .run(firstName.trim(), lastName.trim(), username.trim(), normalizedEmail, passwordHash, role, pickedColor);

  return findById(result.lastInsertRowid);
}

/**
 * Met à jour les informations de profil/rôle d'un utilisateur (et son mot de passe si fourni).
 * @param {number|string} id
 * @param {object} payload
 * @returns {object|null}
 */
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

/**
 * Met à jour uniquement le hash du mot de passe d'un utilisateur.
 * @param {number|string} id
 * @param {string} passwordHash
 * @returns {boolean}
 */
function updatePassword(id, passwordHash) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) return false;
  const result = db
    .prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?")
    .run(passwordHash, numericId);
  return result.changes > 0;
}

/**
 * Inverse le statut actif/désactivé d'un utilisateur.
 * @param {number|string} id
 * @returns {object|null}
 */
function toggleActive(id) {
  const existing = findById(id);
  if (!existing) return null;
  const nextActive = existing.isActive ? 0 : 1;
  db.prepare("UPDATE users SET is_active = ?, updated_at = datetime('now') WHERE id = ?")
    .run(nextActive, existing.id);
  return findById(existing.id);
}

/**
 * Supprime définitivement un utilisateur par ID.
 * @param {number|string} id
 * @returns {boolean}
 */
function deleteUser(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) return false;
  const result = db.prepare('DELETE FROM users WHERE id = ?').run(numericId);
  return result.changes > 0;
}

module.exports = {
  findAll,
  findById,
  findByUsername,
  findByUsernameWithPassword,
  findByIdWithPassword,
  createUser,
  updateUser,
  updatePassword,
  toggleActive,
  deleteUser,
};
