/**
 * Routes de la messagerie : discussion générale et messages privés (protégées par requireAuth).
 * @file routes/chat.js
 */
const express = require('express');
const requireAuth = require('../middlewares/requireAuth');
const chatController = require('../controllers/chatController');

const router = express.Router();

router.use(requireAuth);

router.get('/chat', chatController.showGeneralChat);
router.post('/chat/messages', chatController.postGeneralMessage);

router.get('/messages', chatController.showMessagesHome);
router.get('/messages/:userId', chatController.showPrivateConversation);
router.post('/messages/:userId', chatController.postPrivateMessage);

module.exports = router;
