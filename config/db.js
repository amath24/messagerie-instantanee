/**
 * Connexion SQLite 3 (better-sqlite3), migrations sûres et application du schéma SQL.
 * @file config/db.js
 */
const crypto = require('crypto');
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

function hasColumn(tableName, columnName) {
  const cols = db.prepare(`PRAGMA table_info(${tableName})`).all();
  return cols.some((c) => c.name === columnName);
}

function tableExists(tableName) {
  const row = db
    .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?")
    .get(tableName);
  return Boolean(row);
}

/**
 * Migre une ancienne base sans workspaces/room_id vers le schéma multi-workspace sans perte de données.
 */
function migrateLegacyDatabase() {
  const hasUsers = tableExists('users');
  const hasMessages = tableExists('messages');
  const hasRooms = tableExists('rooms');

  if (!hasUsers && !hasMessages && !hasRooms) {
    return;
  }

  const needsUsersMigration = hasUsers && !hasColumn('users', 'workspace_id');
  const needsRoomsMigration = hasRooms && !hasColumn('rooms', 'workspace_id');
  const msgTableRow = hasMessages
    ? db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'messages'").get()
    : null;
  const needsMessagesMigration =
    hasMessages &&
    (!hasColumn('messages', 'workspace_id') ||
      !hasColumn('messages', 'room_id') ||
      !msgTableRow ||
      !msgTableRow.sql.includes("'room'"));

  if (!needsUsersMigration && !needsRoomsMigration && !needsMessagesMigration) {
    return;
  }

  db.pragma('foreign_keys = OFF');
  const migrate = db.transaction(() => {
    db.exec(`
      CREATE TABLE IF NOT EXISTS workspaces (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        name         TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 80),
        invite_token TEXT NOT NULL UNIQUE,
        owner_id     INTEGER NULL,
        created_at   TEXT NOT NULL DEFAULT (datetime('now'))
      );
    `);

    const defaultWs = db.prepare('SELECT id FROM workspaces ORDER BY id ASC LIMIT 1').get();
    let defaultWsId = defaultWs ? defaultWs.id : null;
    if (!defaultWsId) {
      const token = crypto.randomBytes(16).toString('hex');
      const firstAdmin = hasUsers
        ? db.prepare("SELECT id FROM users WHERE role = 'admin' ORDER BY id ASC LIMIT 1").get()
        : null;
      const info = db
        .prepare('INSERT INTO workspaces (name, invite_token, owner_id) VALUES (?, ?, ?)')
        .run('Espace Waxtaan', token, firstAdmin ? firstAdmin.id : null);
      defaultWsId = Number(info.lastInsertRowid);
    }

    if (needsUsersMigration) {
      db.exec(`ALTER TABLE users ADD COLUMN workspace_id INTEGER NOT NULL DEFAULT ${defaultWsId}`);
    }

    if (needsRoomsMigration) {
      db.exec(`ALTER TABLE rooms ADD COLUMN workspace_id INTEGER NOT NULL DEFAULT ${defaultWsId}`);
    }

    if (needsMessagesMigration) {
      const hasRoomCol = hasColumn('messages', 'room_id');
      const hasWsCol = hasColumn('messages', 'workspace_id');
      const roomExpr = hasRoomCol ? 'room_id' : 'NULL';
      const wsExpr = hasWsCol ? 'workspace_id' : String(defaultWsId);

      db.exec(`
        CREATE TABLE messages_new (
          id           INTEGER PRIMARY KEY AUTOINCREMENT,
          workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
          scope        TEXT NOT NULL CHECK (scope IN ('general', 'dm', 'room')),
          kind         TEXT NOT NULL DEFAULT 'user' CHECK (kind IN ('user', 'system')),
          sender_id    INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
          recipient_id INTEGER NULL REFERENCES users(id) ON DELETE CASCADE,
          room_id      INTEGER NULL REFERENCES rooms(id) ON DELETE CASCADE,
          content      TEXT NOT NULL CHECK (length(trim(content)) BETWEEN 1 AND 2000),
          created_at   TEXT NOT NULL DEFAULT (datetime('now')),
          CHECK (
            (scope = 'general' AND recipient_id IS NULL AND room_id IS NULL)
            OR (
              scope = 'dm'
              AND kind = 'user'
              AND sender_id IS NOT NULL
              AND recipient_id IS NOT NULL
              AND room_id IS NULL
              AND sender_id != recipient_id
            )
            OR (
              scope = 'room'
              AND recipient_id IS NULL
              AND room_id IS NOT NULL
            )
          )
        );
        INSERT INTO messages_new (id, workspace_id, scope, kind, sender_id, recipient_id, room_id, content, created_at)
        SELECT id, ${wsExpr}, scope, kind, sender_id, recipient_id, ${roomExpr}, content, created_at FROM messages;
        DROP TABLE messages;
        ALTER TABLE messages_new RENAME TO messages;
      `);
    }
  });
  migrate();
  db.pragma('foreign_keys = ON');
}

const schemaPath = path.join(__dirname, '..', 'db', 'schema.sql');
if (!fs.existsSync(schemaPath)) {
  throw new Error(`Schéma SQL introuvable : ${schemaPath}`);
}

migrateLegacyDatabase();
db.exec(fs.readFileSync(schemaPath, 'utf8'));

module.exports = db;
