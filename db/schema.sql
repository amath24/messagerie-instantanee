-- Schéma SQL FilDirect (SQLite 3 / better-sqlite3)
-- Compatible avec les vues FilDirect (first_name, last_name, username)
-- et avec une colonne email optionnelle (NULL autorisé).

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  first_name    TEXT NOT NULL CHECK (length(trim(first_name)) BETWEEN 1 AND 60),
  last_name     TEXT NOT NULL CHECK (length(trim(last_name)) BETWEEN 1 AND 60),
  username      TEXT NOT NULL UNIQUE COLLATE NOCASE
                CHECK (length(trim(username)) BETWEEN 3 AND 60),
  email         TEXT UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'member'
                CHECK (role IN ('admin', 'member')),
  is_active     INTEGER NOT NULL DEFAULT 1
                CHECK (is_active IN (0, 1)),
  color_key     TEXT NOT NULL DEFAULT 'a'
                CHECK (color_key IN ('group', 'a', 'b', 'c', 'd', 'e')),
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS messages (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  scope        TEXT NOT NULL CHECK (scope IN ('general', 'dm')),
  kind         TEXT NOT NULL DEFAULT 'user' CHECK (kind IN ('user', 'system')),
  sender_id    INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  recipient_id INTEGER NULL REFERENCES users(id) ON DELETE CASCADE,
  content      TEXT NOT NULL CHECK (length(trim(content)) BETWEEN 1 AND 2000),
  created_at   TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK (
    (scope = 'general' AND recipient_id IS NULL)
    OR (
      scope = 'dm'
      AND kind = 'user'
      AND sender_id IS NOT NULL
      AND recipient_id IS NOT NULL
      AND sender_id != recipient_id
    )
  )
);

CREATE INDEX IF NOT EXISTS idx_messages_general ON messages(scope, created_at);
CREATE INDEX IF NOT EXISTS idx_messages_dm      ON messages(scope, sender_id, recipient_id, created_at);
CREATE INDEX IF NOT EXISTS idx_users_active     ON users(is_active, role);
