require('dotenv').config();

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const sessionMiddleware = require('./config/session');
const initSockets = require('./sockets');
const authRoutes = require('./routes/auth');
const chatRoutes = require('./routes/chat');
const roomRoutes = require('./routes/rooms');
const adminRoutes = require('./routes/admin');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Nécessaire derrière un reverse proxy HTTPS (Render, Railway, Fly) pour cookie.secure
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// Moteur de vues EJS
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

// Middlewares de parsing et fichiers statiques
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Session partagée Express + Socket.IO
app.use(sessionMiddleware);
io.engine.use(sessionMiddleware);

// Temps réel Socket.IO (accessible depuis les contrôleurs via req.app.get('realtime'))
const realtime = initSockets(io);
app.set('realtime', realtime);

app.use((req, res, next) => {
  res.locals.currentUser = null;
  next();
});

// Vérification de santé pour l'hébergeur (Render)
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Page d'accueil
app.get('/', (req, res) => {
  res.render('index', { title: 'Accueil', isPreviewMode: false });
});

// Routes applicatives
app.use('/', authRoutes);
app.use('/', chatRoutes);
app.use('/', roomRoutes);
app.use('/admin', adminRoutes);

// Gestion d'erreur 404 (compatible Express 5)
app.use((req, res) => {
  res.status(404).render('errors/404', { title: 'Page introuvable', isPreviewMode: false });
});

// Gestion d'erreur serveur 500
app.use((err, req, res, next) => {
  console.error('[HTTP Error]', err);
  if (res.headersSent) return next(err);
  res.status(500).render('errors/500', {
    title: 'Erreur serveur',
    isPreviewMode: false,
    message: process.env.NODE_ENV === 'production' ? null : err.message,
  });
});

const PORT = process.env.PORT || 3000;

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`Serveur démarré sur http://localhost:${PORT}`);
  });
}

module.exports = { app, server, io, realtime };
