/**
 * Routes des discussions de groupe et invitations (protégées par requireAuth).
 * @file routes/rooms.js
 */
const express = require('express');
const requireAuth = require('../middlewares/requireAuth');
const roomController = require('../controllers/roomController');

const router = express.Router();

router.use(requireAuth);

router.post('/rooms', roomController.createRoom);
router.get('/rooms/:roomId', roomController.showRoom);
router.post('/rooms/:roomId/messages', roomController.postRoomMessage);
router.post('/rooms/:roomId/invite', roomController.inviteMembers);

module.exports = router;
