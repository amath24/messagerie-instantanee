/**
 * Routes d'administration des utilisateurs (protégées par requireAuth + requireAdmin).
 * @file routes/admin.js
 */
const express = require('express');
const requireAuth = require('../middlewares/requireAuth');
const requireAdmin = require('../middlewares/requireAdmin');
const adminController = require('../controllers/adminController');

const router = express.Router();

router.use(requireAuth, requireAdmin);

router.get('/users', adminController.listUsers);
router.post('/users', adminController.createUser);
router.post('/users/:id/edit', adminController.editUser);
router.post('/users/:id/toggle', adminController.toggleUser);
router.post('/users/:id/delete', adminController.deleteUser);

module.exports = router;
