/**
 * Contrôleur d'authentification, inscription en espace privé et lien d'invitation.
 * @file controllers/authController.js
 */
const bcrypt = require('bcryptjs');
const userModel = require('../models/userModel');
const messageModel = require('../models/messageModel');
const workspaceModel = require('../models/workspaceModel');

const BCRYPT_ROUNDS = 10;
const INVALID_CREDENTIALS_MSG = 'Identifiant ou mot de passe incorrect.';

function showLogin(req, res) {
  if (req.session && req.session.userId) {
    const existing = userModel.findById(req.session.userId);
    if (existing && existing.isActive) {
      return res.redirect('/chat');
    }
  }

  return res.render('login', {
    title: 'Connexion',
    isPreviewMode: false,
    error: typeof req.query.error === 'string' ? req.query.error : null,
    notice: typeof req.query.notice === 'string' ? req.query.notice : null,
    formUsername: '',
  });
}

async function login(req, res, next) {
  try {
    const username = typeof req.body.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!username || !password) {
      return res.status(400).render('login', {
        title: 'Connexion',
        isPreviewMode: false,
        error: INVALID_CREDENTIALS_MSG,
        notice: null,
        formUsername: username,
      });
    }

    const user = userModel.findByUsernameWithPassword(username);
    if (!user) {
      return res.status(401).render('login', {
        title: 'Connexion',
        isPreviewMode: false,
        error: INVALID_CREDENTIALS_MSG,
        notice: null,
        formUsername: username,
      });
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return res.status(401).render('login', {
        title: 'Connexion',
        isPreviewMode: false,
        error: INVALID_CREDENTIALS_MSG,
        notice: null,
        formUsername: username,
      });
    }

    if (!user.isActive) {
      return res.status(403).render('login', {
        title: 'Connexion',
        isPreviewMode: false,
        error: 'Ce compte a été désactivé. Contactez un administrateur.',
        notice: null,
        formUsername: username,
      });
    }

    return req.session.regenerate((regenErr) => {
      if (regenErr) return next(regenErr);
      req.session.userId = user.id;
      return req.session.save((saveErr) => {
        if (saveErr) return next(saveErr);
        return res.redirect('/chat');
      });
    });
  } catch (err) {
    return next(err);
  }
}

function showRegister(req, res) {
  if (req.session && req.session.userId) {
    const existing = userModel.findById(req.session.userId);
    if (existing && existing.isActive) {
      return res.redirect('/chat');
    }
  }

  return res.render('register', {
    title: 'Créer un espace privé',
    isPreviewMode: false,
    error: null,
    invitedWorkspace: null,
    inviteToken: '',
    formValues: { firstName: '', lastName: '', username: '', email: '', workspaceName: '' },
  });
}

function showInvite(req, res) {
  const token = typeof req.params.token === 'string' ? req.params.token.trim() : '';
  const workspace = workspaceModel.findByInviteToken(token);

  if (!workspace) {
    return res.status(404).render('errors/404', {
      title: "Lien d'invitation invalide",
      isPreviewMode: false,
    });
  }

  if (req.session && req.session.userId) {
    const existing = userModel.findById(req.session.userId);
    if (existing && existing.isActive) {
      if (existing.workspaceId === workspace.id) {
        return res.redirect('/chat');
      }
      return res.status(403).render('errors/403', {
        title: 'Autre espace actif',
        isPreviewMode: false,
        currentUser: existing,
        message: `Vous êtes actuellement connecté à un autre espace. Déconnectez-vous d'abord pour rejoindre « ${workspace.name} » via ce lien d'invitation.`,
      });
    }
  }

  return res.render('register', {
    title: `Rejoindre ${workspace.name}`,
    isPreviewMode: false,
    error: null,
    invitedWorkspace: workspace,
    inviteToken: workspace.inviteToken,
    formValues: { firstName: '', lastName: '', username: '', email: '', workspaceName: '' },
  });
}

