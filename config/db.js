/**
 * Connexion SQLite 3 (better-sqlite3) et application idempotente du schéma SQL.
 * @file config/db.js
 */
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const defaultDataDir = path.join(__dirname, '..', 'data');
const dbPath = process.env.DB_PATH
  ? path.resolve(process.cwd(), process.env.DB_PATH)
  : path.join(defaultDataDir, 'messagerie.db');

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

const schemaPath = path.join(__dirname, '..', 'db', 'schema.sql');
if (!fs.existsSync(schemaPath)) {
  throw new Error(`Schéma SQL introuvable : ${schemaPath}`);
}

db.exec(fs.readFileSync(schemaPath, 'utf8'));

module.exports = db;
