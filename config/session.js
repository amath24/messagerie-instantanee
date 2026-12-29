/**
 * Configuration du middleware express-session (partageable avec Socket.IO).
 * @file config/session.js
 * @security Cookie HttpOnly + SameSite=lax. Secret obligatoire en production.
 */
const session = require('express-session');

const isProduction = process.env.NODE_ENV === 'production';
const secret = process.env.SESSION_SECRET;

if (!secret || (isProduction && secret === 'change_me')) {
  throw new Error(
    'SESSION_SECRET manquant ou non sécurisé. Définissez une valeur forte dans .env.'
  );
}

const sessionMiddleware = session({
  name: 'fildirect.sid',
  secret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction,
    maxAge: 1000 * 60 * 60 * 8, // 8 heures
  },
});

module.exports = sessionMiddleware;
