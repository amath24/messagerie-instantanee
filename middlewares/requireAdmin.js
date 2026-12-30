/**
 * Middleware exigeant un utilisateur authentifié avec le rôle administrateur.
 * @file middlewares/requireAdmin.js
 * @security À placer systématiquement après requireAuth.
 */
function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.redirect('/login');
  }

  if (req.user.role !== 'admin') {
    return res.status(403).render('errors/403', {
      title: 'Accès refusé',
      isPreviewMode: false,
      currentUser: req.user,
      message: 'Cette section est réservée aux administrateurs.',
    });
  }

  return next();
}

module.exports = requireAdmin;
