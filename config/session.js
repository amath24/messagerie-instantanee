// TODO: configurer le middleware express-session (secret, cookie, store) et l'exporter.
const bcrypt = require('bcryptjs'); // ou argon2
const db = require('./db');

const adminUsername = process.env.ADMIN_USERNAME || 'admin';
const adminEmail = process.env.ADMIN_EMAIL || 'admin@local.test';
const adminPassword = process.env.ADMIN_PASSWORD || 'ChangeMe123!';

const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(adminUsername);
if (!existing) {
  const passwordHash = bcrypt.hashSync(adminPassword, 10);
  db.prepare(`
    INSERT INTO users (full_name, username, email, password_hash, role, is_active)
    VALUES (?, ?, ?, ?, 'admin', 1)
  `).run('Administrateur', adminUsername, adminEmail, passwordHash);
}