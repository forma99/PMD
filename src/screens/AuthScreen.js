// src/screens/AuthScreen.js
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { supabase } from '../config/supabase';

const COLORS = {
  primary: '#FF6B6B',
  white: '#FFFFFF',
  background: '#F5F5F5',
  text: '#333333',
  textSecondary: '#666666',
  textLight: '#999999',
  border: '#DDDDDD',
};

export default function AuthScreen({ navigation }) {
  const [countryCode, setCountryCode] = useState('+226'); // Indicatif par défaut
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState('phone'); // 'phone' ou 'otp'

  // Formater le numéro complet
  const getFullPhoneNumber = () => {
    let code = countryCode.trim();
    let number = phoneNumber.replace(/\D/g, ''); // Garder que les chiffres

    // Ajouter le + si manquant
    if (!code.startsWith('+')) {
      code = '+' + code;
    }

    // Enlever le 0 initial du numéro
    if (number.startsWith('0')) {
      number = number.substring(1);
    }

    return code + number;
  };

  // Valider le format
  const isValidPhone = () => {
    const code = countryCode.replace(/\D/g, '');
    const number = phoneNumber.replace(/\D/g, '');
    
    // L'indicatif doit avoir 1-4 chiffres
    if (code.length < 1 || code.length > 4) return false;
    
    // Le numéro doit avoir 7-10 chiffres
    if (number.length < 7 || number.length > 10) return false;
    
    return true;
  };

  // Envoyer le code OTP
  const handleSendOtp = async () => {
    if (!isValidPhone()) {
      Alert.alert(
        'Numéro invalide',
        'Vérifiez l\'indicatif et le numéro de téléphone'
      );
      return;
    }

    setLoading(true);
    const fullPhone = getFullPhoneNumber();
    
    console.log('📞 Envoi OTP vers:', fullPhone);

    try {
      const { error } = await supabase.auth.signInWithOtp({
        phone: fullPhone,
      });

      if (error) {
        console.error('Erreur OTP:', error);
        Alert.alert(
          'Erreur',
          error.message || 'Impossible d\'envoyer le code. Vérifiez votre numéro.'
        );
      } else {
        setStep('otp');
        Alert.alert(
          'Code envoyé ! 📱',
          `Un code de vérification a été envoyé au ${fullPhone}`
        );
      }
    } catch (error) {
      console.error('Erreur:', error);
      Alert.alert('Erreur', 'Une erreur est survenue');
    } finally {
      setLoading(false);
    }
  };

  // Vérifier le code OTP
  const handleVerifyOtp = async () => {
    if (otp.length !== 6) {
      Alert.alert('Erreur', 'Le code doit contenir 6 chiffres');
      return;
    }

    setLoading(true);
    const fullPhone = getFullPhoneNumber();

    try {
      const { data, error } = await supabase.auth.verifyOtp({
        phone: fullPhone,
        token: otp,
        type: 'sms',
      });

      if (error) {
        console.error('Erreur vérification:', error);
        Alert.alert('Erreur', 'Code invalide ou expiré');
      } else {
        console.log('✅ Connexion réussie:', data);
        // Navigation automatique via App.js
      }
    } catch (error) {
      console.error('Erreur:', error);
      Alert.alert('Erreur', 'Vérification impossible');
    } finally {
      setLoading(false);
    }
  };

  // Mode test (développement uniquement)
  const handleTestMode = () => {
    setOtp('123456');
    setStep('otp');
    Alert.alert(
      '🧪 Mode Test',
      'Code OTP: 123456\n\nUtilisez n\'importe quel numéro et ce code pour tester.',
      [{ text: 'OK' }]
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.emoji}>🌶️</Text>
          <Text style={styles.title}>Piment Doux</Text>
          <Text style={styles.subtitle}>Rencontres discrètes entre adultes</Text>
        </View>

        {step === 'phone' ? (
          // Étape 1 : Numéro de téléphone
          <View style={styles.form}>
            <Text style={styles.label}>Numéro de téléphone</Text>

            {/* Input indicatif + numéro */}
            <View style={styles.phoneContainer}>
              {/* Indicatif */}
              <View style={styles.codeInputContainer}>
                <TextInput
                  style={styles.codeInput}
                  value={countryCode}
                  onChangeText={setCountryCode}
                  keyboardType="phone-pad"
                  placeholder="+226"
                  placeholderTextColor={COLORS.textLight}
                  maxLength={5}
                />
              </View>

              {/* Numéro */}
              <TextInput
                style={styles.phoneInput}
                placeholder="70 12 34 56"
                value={phoneNumber}
                onChangeText={setPhoneNumber}
                keyboardType="phone-pad"
                maxLength={12}
                placeholderTextColor={COLORS.textLight}
              />
            </View>

            {/* Aperçu du numéro complet */}
            <View style={styles.previewContainer}>
              <Text style={styles.previewLabel}>Numéro complet :</Text>
              <Text style={styles.previewNumber}>{getFullPhoneNumber()}</Text>
            </View>

            {/* Indicatifs courants */}
            <View style={styles.quickCodes}>
              <Text style={styles.quickCodesLabel}>Indicatifs courants :</Text>
              <View style={styles.quickCodesRow}>
                {['+226', '+225', '+221', '+223', '+234'].map((code) => (
                  <TouchableOpacity
                    key={code}
                    style={[
                      styles.quickCodeButton,
                      countryCode === code && styles.quickCodeButtonActive
                    ]}
                    onPress={() => setCountryCode(code)}
                  >
                    <Text style={[
                      styles.quickCodeText,
                      countryCode === code && styles.quickCodeTextActive
                    ]}>
                      {code}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.quickCodesHint}>
                🇧🇫 BF • 🇨🇮 CI • 🇸🇳 SN • 🇲🇱 ML • 🇳🇬 NG
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleSendOtp}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.buttonText}>Continuer</Text>
              )}
            </TouchableOpacity>

            {/* Bouton mode test (dev uniquement) */}
            {__DEV__ && (
              <TouchableOpacity
                style={[styles.button, styles.testButton]}
                onPress={handleTestMode}
              >
                <Text style={styles.buttonText}>🧪 Mode Test (Dev)</Text>
              </TouchableOpacity>
            )}

            <Text style={styles.disclaimer}>
              En continuant, vous acceptez nos conditions d'utilisation.
              Service réservé aux adultes de 18 ans et plus.
            </Text>
          </View>
        ) : (
          // Étape 2 : Code OTP
          <View style={styles.form}>
            <Text style={styles.label}>Code de vérification</Text>
            <Text style={styles.hint}>
              Entrez le code reçu par SMS au{'\n'}
              <Text style={styles.hintBold}>{getFullPhoneNumber()}</Text>
            </Text>

            <TextInput
              style={[styles.input, styles.otpInput]}
              placeholder="123456"
              value={otp}
              onChangeText={setOtp}
              keyboardType="number-pad"
              maxLength={6}
              placeholderTextColor={COLORS.textLight}
              autoFocus
            />

            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleVerifyOtp}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.buttonText}>Vérifier</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.linkButton}
              onPress={() => {
                setStep('phone');
                setOtp('');
              }}
            >
              <Text style={styles.linkText}>Modifier le numéro</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.linkButton}
              onPress={handleSendOtp}
              disabled={loading}
            >
              <Text style={styles.linkText}>Renvoyer le code</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  emoji: {
    fontSize: 80,
    marginBottom: 16,
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  form: {
    width: '100%',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    color: COLORS.text,
  },
  phoneContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  codeInputContainer: {
    width: 90,
  },
  codeInput: {
    height: 56,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 18,
    fontWeight: '600',
    backgroundColor: COLORS.background,
    color: COLORS.text,
    textAlign: 'center',
  },
  phoneInput: {
    flex: 1,
    height: 56,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 18,
    backgroundColor: COLORS.background,
    color: COLORS.text,
  },
  previewContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#FFF5F5',
    borderRadius: 8,
    marginBottom: 16,
  },
  previewLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginRight: 8,
  },
  previewNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  quickCodes: {
    marginBottom: 24,
  },
  quickCodesLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  quickCodesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  quickCodeButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: COLORS.background,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  quickCodeButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  quickCodeText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  quickCodeTextActive: {
    color: COLORS.white,
  },
  quickCodesHint: {
    fontSize: 12,
    color: COLORS.textLight,
    textAlign: 'center',
  },
  input: {
    height: 56,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 18,
    backgroundColor: COLORS.background,
    color: COLORS.text,
  },
  otpInput: {
    textAlign: 'center',
    letterSpacing: 8,
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 24,
  },
  hint: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 16,
    lineHeight: 20,
    textAlign: 'center',
  },
  hintBold: {
    fontWeight: 'bold',
    color: COLORS.text,
  },
  button: {
    height: 56,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  testButton: {
    backgroundColor: '#FF9800',
  },
  buttonText: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: 'bold',
  },
  linkButton: {
    alignItems: 'center',
    padding: 12,
  },
  linkText: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  disclaimer: {
    fontSize: 12,
    color: COLORS.textLight,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 16,
  },
});