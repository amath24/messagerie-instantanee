/**
 * Routes d'authentification et de profil (branchées sur SQLite + express-session + bcryptjs).
 * @file routes/auth.js
 */
const express = require('express');
const requireAuth = require('../middlewares/requireAuth');
const authController = require('../controllers/authController');

const router = express.Router();

router.get('/login', authController.showLogin);
router.post('/login', authController.login);
router.post('/logout', authController.logout);

router.get('/profile', requireAuth, authController.showProfile);
router.post('/profile/password', requireAuth, authController.updatePassword);

module.exports = router;
