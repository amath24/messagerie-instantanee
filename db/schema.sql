-- Schéma SQL Waxtaan (SQLite 3 / better-sqlite3)
-- Multi-workspace : chaque inscription publique crée un espace privé isolé.

CREATE TABLE IF NOT EXISTS workspaces (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  name         TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 80),
  invite_token TEXT NOT NULL UNIQUE,
  owner_id     INTEGER NULL,
  created_at   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  workspace_id  INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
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

CREATE TABLE IF NOT EXISTS rooms (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name         TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 80),
  created_by   INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  created_at   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS room_members (
  room_id    INTEGER NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  invited_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  joined_at  TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (room_id, user_id)
);

CREATE TABLE IF NOT EXISTS messages (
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

CREATE INDEX IF NOT EXISTS idx_users_workspace     ON users(workspace_id, is_active, role);
CREATE INDEX IF NOT EXISTS idx_rooms_workspace     ON rooms(workspace_id);
CREATE INDEX IF NOT EXISTS idx_messages_general    ON messages(workspace_id, scope, created_at);
CREATE INDEX IF NOT EXISTS idx_messages_dm         ON messages(workspace_id, scope, sender_id, recipient_id, created_at);
CREATE INDEX IF NOT EXISTS idx_messages_room       ON messages(scope, room_id, created_at);
CREATE INDEX IF NOT EXISTS idx_room_members_user   ON room_members(user_id, room_id);
