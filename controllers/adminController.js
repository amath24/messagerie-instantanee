/**
 * Contrôleur d'administration des utilisateurs (CRUD, activation/désactivation,
 * notification système automatique dans #général à l'ajout d'un membre).
 * @file controllers/adminController.js
 * @security Toutes les routes sont protégées par requireAuth + requireAdmin.
 */
const bcrypt = require('bcryptjs');
const userModel = require('../models/userModel');
const messageModel = require('../models/messageModel');

const BCRYPT_ROUNDS = 10;
const ALLOWED_ROLES = new Set(['admin', 'member']);

function redirectWith(res, key, msg) {
  return res.redirect(`/admin/users?${key}=${encodeURIComponent(msg)}`);
}

function listUsers(req, res) {
  const realtime = req.app.get('realtime');
  const onlineSet = new Set(realtime ? realtime.getOnlineUserIds() : []);
  const users = userModel.findAll().map((u) => ({
    ...u,
    isOnline: onlineSet.has(u.id) && u.isActive,
  }));

  return res.render('admin/users', {
    title: 'Administration',
    isPreviewMode: false,
    currentUser: req.user,
    users,
    flashSuccess: typeof req.query.success === 'string' ? req.query.success : null,
    flashError: typeof req.query.error === 'string' ? req.query.error : null,
  });
}

async function createUser(req, res, next) {
  try {
    const firstName = typeof req.body.firstName === 'string' ? req.body.firstName.trim() : '';
    const lastName = typeof req.body.lastName === 'string' ? req.body.lastName.trim() : '';
    const username = typeof req.body.username === 'string' ? req.body.username.trim() : '';
    const emailRaw = typeof req.body.email === 'string' ? req.body.email.trim() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const role = ALLOWED_ROLES.has(req.body.role) ? req.body.role : 'member';

    if (!firstName || !lastName || username.length < 3 || password.length < 6) {
      return redirectWith(
        res,
        'error',
        'Champs invalides (identifiant 3+ car., mot de passe 6+ car.).'
      );
    }

    if (userModel.findByUsername(username)) {
      return redirectWith(res, 'error', `L'identifiant "${username}" est déjà utilisé.`);
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const created = userModel.createUser({
      firstName,
      lastName,
      username,
      email: emailRaw || null,
      passwordHash,
      role,
    });

    // Notification système automatique dans la discussion générale (exigence clé du sujet)
    const noticeText = `L'administrateur vient d'ajouter ${created.firstName} ${created.lastName} à la plateforme. Bienvenue à lui !`;
    const systemMsg = messageModel.createSystemMessage(noticeText);

    const realtime = req.app.get('realtime');
    if (realtime) realtime.emitSystemMessage(systemMsg);

    return redirectWith(
      res,
      'success',
      `${created.firstName} ${created.lastName} a été ajouté et annoncé dans la discussion générale.`
    );
  } catch (err) {
    if (err && err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return redirectWith(res, 'error', 'Identifiant ou adresse e-mail déjà utilisé.');
    }
    return next(err);
  }
}

async function editUser(req, res, next) {
  try {
    const targetId = Number(req.params.id);
    const existing = userModel.findById(targetId);
    if (!existing) {
      return redirectWith(res, 'error', 'Utilisateur introuvable.');
    }

    const firstName = typeof req.body.firstName === 'string' ? req.body.firstName.trim() : '';
    const lastName = typeof req.body.lastName === 'string' ? req.body.lastName.trim() : '';
    const username = typeof req.body.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    let role = ALLOWED_ROLES.has(req.body.role) ? req.body.role : existing.role;

    if (!firstName || !lastName || username.length < 3) {
      return redirectWith(res, 'error', 'Champs invalides (identifiant 3+ caractères).');
    }

    // Empêcher l'admin de se retirer lui-même ses droits administrateur
    if (existing.id === req.user.id && role !== 'admin') {
      role = 'admin';
    }

    const duplicate = userModel.findByUsername(username);
    if (duplicate && duplicate.id !== existing.id) {
      return redirectWith(res, 'error', `L'identifiant "${username}" est déjà utilisé.`);
    }

    let passwordHash = null;
    if (password !== '') {
      if (password.length < 6) {
        return redirectWith(res, 'error', 'Le nouveau mot de passe doit contenir au moins 6 caractères.');
      }
      passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    }

    userModel.updateUser(existing.id, {
      firstName,
      lastName,
      username,
      email: existing.email,
      role,
      passwordHash,
    });

    return redirectWith(res, 'success', `Le compte de ${firstName} ${lastName} a été mis à jour.`);
  } catch (err) {
    if (err && err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return redirectWith(res, 'error', 'Identifiant ou adresse e-mail déjà utilisé.');
    }
    return next(err);
  }
}

function toggleUser(req, res) {
  const targetId = Number(req.params.id);
  const existing = userModel.findById(targetId);
  if (!existing) {
    return redirectWith(res, 'error', 'Utilisateur introuvable.');
  }

  if (existing.id === req.user.id) {
    return redirectWith(res, 'error', 'Vous ne pouvez pas désactiver votre propre compte.');
  }

  const updated = userModel.toggleActive(existing.id);

  // Couper immédiatement les sockets actives si le compte vient d'être désactivé
  if (updated && !updated.isActive) {
    const realtime = req.app.get('realtime');
    if (realtime) realtime.disconnectUserSockets(updated.id);
  }

  const label = updated.isActive ? 'réactivé' : 'désactivé';
  return redirectWith(res, 'success', `Le compte de ${updated.firstName} ${updated.lastName} a été ${label}.`);
}

function deleteUser(req, res) {
  const targetId = Number(req.params.id);
  const existing = userModel.findById(targetId);
  if (!existing) {
    return redirectWith(res, 'error', 'Utilisateur introuvable.');
  }

  if (existing.id === req.user.id) {
    return redirectWith(res, 'error', 'Vous ne pouvez pas supprimer votre propre compte.');
  }

  const realtime = req.app.get('realtime');
  if (realtime) realtime.disconnectUserSockets(existing.id);

  userModel.deleteUser(existing.id);
  return redirectWith(res, 'success', `Le compte de ${existing.firstName} ${existing.lastName} a été supprimé.`);
}

module.exports = {
  listUsers,
  createUser,
  editUser,
  toggleUser,
  deleteUser,
};
