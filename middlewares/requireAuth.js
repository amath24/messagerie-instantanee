/**
 * Middleware exigeant un utilisateur authentifié et actif.
 * @file middlewares/requireAuth.js
 * @security Recharge le compte en base à chaque requête pour révoquer immédiatement
 *           un compte désactivé ou supprimé.
 */
const userModel = require('../models/userModel');

function destroyAndRedirect(req, res, query = '') {
  const clearAndGo = () => {
    res.clearCookie('fildirect.sid');
    res.redirect(`/login${query}`);
  };

  if (req.session) {
    req.session.destroy(clearAndGo);
  } else {
    clearAndGo();
  }
}

function requireAuth(req, res, next) {
  const userId = req.session && req.session.userId;
  if (!userId) {
    return res.redirect('/login');
  }

  const user = userModel.findById(userId);
  if (!user) {
    return destroyAndRedirect(req, res, '?notice=Votre+session+a+expir%C3%A9.');
  }

  if (!user.isActive) {
    return destroyAndRedirect(
      req,
      res,
      '?error=Votre+compte+a+%C3%A9t%C3%A9+d%C3%A9sactiv%C3%A9.+Contactez+un+administrateur.'
    );
  }

  req.user = user;
  res.locals.currentUser = user;
  return next();
}

module.exports = requireAuth;
