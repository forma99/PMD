// src/screens/PaymentScreen.js
import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import { COLORS } from '../config/constants';

const PAYMENT_METHODS = [
  { id: 'orange', name: 'Orange Money', icon: '📱', color: '#FF6B00' },
  { id: 'moov', name: 'Moov Money', icon: '📱', color: '#0066CC' },
  { id: 'coris', name: 'Coris Money', icon: '📱', color: '#00A651' },
];

export default function PaymentScreen({ route, navigation }) {
  const { type, amount, pack, onSuccess } = route.params;
  
  const [selectedMethod, setSelectedMethod] = useState('orange');
  const [processing, setProcessing] = useState(false);

  const finalAmount = pack ? pack.price : amount || 2000;
  const description = pack 
    ? `${pack.credits + pack.bonus} crédits`
    : 'Déblocage de profil';

  const handlePayment = () => {
    Alert.alert(
      '💳 Paiement',
      `Montant : ${finalAmount.toLocaleString()} FCFA\nMéthode : ${PAYMENT_METHODS.find(m => m.id === selectedMethod)?.name}\n\n🧪 Mode simulation activé`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Simuler paiement réussi',
          onPress: () => simulatePayment(true),
        },
        {
          text: 'Simuler échec',
          style: 'destructive',
          onPress: () => simulatePayment(false),
        },
      ]
    );
  };

  const simulatePayment = async (success) => {
    setProcessing(true);

    // Simuler un délai de traitement
    await new Promise(resolve => setTimeout(resolve, 2000));

    setProcessing(false);

    if (success) {
      Alert.alert(
        'Paiement réussi ! 🎉',
        `${finalAmount.toLocaleString()} FCFA ont été débités`,
        [
          {
            text: 'OK',
            onPress: () => {
              if (onSuccess) onSuccess();
              navigation.goBack();
            },
          },
        ]
      );
    } else {
      Alert.alert(
        'Paiement échoué ❌',
        'Le paiement n\'a pas pu être effectué. Veuillez réessayer.',
        [{ text: 'OK' }]
      );
    }
  };

  // Version avec vraies clés CinetPay (à utiliser plus tard)
  const handleRealPayment = async () => {
    // TODO: Intégrer CinetPay
    /*
    const CINETPAY_API_KEY = 'votre_cle_api';
    const CINETPAY_SITE_ID = 'votre_site_id';
    
    const paymentData = {
      apikey: CINETPAY_API_KEY,
      site_id: CINETPAY_SITE_ID,
      transaction_id: `PD_${Date.now()}`,
      amount: finalAmount,
      currency: 'XOF',
      description: description,
      return_url: 'pimentdoux://payment-success',
      notify_url: 'https://votre-backend.com/webhook',
      channels: selectedMethod === 'orange' ? 'ORANGE_MONEY_CI' : 
                selectedMethod === 'moov' ? 'MOOV_CI' : 'ALL',
    };

    const response = await fetch('https://api-checkout.cinetpay.com/v2/payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(paymentData),
    });

    const result = await response.json();
    // Rediriger vers result.data.payment_url
    */
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Résumé */}
      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>Résumé de l'achat</Text>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryText}>{description}</Text>
          <Text style={styles.summaryAmount}>{finalAmount.toLocaleString()} FCFA</Text>
        </View>
      </View>

      {/* Méthodes de paiement */}
      <Text style={styles.sectionTitle}>Méthode de paiement</Text>
      <View style={styles.methodsContainer}>
        {PAYMENT_METHODS.map((method) => (
          <TouchableOpacity
            key={method.id}
            style={[
              styles.methodCard,
              selectedMethod === method.id && styles.methodCardSelected,
            ]}
            onPress={() => setSelectedMethod(method.id)}
          >
            <Text style={styles.methodIcon}>{method.icon}</Text>
            <Text style={styles.methodName}>{method.name}</Text>
            {selectedMethod === method.id && (
              <View style={styles.checkmark}>
                <Text style={styles.checkmarkText}>✓</Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {/* Info CinetPay */}
      <View style={styles.infoBox}>
        <Text style={styles.infoTitle}>🔒 Paiement 100% sécurisé</Text>
        <Text style={styles.infoText}>
          Transactions protégées par CinetPay, leader du paiement mobile en Afrique de l'Ouest.
        </Text>
      </View>

      {/* Mode simulation */}
      {__DEV__ && (
        <View style={styles.devBox}>
          <Text style={styles.devTitle}>🧪 Mode Développement</Text>
          <Text style={styles.devText}>
            Les paiements sont simulés. Ajoutez vos clés CinetPay dans le code pour activer les vrais paiements.
          </Text>
        </View>
      )}

      {/* Détails de la commande */}
      <View style={styles.detailsCard}>
        <Text style={styles.detailsTitle}>Détails de la commande</Text>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Montant</Text>
          <Text style={styles.detailValue}>{finalAmount.toLocaleString()} FCFA</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Frais de traitement</Text>
          <Text style={styles.detailValue}>0 FCFA</Text>
        </View>
        <View style={[styles.detailRow, styles.detailRowTotal]}>
          <Text style={styles.detailLabelTotal}>Total à payer</Text>
          <Text style={styles.detailValueTotal}>{finalAmount.toLocaleString()} FCFA</Text>
        </View>
      </View>

      {/* Bouton payer */}
      <TouchableOpacity
        style={[styles.payButton, processing && styles.payButtonDisabled]}
        onPress={handlePayment}
        disabled={processing}
      >
        {processing ? (
          <>
            <ActivityIndicator color={COLORS.white} style={{ marginRight: 8 }} />
            <Text style={styles.payButtonText}>Traitement...</Text>
          </>
        ) : (
          <Text style={styles.payButtonText}>
            Payer {finalAmount.toLocaleString()} FCFA
          </Text>
        )}
      </TouchableOpacity>

      {/* CGU */}
      <Text style={styles.terms}>
        En continuant, vous acceptez nos conditions générales de vente et notre politique de remboursement.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: 20,
  },
  summaryCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
  },
  summaryLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  summaryAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 12,
  },
  methodsContainer: {
    gap: 12,
    marginBottom: 24,
  },
  methodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  methodCardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: '#FFF5F5',
  },
  methodIcon: {
    fontSize: 28,
    marginRight: 12,
  },
  methodName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    flex: 1,
  },
  checkmark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkmarkText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: 'bold',
  },
  infoBox: {
    backgroundColor: '#E8F5E9',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 4,
  },
  infoText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  devBox: {
    backgroundColor: '#FFF3E0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  devTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 4,
  },
  devText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  detailsCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
  },
  detailsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  detailRowTotal: {
    marginTop: 8,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  detailLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  detailLabelTotal: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  detailValueTotal: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  payButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 16,
  },
  payButtonDisabled: {
    opacity: 0.6,
  },
  payButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  terms: {
    fontSize: 12,
    color: COLORS.textLight,
    textAlign: 'center',
    lineHeight: 18,
  },
});