async function register(req, res, next) {
  const firstName = typeof req.body.firstName === 'string' ? req.body.firstName.trim() : '';
  const lastName = typeof req.body.lastName === 'string' ? req.body.lastName.trim() : '';
  const username = typeof req.body.username === 'string' ? req.body.username.trim() : '';
  const emailRaw = typeof req.body.email === 'string' ? req.body.email.trim() : '';
  const workspaceNameRaw = typeof req.body.workspaceName === 'string' ? req.body.workspaceName.trim() : '';
  const inviteToken = typeof req.body.inviteToken === 'string' ? req.body.inviteToken.trim() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const confirmPassword = typeof req.body.confirmPassword === 'string' ? req.body.confirmPassword : '';
  const formValues = { firstName, lastName, username, email: emailRaw, workspaceName: workspaceNameRaw };

  const invitedWorkspace = inviteToken ? workspaceModel.findByInviteToken(inviteToken) : null;

  const renderError = (status, message) =>
    res.status(status).render('register', {
      title: invitedWorkspace ? `Rejoindre ${invitedWorkspace.name}` : 'Créer un espace privé',
      isPreviewMode: false,
      error: message,
      invitedWorkspace,
      inviteToken: invitedWorkspace ? invitedWorkspace.inviteToken : '',
      formValues,
    });

  try {
    if (inviteToken && !invitedWorkspace) {
      return renderError(400, "Ce lien d'invitation n'est plus valide.");
    }

    if (!firstName || !lastName || username.length < 3) {
      return renderError(400, 'Prénom, nom et identifiant (3 caractères min.) sont obligatoires.');
    }

    if (password.length < 6) {
      return renderError(400, 'Le mot de passe doit contenir au moins 6 caractères.');
    }

    if (password !== confirmPassword) {
      return renderError(400, 'Les deux mots de passe ne correspondent pas.');
    }

    if (userModel.findByUsername(username)) {
      return renderError(409, `L'identifiant "${username}" est déjà utilisé.`);
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    let created;

    if (invitedWorkspace) {
      // Rejoint uniquement l'espace de l'invitant en tant que membre
      created = userModel.createUser({
        workspaceId: invitedWorkspace.id,
        firstName,
        lastName,
        username,
        email: emailRaw || null,
        passwordHash,
        role: 'member',
      });

      const systemMsg = messageModel.createSystemMessage(
        invitedWorkspace.id,
        `${created.firstName} ${created.lastName} a rejoint la discussion générale via un lien d'invitation.`
      );
      const realtime = req.app.get('realtime');
      if (realtime) realtime.emitSystemMessage(invitedWorkspace.id, systemMsg);
    } else {
      // Crée un espace privé totalement isolé dont l'utilisateur est l'administrateur
      const wsName = workspaceNameRaw || `Espace de ${firstName} ${lastName}`;
      const workspace = workspaceModel.createWorkspace(wsName);

      created = userModel.createUser({
        workspaceId: workspace.id,
        firstName,
        lastName,
        username,
        email: emailRaw || null,
        passwordHash,
        role: 'admin',
        colorKey: 'group',
      });

      workspaceModel.setOwner(workspace.id, created.id);
      messageModel.createSystemMessage(
        workspace.id,
        `Bienvenue dans votre espace privé « ${workspace.name} ». Vous êtes administrateur : invitez d'autres personnes via le lien d'invitation ou l'espace Administration.`
      );
    }

    return req.session.regenerate((regenErr) => {
      if (regenErr) return next(regenErr);
      req.session.userId = created.id;
      return req.session.save((saveErr) => {
        if (saveErr) return next(saveErr);
        return res.redirect('/chat');
      });
    });
  } catch (err) {
    if (err && err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return renderError(409, 'Cet identifiant ou cette adresse e-mail est déjà utilisé.');
    }
    return next(err);
  }
}

function logout(req, res, next) {
  if (!req.session) {
    res.clearCookie('waxtaan.sid');
    return res.redirect('/login?notice=Vous+%C3%AAtes+d%C3%A9connect%C3%A9.');
  }

  return req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('waxtaan.sid');
    return res.redirect('/login?notice=Vous+%C3%AAtes+d%C3%A9connect%C3%A9.');
  });
}

function showProfile(req, res) {
  return res.render('profile', {
    title: 'Mon profil',
    isPreviewMode: false,
    currentUser: req.user,
    flashSuccess: typeof req.query.success === 'string' ? req.query.success : null,
    flashError: typeof req.query.error === 'string' ? req.query.error : null,
  });
}

async function updatePassword(req, res, next) {
  try {
    const currentPassword = typeof req.body.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';
    const confirmPassword = typeof req.body.confirmPassword === 'string' ? req.body.confirmPassword : '';

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.redirect('/profile?error=Tous+les+champs+sont+obligatoires.');
    }

    if (newPassword.length < 8) {
      return res.redirect('/profile?error=Le+nouveau+mot+de+passe+doit+contenir+au+moins+8+caract%C3%A8res.');
    }

    if (newPassword !== confirmPassword) {
      return res.redirect('/profile?error=Les+deux+mots+de+passe+ne+correspondent+pas.');
    }

    const user = userModel.findByIdWithPassword(req.user.id);
    if (!user) {
      return res.redirect('/login');
    }

    const match = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!match) {
      return res.redirect('/profile?error=Le+mot+de+passe+actuel+est+incorrect.');
    }

    const newHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    userModel.updatePassword(req.user.id, newHash);

    return res.redirect('/profile?success=Mot+de+passe+mis+%C3%A0+jour+avec+succ%C3%A8s.');
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  showLogin,
  login,
  showRegister,
  showInvite,
  register,
  logout,
  showProfile,
  updatePassword,
};
