/**
 * Contrôleur d'authentification et de profil utilisateur.
 * @file controllers/authController.js
 * @security Utilise bcryptjs, req.session.regenerate() (anti-fixation) et
 *           des messages d'erreur génériques pour éviter l'énumération des comptes.
 */
const bcrypt = require('bcryptjs');
const userModel = require('../models/userModel');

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

function logout(req, res, next) {
  if (!req.session) {
    res.clearCookie('fildirect.sid');
    return res.redirect('/login?notice=Vous+%C3%AAtes+d%C3%A9connect%C3%A9.');
  }

  return req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('fildirect.sid');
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
  logout,
  showProfile,
  updatePassword,
};
