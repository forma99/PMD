// src/config/countries.js

export const WEST_AFRICA_COUNTRIES = [
  {
    id: 'BF',
    name: 'Burkina Faso',
    flag: '🇧🇫',
    code: '+226',
    placeholder: '70 12 34 56',
    minLength: 8,
    maxLength: 8,
  },
  {
    id: 'CI',
    name: 'Côte d\'Ivoire',
    flag: '🇨🇮',
    code: '+225',
    placeholder: '07 12 34 56 78',
    minLength: 10,
    maxLength: 10,
  },
  {
    id: 'SN',
    name: 'Sénégal',
    flag: '🇸🇳',
    code: '+221',
    placeholder: '77 123 45 67',
    minLength: 9,
    maxLength: 9,
  },
  {
    id: 'ML',
    name: 'Mali',
    flag: '🇲🇱',
    code: '+223',
    placeholder: '70 12 34 56',
    minLength: 8,
    maxLength: 8,
  },
  {
    id: 'NE',
    name: 'Niger',
    flag: '🇳🇪',
    code: '+227',
    placeholder: '90 12 34 56',
    minLength: 8,
    maxLength: 8,
  },
  {
    id: 'BJ',
    name: 'Bénin',
    flag: '🇧🇯',
    code: '+229',
    placeholder: '97 12 34 56',
    minLength: 8,
    maxLength: 8,
  },
  {
    id: 'TG',
    name: 'Togo',
    flag: '🇹🇬',
    code: '+228',
    placeholder: '90 12 34 56',
    minLength: 8,
    maxLength: 8,
  },
  {
    id: 'GH',
    name: 'Ghana',
    flag: '🇬🇭',
    code: '+233',
    placeholder: '24 123 4567',
    minLength: 9,
    maxLength: 9,
  },
  {
    id: 'NG',
    name: 'Nigeria',
    flag: '🇳🇬',
    code: '+234',
    placeholder: '802 123 4567',
    minLength: 10,
    maxLength: 10,
  },
  {
    id: 'GN',
    name: 'Guinée',
    flag: '🇬🇳',
    code: '+224',
    placeholder: '622 12 34 56',
    minLength: 9,
    maxLength: 9,
  },
  {
    id: 'GW',
    name: 'Guinée-Bissau',
    flag: '🇬🇼',
    code: '+245',
    placeholder: '955 12 34',
    minLength: 7,
    maxLength: 7,
  },
  {
    id: 'SL',
    name: 'Sierra Leone',
    flag: '🇸🇱',
    code: '+232',
    placeholder: '76 123 456',
    minLength: 8,
    maxLength: 8,
  },
  {
    id: 'LR',
    name: 'Liberia',
    flag: '🇱🇷',
    code: '+231',
    placeholder: '77 012 345',
    minLength: 8,
    maxLength: 8,
  },
  {
    id: 'GM',
    name: 'Gambie',
    flag: '🇬🇲',
    code: '+220',
    placeholder: '701 2345',
    minLength: 7,
    maxLength: 7,
  },
  {
    id: 'MR',
    name: 'Mauritanie',
    flag: '🇲🇷',
    code: '+222',
    placeholder: '22 12 34 56',
    minLength: 8,
    maxLength: 8,
  },
];

// Pays par défaut (Burkina Faso)
export const DEFAULT_COUNTRY = WEST_AFRICA_COUNTRIES[0];

// Fonction pour formater le numéro selon le pays
export const formatPhoneNumber = (number, countryCode) => {
  // Nettoyer le numéro
  let cleaned = number.replace(/\D/g, '');
  
  // Enlever le 0 initial si présent
  if (cleaned.startsWith('0')) {
    cleaned = cleaned.substring(1);
  }
  
  // Enlever l'indicatif pays s'il est déjà présent
  const codeWithoutPlus = countryCode.replace('+', '');
  if (cleaned.startsWith(codeWithoutPlus)) {
    cleaned = cleaned.substring(codeWithoutPlus.length);
  }
  
  // Retourner le numéro avec l'indicatif
  return countryCode + cleaned;
};

// Fonction pour valider un numéro
export const isValidPhoneNumber = (number, country) => {
  const cleaned = number.replace(/\D/g, '');
  return cleaned.length >= country.minLength && cleaned.length <= country.maxLength;
};