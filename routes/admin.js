/**
 * Routes d'administration des utilisateurs (mode prévisualisation UI).
 * TODO: protéger par requireAuth + requireAdmin et brancher controllers/adminController.js.
 */
const express = require('express');
const preview = require('../data/previewData');

const router = express.Router();

router.get('/users', (req, res) => {
  res.render('admin/users', {
    title: 'Administration — Utilisateurs',
    isPreviewMode: true,
    currentUser: preview.currentUser,
    users: preview.users,
    flashSuccess: req.query.success || null,
    flashError: req.query.error || null,
  });
});

module.exports = router;
