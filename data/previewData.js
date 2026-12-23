/**
 * Données fictives UNIQUEMENT pour la prévisualisation des vues EJS FilDirect.
 * TODO: supprimer ce fichier dès que config/db.js, models/ et controllers/ sont branchés.
 */

const currentUser = {
  id: 1,
  firstName: 'Amath Alain',
  lastName: 'Seck',
  username: 'a.seck',
  role: 'admin',
  isActive: true,
  isOnline: true,
  colorKey: 'group',
};

const users = [
  currentUser,
  {
    id: 2,
    firstName: 'Mamadou',
    lastName: 'Diop',
    username: 'm.diop',
    role: 'member',
    isActive: true,
    isOnline: true,
    colorKey: 'a',
    lastMessageTime: '14:18',
    lastMessagePreview: 'On se voit à la réunion de 15h ?',
  },
  {
    id: 3,
    firstName: 'Claire',
    lastName: 'Moreau',
    username: 'c.moreau',
    role: 'member',
    isActive: true,
    isOnline: true,
    colorKey: 'b',
    lastMessageTime: '13:45',
    lastMessagePreview: "J'ai envoyé le compte rendu.",
  },
  {
    id: 4,
    firstName: 'Lucas',
    lastName: 'Petit',
    username: 'l.petit',
    role: 'member',
    isActive: true,
    isOnline: false,
    colorKey: 'c',
    lastMessageTime: '11:20',
    lastMessagePreview: "D'accord, je regarde ça demain.",
  },
  {
    id: 5,
    firstName: 'Nadia',
    lastName: 'Mansour',
    username: 'n.mansour',
    role: 'member',
    isActive: true,
    isOnline: true,
    colorKey: 'd',
    lastMessageTime: 'Hier',
    lastMessagePreview: 'Parfait, merci beaucoup !',
  },
  {
    id: 6,
    firstName: 'Thomas',
    lastName: 'Bernard',
    username: 't.bernard',
    role: 'member',
    isActive: false,
    isOnline: false,
    colorKey: 'e',
    lastMessageTime: 'Hier',
    lastMessagePreview: 'Bien reçu.',
  },
];

const generalSummary = {
  preview: "Mamadou Diop : Merci à toute l'équipe !",
  time: '14:32',
};

const generalMessages = [
  {
    id: 101,
    type: 'system',
    content: "L'administrateur vient d'ajouter Mamadou Diop à la plateforme. Bienvenue à lui !",
  },
  {
    id: 102,
    type: 'user',
    senderId: 3,
    senderName: 'Claire Moreau',
    senderColorKey: 'b',
    content: "Bonjour à tous ! Bienvenue Mamadou dans l'équipe.",
    timeLabel: '23/12/2026 14:10',
  },
  {
    id: 103,
    type: 'user',
    senderId: 1,
    senderName: 'Amath Alain Seck',
    senderColorKey: 'group',
    content: "Bienvenue Mamadou ! N'hésite pas si tu as des questions pour démarrer.",
    timeLabel: '23/12/2026 14:15',
  },
  {
    id: 104,
    type: 'user',
    senderId: 2,
    senderName: 'Mamadou Diop',
    senderColorKey: 'a',
    content: "Merci à toute l'équipe ! Ravi de vous rejoindre.",
    timeLabel: '23/12/2026 14:32',
  },
];

const privateMessagesByUser = {
  2: [
    {
      id: 201,
      type: 'user',
      senderId: 1,
      recipientId: 2,
      content: 'Bonjour Mamadou, ton accès fonctionne bien ?',
      timeLabel: '23/12/2026 14:12',
    },
    {
      id: 202,
      type: 'user',
      senderId: 2,
      recipientId: 1,
      content: 'Oui, tout est parfait ! On se voit à la réunion de 15h ?',
      timeLabel: '23/12/2026 14:18',
    },
  ],
  3: [
    {
      id: 301,
      type: 'user',
      senderId: 3,
      recipientId: 1,
      content: "J'ai envoyé le compte rendu.",
      timeLabel: '23/12/2026 13:45',
    },
    {
      id: 302,
      type: 'user',
      senderId: 1,
      recipientId: 3,
      content: 'Merci Claire, je le consulte juste après.',
      timeLabel: '23/12/2026 13:50',
    },
  ],
};

module.exports = {
  currentUser,
  users,
  generalSummary,
  generalMessages,
  privateMessagesByUser,
};
