/**
 * Routes d'authentification et de profil (mode prévisualisation UI).
 * TODO: brancher controllers/authController.js, bcryptjs et express-session.
 */
const express = require('express');
const preview = require('../data/previewData');

const router = express.Router();

router.get('/login', (req, res) => {
  res.render('login', {
    title: 'Connexion',
    isPreviewMode: true,
    error: req.query.error || null,
    notice: req.query.notice || null,
    formUsername: '',
  });
});

router.post('/login', (req, res) => {
  // TODO: valider les identifiants contre userModel + bcrypt.compare() + req.session.regenerate()
  res.redirect('/chat');
});

router.post('/logout', (req, res) => {
  // TODO: req.session.destroy() + suppression du cookie + déconnexion Socket.IO
  res.redirect('/login?notice=Vous+%C3%AAtes+d%C3%A9connect%C3%A9.');
});

router.get('/profile', (req, res) => {
  // TODO: protéger par middlewares/requireAuth.js
  res.render('profile', {
    title: 'Mon profil',
    isPreviewMode: true,
    currentUser: preview.currentUser,
  });
});

module.exports = router;
