/**
 * Script idempotent d'initialisation de la base SQLite et de seed du compte admin.
 * Exécution : npm run db:init
 * @file db/init.js
 * @security Ne jamais logguer le mot de passe ou le hash. Exige ADMIN_PASSWORD.
 */
require('dotenv').config();

const bcrypt = require('bcryptjs');
const db = require('../config/db');

const BCRYPT_ROUNDS = 10;

/**
 * Initialise le compte administrateur s'il n'existe pas encore.
 * @returns {{ created: boolean, username: string }}
 */
function seedAdmin() {
  const username = (process.env.ADMIN_USERNAME || 'admin').trim();
  const firstName = (process.env.ADMIN_FIRST_NAME || 'Admin').trim();
  const lastName = (process.env.ADMIN_LAST_NAME || 'FilDirect').trim();
  const emailRaw = (process.env.ADMIN_EMAIL || '').trim();
  const email = emailRaw === '' ? null : emailRaw;

  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (existing) {
    return { created: false, username };
  }

  const password = process.env.ADMIN_PASSWORD || '';
  if (password.length < 8) {
    throw new Error(
      'ADMIN_PASSWORD est requis (8 caractères minimum) dans .env pour créer le compte administrateur initial.'
    );
  }

  const passwordHash = bcrypt.hashSync(password, BCRYPT_ROUNDS);
  db.prepare(`
    INSERT INTO users (first_name, last_name, username, email, password_hash, role, is_active, color_key)
    VALUES (?, ?, ?, ?, ?, 'admin', 1, 'group')
  `).run(firstName, lastName, username, email, passwordHash);

  return { created: true, username };
}

/**
 * Insère un message système de bienvenue dans la discussion générale si elle est vide.
 * @returns {boolean}
 */
function seedWelcomeMessage() {
  const row = db
    .prepare("SELECT COUNT(*) AS count FROM messages WHERE scope = 'general'")
    .get();
  if (row && row.count > 0) {
    return false;
  }

  db.prepare(`
    INSERT INTO messages (scope, kind, sender_id, recipient_id, content)
    VALUES ('general', 'system', NULL, NULL, ?)
  `).run('Bienvenue sur la discussion générale FilDirect.');

  return true;
}

function initDatabase() {
  const adminResult = seedAdmin();
  const welcomeCreated = seedWelcomeMessage();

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

module.exports = { initDatabase, seedAdmin, seedWelcomeMessage };
