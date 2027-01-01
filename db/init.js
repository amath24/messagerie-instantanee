/**
 * Script idempotent d'initialisation de la base SQLite et de seed du compte admin de test.
 * Exécution : npm run db:init
 * @file db/init.js
 * @security Ne jamais logguer le mot de passe ou le hash. Exige ADMIN_PASSWORD.
 */
require('dotenv').config();

const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const db = require('../config/db');

const BCRYPT_ROUNDS = 10;

/**
 * S'assure qu'un espace par défaut (id=1) existe pour le compte admin initial.
 * @returns {number}
 */
function ensureDefaultWorkspace() {
  const existing = db.prepare('SELECT id FROM workspaces ORDER BY id ASC LIMIT 1').get();
  if (existing) return existing.id;

  const token = crypto.randomBytes(16).toString('hex');
  const info = db
    .prepare('INSERT INTO workspaces (name, invite_token, owner_id) VALUES (?, ?, NULL)')
    .run('Espace Waxtaan', token);
  return Number(info.lastInsertRowid);
}

/**
 * Initialise le compte administrateur s'il n'existe pas encore.
 * @param {number} workspaceId
 * @returns {{ created: boolean, username: string, userId: number }}
 */
function seedAdmin(workspaceId) {
  const username = (process.env.ADMIN_USERNAME || 'admin').trim();
  const firstName = (process.env.ADMIN_FIRST_NAME || 'Admin').trim();
  const lastName = (process.env.ADMIN_LAST_NAME || 'Waxtaan').trim();
  const emailRaw = (process.env.ADMIN_EMAIL || '').trim();
  const email = emailRaw === '' ? null : emailRaw;

  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (existing) {
    return { created: false, username, userId: existing.id };
  }

  const password = process.env.ADMIN_PASSWORD || '';
  if (password.length < 8) {
    throw new Error(
      'ADMIN_PASSWORD est requis (8 caractères minimum) dans .env pour créer le compte administrateur initial.'
    );
  }

  const passwordHash = bcrypt.hashSync(password, BCRYPT_ROUNDS);
  const info = db
    .prepare(`
      INSERT INTO users (workspace_id, first_name, last_name, username, email, password_hash, role, is_active, color_key)
      VALUES (?, ?, ?, ?, ?, ?, 'admin', 1, 'group')
    `)
    .run(workspaceId, firstName, lastName, username, email, passwordHash);

  const userId = Number(info.lastInsertRowid);
  db.prepare('UPDATE workspaces SET owner_id = ? WHERE id = ? AND owner_id IS NULL').run(userId, workspaceId);

  return { created: true, username, userId };
}

/**
 * Insère un message système de bienvenue dans la discussion générale de l'espace par défaut si elle est vide.
 * @param {number} workspaceId
 * @returns {boolean}
 */
function seedWelcomeMessage(workspaceId) {
  const row = db
    .prepare("SELECT COUNT(*) AS count FROM messages WHERE workspace_id = ? AND scope = 'general'")
    .get(workspaceId);
  if (row && row.count > 0) {
    return false;
  }

  db.prepare(`
    INSERT INTO messages (workspace_id, scope, kind, sender_id, recipient_id, room_id, content)
    VALUES (?, 'general', 'system', NULL, NULL, NULL, ?)
  `).run(workspaceId, 'Bienvenue sur la discussion générale Waxtaan.');

  return true;
}

function initDatabase() {
  const workspaceId = ensureDefaultWorkspace();
  const adminResult = seedAdmin(workspaceId);
  const welcomeCreated = seedWelcomeMessage(workspaceId);

  if (adminResult.created) {
    console.log(`[db:init] Compte admin créé : "${adminResult.username}".`);
  } else {
    console.log(`[db:init] Compte admin déjà présent : "${adminResult.username}" (ignoré).`);
  }

  if (welcomeCreated) {
    console.log('[db:init] Message système de bienvenue ajouté dans #général.');
  }
}

if (require.main === module) {
  try {
    initDatabase();
    db.close();
  } catch (err) {
    console.error(`[db:init] Erreur : ${err.message}`);
    db.close();
    process.exit(1);
  }
}

module.exports = { initDatabase, ensureDefaultWorkspace, seedAdmin, seedWelcomeMessage };
