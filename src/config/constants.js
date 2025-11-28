// src/config/constants.js

// Couleurs de l'application
export const COLORS = {
  primary: '#FF6B6B',
  primaryLight: '#FF8E8E',
  secondary: '#4CAF50',
  accent: '#FF9800',
  
  background: '#F5F5F5',
  white: '#FFFFFF',
  black: '#000000',
  
  text: '#333333',
  textSecondary: '#666666',
  textLight: '#999999',
  
  border: '#EEEEEE',
  borderDark: '#DDDDDD',
  
  success: '#4CAF50',
  error: '#F44336',
  warning: '#FF9800',
  info: '#2196F3',
  
  // Couleurs spécifiques
  chatBubbleMine: '#FF6B6B',
  chatBubbleOther: '#E0E0E0',
  statusOnline: '#4CAF50',
  statusOffline: '#999999',
};

// Tarification
export const PRICING = {
  UNLOCK_PRICE: 2000, // Prix d'un déblocage en FCFA
  CREDIT_PRICE: 2000, // Prix d'1 crédit en FCFA
  EARLY_PHONE_UNLOCK: 1000, // Déblocage anticipé du numéro
  
  // Packs de crédits
  PACKS: {
    STARTER: {
      id: 'starter',
      credits: 3,
      bonus: 0,
      price: 5000,
      name: 'Pack Découverte',
    },
    POPULAR: {
      id: 'popular',
      credits: 10,
      bonus: 2,
      price: 15000,
      name: 'Pack Populaire',
      savings: '10%',
      badge: 'POPULAIRE',
    },
    PREMIUM: {
      id: 'premium',
      credits: 25,
      bonus: 5,
      price: 35000,
      name: 'Pack Premium',
      savings: '16%',
    },
  },
};

// Villes disponibles
export const LOCATIONS = [
  'Bobo-Dioulasso',
  'Ouagadougou',
  'Koudougou',
  'Ouahigouya',
  'Banfora',
  'Dédougou',
  'Fada N\'Gourma',
  'Kaya',
  'Tenkodogo',
];

// Validation
export const VALIDATION = {
  MIN_AGE: 18,
  MAX_AGE: 60,
  MIN_PHONE_LENGTH: 8,
  MAX_PHONE_LENGTH: 12,
  OTP_LENGTH: 6,
  MIN_BIO_LENGTH: 10,
  MAX_BIO_LENGTH: 500,
  MAX_PHOTOS: 5,
};

// Configuration chat
export const CHAT = {
  MESSAGES_PER_PAGE: 20,
  PHONE_REVEAL_THRESHOLD: 5, // Nombre de messages avant révélation
  PROXY_EXPIRATION_HOURS: 48, // Durée de validité du numéro proxy
  MAX_MESSAGE_LENGTH: 500,
};

// Messages de l'application
export const MESSAGES = {
  ERROR: {
    NETWORK: 'Erreur de connexion. Vérifiez votre connexion internet.',
    UNKNOWN: 'Une erreur est survenue. Réessayez.',
    INSUFFICIENT_CREDITS: 'Crédits insuffisants. Achetez un pack pour continuer.',
    PAYMENT_FAILED: 'Le paiement a échoué. Réessayez.',
  },
  SUCCESS: {
    PROFILE_UNLOCKED: 'Profil débloqué ! Vous pouvez maintenant discuter.',
    PAYMENT_SUCCESS: 'Paiement réussi !',
    MESSAGE_SENT: 'Message envoyé',
  },
};

// Configuration API
export const API = {
  // CinetPay (à configurer)
  CINETPAY_API_KEY: 'VOTRE_CLE_API',
  CINETPAY_SITE_ID: 'VOTRE_SITE_ID',
  CINETPAY_BASE_URL: 'https://api-checkout.cinetpay.com/v2',
};

// Informations de l'app
export const APP_INFO = {
  NAME: 'Piment Doux',
  VERSION: '1.0.0',
  SUPPORT_EMAIL: 'support@pimentdoux.app',
  SUPPORT_PHONE: '+226XXXXXXXX',
  WEBSITE: 'https://pimentdoux.app',
};