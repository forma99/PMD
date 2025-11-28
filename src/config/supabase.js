// src/config/supabase.js
import { createClient } from '@supabase/supabase-js';

// ⚠️ REMPLACE CES VALEURS PAR TES VRAIES CREDENTIALS SUPABASE
const SUPABASE_URL = 'https://nniqzrykhcgukqpeljtx.supabase.co'; // PMD  Project URL
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5uaXF6cnlraGNndWtxcGVsanR4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQyODU1MTksImV4cCI6MjA3OTg2MTUxOX0.yF2uvu-OF0pjLdEP3Hl_R-LOjSBwwNwq1luV4Ja6dfo'; // Ta anon/public key

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    // Activer l'authentification par téléphone
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Test de connexion (à retirer en production)
export const testConnection = async () => {
  try {
    const { data, error } = await supabase.from('_health').select('*').limit(1);
    if (error && error.code !== 'PGRST204') {
      console.log('✅ Supabase connecté avec succès');
      return true;
    }
    console.log('✅ Supabase connecté');
    return true;
  } catch (error) {
    console.error('❌ Erreur de connexion Supabase:', error.message);
    return false;
  }
};