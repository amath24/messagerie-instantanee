/**
 * Routes d'authentification, inscription en espace privé et invitations.
 * @file routes/auth.js
 */
const express = require('express');
const requireAuth = require('../middlewares/requireAuth');
const authController = require('../controllers/authController');

const router = express.Router();

router.get('/login', authController.showLogin);
router.post('/login', authController.login);
router.get('/register', authController.showRegister);
router.post('/register', authController.register);
router.get('/invite/:token', authController.showInvite);
router.post('/logout', authController.logout);

router.get('/profile', requireAuth, authController.showProfile);
router.post('/profile/password', requireAuth, authController.updatePassword);

module.exports = router;
