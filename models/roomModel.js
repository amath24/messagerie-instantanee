/**
 * Modèle d'accès aux discussions de groupe (rooms) et invitations, scopé par workspace_id.
 * @file models/roomModel.js
 */
const db = require('../config/db');

function createRoom({ workspaceId, name, creatorId, memberIds = [] }) {
  const wsId = Number(workspaceId);
  const cleanName = name.trim();
  const creator = Number(creatorId);
  const uniqueIds = Array.from(
    new Set(
      (Array.isArray(memberIds) ? memberIds : [memberIds])
        .map((id) => Number(id))
        .filter((id) => Number.isInteger(id) && id > 0 && id !== creator)
    )
  );

  const tx = db.transaction(() => {
    const info = db
      .prepare('INSERT INTO rooms (workspace_id, name, created_by) VALUES (?, ?, ?)')
      .run(wsId, cleanName, creator);
    const roomId = Number(info.lastInsertRowid);

    const insertMember = db.prepare(`
      INSERT OR IGNORE INTO room_members (room_id, user_id, invited_by)
      VALUES (?, ?, ?)
    `);
    insertMember.run(roomId, creator, creator);

    const invitedUsers = [];
    const findActiveUser = db.prepare(
      'SELECT id, first_name, last_name, username, color_key FROM users WHERE id = ? AND workspace_id = ? AND is_active = 1'
    );

    for (const uid of uniqueIds) {
      const target = findActiveUser.get(uid, wsId);
      if (target) {
        insertMember.run(roomId, target.id, creator);
        invitedUsers.push({
          id: target.id,
          firstName: target.first_name,
          lastName: target.last_name,
          username: target.username,
          colorKey: target.color_key || 'a',
        });
      }
    }

    return { room: findById(roomId), invitedUsers };
  });

  return tx();
}

function findById(roomId) {
  const id = Number(roomId);
  if (!Number.isInteger(id) || id <= 0) return null;
  const row = db
    .prepare('SELECT id, workspace_id, name, created_by, created_at FROM rooms WHERE id = ?')
    .get(id);
  if (!row) return null;
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    name: row.name,
    createdBy: row.created_by,
    createdAt: row.created_at,
  };
}

function isMember(roomId, userId) {
  const rId = Number(roomId);
  const uId = Number(userId);
  if (!Number.isInteger(rId) || !Number.isInteger(uId) || rId <= 0 || uId <= 0) {
    return false;
  }
  const row = db
    .prepare('SELECT 1 FROM room_members WHERE room_id = ? AND user_id = ?')
    .get(rId, uId);
  return Boolean(row);
}

function getMembers(roomId) {
  const rId = Number(roomId);
  if (!Number.isInteger(rId) || rId <= 0) return [];
  const rows = db
    .prepare(`
      SELECT u.id, u.first_name, u.last_name, u.username, u.role, u.is_active, u.color_key
      FROM room_members rm
      JOIN users u ON u.id = rm.user_id
      WHERE rm.room_id = ?
      ORDER BY u.first_name ASC, u.last_name ASC
    `)
    .all(rId);

  return rows.map((row) => ({
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    username: row.username,
    role: row.role,
    isActive: row.is_active === 1,
    colorKey: row.color_key || 'a',
  }));
}

function findRoomsForUser(workspaceId, userId) {
  const wsId = Number(workspaceId);
  const uId = Number(userId);
  if (!Number.isInteger(wsId) || !Number.isInteger(uId) || uId <= 0) return [];
  const rows = db
    .prepare(`
      SELECT r.id, r.workspace_id, r.name, r.created_by, r.created_at,
             (SELECT COUNT(*) FROM room_members rm2 WHERE rm2.room_id = r.id) AS member_count
      FROM rooms r
      JOIN room_members rm ON rm.room_id = r.id
      WHERE r.workspace_id = ? AND rm.user_id = ?
      ORDER BY r.id DESC
    `)
    .all(wsId, uId);

  return rows.map((row) => ({
    id: row.id,
    workspaceId: row.workspace_id,
    name: row.name,
    createdBy: row.created_by,
    createdAt: row.created_at,
    memberCount: row.member_count,
  }));
}

function addMembers(workspaceId, roomId, userIds, invitedBy) {
  const wsId = Number(workspaceId);
  const rId = Number(roomId);
  const inviter = Number(invitedBy);
  const cleanIds = Array.from(
    new Set(
      (Array.isArray(userIds) ? userIds : [userIds])
        .map((id) => Number(id))
        .filter((id) => Number.isInteger(id) && id > 0)
    )
  );
  if (!Number.isInteger(rId) || rId <= 0 || cleanIds.length === 0) return [];

  const tx = db.transaction(() => {
    const findActiveUser = db.prepare(
      'SELECT id, first_name, last_name, username, color_key FROM users WHERE id = ? AND workspace_id = ? AND is_active = 1'
    );
    const insertMember = db.prepare(`
      INSERT OR IGNORE INTO room_members (room_id, user_id, invited_by)
      VALUES (?, ?, ?)
    `);

    const added = [];
    for (const uid of cleanIds) {
      const target = findActiveUser.get(uid, wsId);
      if (!target) continue;
      const res = insertMember.run(rId, target.id, inviter);
      if (res.changes > 0) {
        added.push({
          id: target.id,
          firstName: target.first_name,
          lastName: target.last_name,
          username: target.username,
          colorKey: target.color_key || 'a',
        });
      }
    }
    return added;
  });

  return tx();
}

module.exports = {
  createRoom,
  findById,
  isMember,
  getMembers,
  findRoomsForUser,
  addMembers,
};
