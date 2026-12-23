require('dotenv').config();

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const authRoutes = require('./routes/auth');
const chatRoutes = require('./routes/chat');
const adminRoutes = require('./routes/admin');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Moteur de vues EJS
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

// Middlewares de parsing et fichiers statiques
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// TODO: brancher config/session.js et partager la session avec io.engine.use(...)

// Page d'accueil
app.get('/', (req, res) => {
  res.render('index', { title: 'Accueil', isPreviewMode: true });
});

// Routes applicatives (actuellement en mode prévisualisation UI)
app.use('/', authRoutes);
app.use('/', chatRoutes);
app.use('/admin', adminRoutes);

// Gestion d'erreur 404 (compatible Express 5)
app.use((req, res) => {
  res.status(404).render('errors/404', { title: 'Page introuvable', isPreviewMode: true });
});

// Gestion d'erreur serveur 500
app.use((err, req, res, next) => {
  console.error('[HTTP Error]', err);
  if (res.headersSent) return next(err);
  res.status(500).render('errors/500', {
    title: 'Erreur serveur',
    isPreviewMode: true,
    message: process.env.NODE_ENV === 'production' ? null : err.message,
  });
});

// TODO: brancher sockets/index.js une fois la session partagée configurée

const PORT = process.env.PORT || 3000;

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`Serveur démarré sur http://localhost:${PORT}`);
  });
}

module.exports = { app, server, io };
