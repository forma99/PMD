// src/screens/BuyCreditsScreen.js
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { supabase } from '../config/supabase';
import { COLORS } from '../config/constants';

const CREDIT_PACKS = [
  {
    id: 'starter',
    name: 'Pack Découverte',
    credits: 3,
    bonus: 0,
    price: 5000,
    pricePerCredit: 1667,
    badge: null,
  },
  {
    id: 'popular',
    name: 'Pack Populaire',
    credits: 10,
    bonus: 2,
    price: 15000,
    pricePerCredit: 1250,
    savings: '10%',
    badge: '🔥 POPULAIRE',
    recommended: true,
  },
  {
    id: 'premium',
    name: 'Pack Premium',
    credits: 25,
    bonus: 5,
    price: 35000,
    pricePerCredit: 1167,
    savings: '16%',
    badge: '⭐ MEILLEURE VALEUR',
  },
];

export default function BuyCreditsScreen({ navigation }) {
  const [currentCredits, setCurrentCredits] = useState(0);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    loadUserCredits();
  }, []);

  const loadUserCredits = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      setCurrentUser(user);

      if (user) {
        const { data } = await supabase
          .from('users')
          .select('credits')
          .eq('id', user.id)
          .single();

        setCurrentCredits(data?.credits || 0);
      }
    } catch (error) {
      console.error('Erreur chargement crédits:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePurchase = (pack) => {
    Alert.alert(
      `Acheter ${pack.name}`,
      `${pack.credits + pack.bonus} crédits pour ${pack.price.toLocaleString()} FCFA`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Continuer',
          onPress: () => {
            // Navigation vers l'écran de paiement
            navigation.navigate('Payment', {
              type: 'credits',
              pack: pack,
              onSuccess: async () => {
                // Ajouter les crédits après paiement réussi
                await addCredits(pack.credits + pack.bonus);
                Alert.alert(
                  'Achat réussi ! 🎉',
                  `${pack.credits + pack.bonus} crédits ont été ajoutés à votre compte`
                );
                navigation.goBack();
              },
            });
          },
        },
      ]
    );
  };

  const addCredits = async (amount) => {
    try {
      const newTotal = currentCredits + amount;
      
      const { error } = await supabase
        .from('users')
        .update({ credits: newTotal })
        .eq('id', currentUser.id);

      if (error) throw error;

      setCurrentCredits(newTotal);
      
      // Enregistrer la transaction
      await supabase.from('credit_transactions').insert({
        user_id: currentUser.id,
        amount: amount,
        type: 'credit',
        balance_after: newTotal,
        reason: 'Achat de pack de crédits',
      });

    } catch (error) {
      console.error('Erreur ajout crédits:', error);
    }
  };

  const renderPack = (pack) => {
    const totalCredits = pack.credits + pack.bonus;

    return (
      <TouchableOpacity
        key={pack.id}
        style={[
          styles.packCard,
          pack.recommended && styles.packCardRecommended,
        ]}
        onPress={() => handlePurchase(pack)}
        disabled={purchasing}
      >
        {/* Badge */}
        {pack.badge && (
          <View style={styles.packBadge}>
            <Text style={styles.packBadgeText}>{pack.badge}</Text>
          </View>
        )}

        {/* En-tête */}
        <View style={styles.packHeader}>
          <Text style={styles.packName}>{pack.name}</Text>
          {pack.savings && (
            <View style={styles.savingsBadge}>
              <Text style={styles.savingsText}>Économie {pack.savings}</Text>
            </View>
          )}
        </View>

        {/* Crédits */}
        <View style={styles.creditsContainer}>
          <Text style={styles.creditsAmount}>{totalCredits}</Text>
          <Text style={styles.creditsLabel}>crédits</Text>
          {pack.bonus > 0 && (
            <View style={styles.bonusBadge}>
              <Text style={styles.bonusText}>+{pack.bonus} BONUS</Text>
            </View>
          )}
        </View>

        {/* Prix */}
        <Text style={styles.price}>{pack.price.toLocaleString()} FCFA</Text>
        <Text style={styles.pricePerCredit}>
          {pack.pricePerCredit.toLocaleString()} FCFA/crédit
        </Text>

        {/* Bouton */}
        <View style={styles.buyButton}>
          <Text style={styles.buyButtonText}>Acheter</Text>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header avec solde actuel */}
      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Votre solde actuel</Text>
        <Text style={styles.balanceAmount}>{currentCredits}</Text>
        <Text style={styles.balanceText}>crédit{currentCredits > 1 ? 's' : ''}</Text>
      </View>

      {/* Info */}
      <View style={styles.infoBox}>
        <Text style={styles.infoTitle}>💡 Comment ça marche ?</Text>
        <Text style={styles.infoText}>
          • 1 crédit = 1 déblocage de profil{'\n'}
          • Économisez jusqu'à 16% avec les packs{'\n'}
          • Les crédits n'expirent jamais{'\n'}
          • Rechargez à tout moment
        </Text>
      </View>

      {/* Titre */}
      <Text style={styles.sectionTitle}>Choisissez votre pack</Text>

      {/* Liste des packs */}
      <View style={styles.packsContainer}>
        {CREDIT_PACKS.map(renderPack)}
      </View>

      {/* Comparaison */}
      <View style={styles.comparisonBox}>
        <Text style={styles.comparisonTitle}>💰 Économie vs paiement direct</Text>
        <Text style={styles.comparisonText}>
          • Paiement direct : 2000 FCFA/profil{'\n'}
          • Pack Populaire : 1250 FCFA/profil (économie de 750 FCFA){'\n'}
          • Pack Premium : 1167 FCFA/profil (économie de 833 FCFA)
        </Text>
      </View>

      {/* FAQ */}
      <View style={styles.faqBox}>
        <Text style={styles.faqTitle}>❓ Questions fréquentes</Text>
        
        <Text style={styles.faqQuestion}>Les crédits expirent-ils ?</Text>
        <Text style={styles.faqAnswer}>
          Non, vos crédits n'expirent jamais. Utilisez-les quand vous voulez.
        </Text>

        <Text style={styles.faqQuestion}>Puis-je être remboursé ?</Text>
        <Text style={styles.faqAnswer}>
          Les crédits ne sont pas remboursables une fois achetés.
        </Text>

        <Text style={styles.faqQuestion}>Comment payer ?</Text>
        <Text style={styles.faqAnswer}>
          Orange Money, Moov Money, Coris Money - Paiement 100% sécurisé.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    padding: 20,
  },
  balanceCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  balanceLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  balanceAmount: {
    fontSize: 48,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: 4,
  },
  balanceText: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  infoBox: {
    backgroundColor: '#E8F5E9',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: COLORS.text,
    lineHeight: 22,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 16,
  },
  packsContainer: {
    gap: 16,
    marginBottom: 24,
  },
  packCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 20,
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  packCardRecommended: {
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  packBadge: {
    position: 'absolute',
    top: -8,
    right: 20,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  packBadgeText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  packHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  packName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  savingsBadge: {
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  savingsText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FF9800',
  },
  creditsContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  creditsAmount: {
    fontSize: 56,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  creditsLabel: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  bonusBadge: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 8,
  },
  bonusText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: COLORS.secondary,
  },
  price: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 4,
  },
  pricePerCredit: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 16,
  },
  buyButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  buyButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  comparisonBox: {
    backgroundColor: '#FFF3E0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  comparisonTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 8,
  },
  comparisonText: {
    fontSize: 14,
    color: COLORS.text,
    lineHeight: 22,
  },
  faqBox: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
  },
  faqTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 16,
  },
  faqQuestion: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
    marginTop: 12,
    marginBottom: 4,
  },
  faqAnswer: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
});