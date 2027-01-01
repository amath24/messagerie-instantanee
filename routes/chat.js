/**
 * Routes de la messagerie : discussion générale, lien d'invitation et messages privés.
 * @file routes/chat.js
 */
const express = require('express');
const requireAuth = require('../middlewares/requireAuth');
const requireAdmin = require('../middlewares/requireAdmin');
const chatController = require('../controllers/chatController');

const router = express.Router();

router.use(requireAuth);

router.get('/chat', chatController.showGeneralChat);
router.post('/chat/messages', chatController.postGeneralMessage);
router.post('/chat/invite/regenerate', requireAdmin, chatController.regenerateInviteLink);

router.get('/messages', chatController.showMessagesHome);
router.get('/messages/:userId', chatController.showPrivateConversation);
router.post('/messages/:userId', chatController.postPrivateMessage);

module.exports = router;
