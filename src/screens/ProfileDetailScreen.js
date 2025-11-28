// src/screens/ProfileDetailScreen.js
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Dimensions,
} from 'react-native';
import { supabase } from '../config/supabase';
import { chatService } from '../services/chatService';

const { width } = Dimensions.get('window');

const COLORS = {
  primary: '#FF6B6B',
  secondary: '#4CAF50',
  accent: '#FF9800',
  background: '#F5F5F5',
  white: '#FFFFFF',
  text: '#333333',
  textSecondary: '#666666',
  textLight: '#999999',
  border: '#EEEEEE',
};

export default function ProfileDetailScreen({ route, navigation }) {
  const { profileId } = route.params;
  
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [userCredits, setUserCredits] = useState(0);
  const [unlockId, setUnlockId] = useState(null);

  useEffect(() => {
    loadProfile();
    checkAuth();
  }, []);

  const loadProfile = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', profileId)
        .single();

      if (error) {
        console.error('Erreur chargement profil:', error);
        Alert.alert('Erreur', 'Impossible de charger le profil');
        navigation.goBack();
      } else {
        setProfile(data);
      }
    } catch (error) {
      console.error('Erreur:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkAuth = async () => {
    try {
      // Récupérer l'utilisateur actuel
      const { data: { user } } = await supabase.auth.getUser();
      setCurrentUser(user);

      if (user) {
        // Vérifier si le profil est déjà débloqué
        const { data: unlock } = await supabase
          .from('unlocks')
          .select('id')
          .eq('user_id', user.id)
          .eq('profile_id', profileId)
          .single();

        if (unlock) {
          setIsUnlocked(true);
          setUnlockId(unlock.id);
        }

        // Récupérer les crédits de l'utilisateur
        const { data: userData } = await supabase
          .from('users')
          .select('credits')
          .eq('id', user.id)
          .single();

        setUserCredits(userData?.credits || 0);
      }
    } catch (error) {
      console.error('Erreur auth:', error);
    }
  };

  const handleUnlockWithCredits = async () => {
    if (userCredits < 1) {
      Alert.alert(
        'Crédits insuffisants',
        'Vous n\'avez pas assez de crédits. Voulez-vous en acheter ?',
        [
          { text: 'Annuler', style: 'cancel' },
          { 
            text: 'Acheter des crédits', 
            onPress: () => {
              // Navigation vers l'écran d'achat
              navigation.navigate('BuyCredits');
            }
          },
        ]
      );
      return;
    }

    Alert.alert(
      'Débloquer avec 1 crédit',
      'Êtes-vous sûr de vouloir utiliser 1 crédit pour débloquer ce profil ?',
      [
        { text: 'Annuler', style: 'cancel' },
        { 
          text: 'Confirmer', 
          onPress: () => performUnlock('credits')
        },
      ]
    );
  };

  const handleUnlockWithPayment = () => {
    Alert.alert(
      'Paiement 2000 FCFA',
      'Vous allez être redirigé vers le paiement mobile',
      [
        { text: 'Annuler', style: 'cancel' },
        { 
          text: 'Continuer', 
          onPress: () => {
            // Navigation vers l'écran de paiement
            navigation.navigate('Payment', {
              type: 'unlock',
              amount: 2000,
              onSuccess: () => performUnlock('payment'),
            });
          }
        },
      ]
    );
  };

  const performUnlock = async (method) => {
    if (!currentUser) {
      Alert.alert('Erreur', 'Vous devez être connecté');
      return;
    }

    try {
      if (method === 'credits') {
        // Déduire 1 crédit
        const { error: creditError } = await supabase
          .from('users')
          .update({ credits: userCredits - 1 })
          .eq('id', currentUser.id);

        if (creditError) throw creditError;
      }

      // Créer l'unlock
      const { data: newUnlock, error: unlockError } = await supabase
        .from('unlocks')
        .insert({
          user_id: currentUser.id,
          profile_id: profileId,
        })
        .select()
        .single();

      if (unlockError) throw unlockError;

      // Incrémenter le compteur de déblocages du profil
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ total_unlocks: (profile?.total_unlocks || 0) + 1 })
        .eq('id', profileId);

      if (updateError) console.error('Erreur update profil:', updateError);

      // Rafraîchir les données
      setIsUnlocked(true);
      setUnlockId(newUnlock.id);
      setUserCredits(method === 'credits' ? userCredits - 1 : userCredits);
      loadProfile();

      Alert.alert(
        'Profil débloqué ! 🎉',
        'Vous pouvez maintenant discuter avec cette personne'
      );
    } catch (error) {
      console.error('Erreur déblocage:', error);
      Alert.alert('Erreur', 'Le déblocage a échoué');
    }
  };

  const handleOpenChat = async () => {
    if (!unlockId) {
      Alert.alert('Erreur', 'Déblocage introuvable');
      return;
    }

    try {
      // Vérifier si une conversation existe déjà
      let { data: conversation, error: convError } = await supabase
        .from('conversations')
        .select('id')
        .eq('unlock_id', unlockId)
        .single();

      // Si pas de conversation, en créer une
      if (convError || !conversation) {
        const result = await chatService.createConversation(
          unlockId,
          currentUser.id,
          profileId
        );
        
        if (result.error) {
          throw new Error('Impossible de créer la conversation');
        }
        
        conversation = result.data;
      }

      // Naviguer vers le chat
      navigation.navigate('Chat', {
        conversationId: conversation.id,
        profileName: profile.nickname,
      });
    } catch (error) {
      console.error('Erreur ouverture chat:', error);
      Alert.alert('Erreur', 'Impossible d\'ouvrir le chat');
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Profil introuvable</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Galerie de photos */}
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          style={styles.photosContainer}
        >
          {profile.photos && profile.photos.length > 0 ? (
            profile.photos.map((photo, index) => (
              <Image
                key={index}
                source={{ uri: photo }}
                style={styles.photo}
                resizeMode="cover"
              />
            ))
          ) : (
            <View style={[styles.photo, styles.placeholderPhoto]}>
              <Text style={styles.placeholderText}>📷</Text>
            </View>
          )}
        </ScrollView>

        <View style={styles.content}>
          {/* En-tête du profil */}
          <View style={styles.header}>
            <View>
              <View style={styles.nameRow}>
                <Text style={styles.name}>{profile.nickname}</Text>
                {profile.is_verified && (
                  <View style={styles.verifiedBadge}>
                    <Text style={styles.verifiedText}>✓ Vérifié</Text>
                  </View>
                )}
              </View>
              <Text style={styles.ageLocation}>
                {profile.age} ans • {profile.location}
              </Text>
            </View>

            <View style={[
              styles.availabilityContainer,
              profile.availability !== 'available' && styles.unavailableContainer
            ]}>
              <View style={[
                styles.availabilityDot,
                profile.availability === 'available' && styles.availableDot,
              ]} />
              <Text style={styles.availabilityText}>
                {profile.availability === 'available' ? 'Disponible' : 'Occupée'}
              </Text>
            </View>
          </View>

          {/* Bio */}
          {profile.bio && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>À propos</Text>
              <Text style={styles.bio}>{profile.bio}</Text>
            </View>
          )}

          {/* Statistiques */}
          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{profile.total_unlocks || 0}</Text>
              <Text style={styles.statLabel}>Contacts</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>
                {profile.rating ? profile.rating.toFixed(1) : '—'}
              </Text>
              <Text style={styles.statLabel}>Note</Text>
            </View>
          </View>

          {/* Section verrouillée ou débloquée */}
          {!isUnlocked ? (
            <View style={styles.lockedSection}>
              <Text style={styles.lockedIcon}>🔒</Text>
              <Text style={styles.lockedTitle}>Profil verrouillé</Text>
              <Text style={styles.lockedText}>
                Débloquez ce profil pour discuter avec {profile.nickname}
              </Text>

              {/* Affichage des crédits */}
              {userCredits > 0 && (
                <View style={styles.creditsInfo}>
                  <Text style={styles.creditsText}>
                    💳 Vous avez <Text style={styles.creditsValue}>{userCredits}</Text> crédit{userCredits > 1 ? 's' : ''}
                  </Text>
                </View>
              )}
            </View>
          ) : (
            <View style={styles.unlockedSection}>
              <Text style={styles.unlockedIcon}>✅</Text>
              <Text style={styles.unlockedTitle}>Profil débloqué !</Text>
              <Text style={styles.unlockedText}>
                Vous pouvez maintenant discuter avec {profile.nickname}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Boutons d'action */}
      <View style={styles.footer}>
        {!isUnlocked ? (
          <View style={styles.unlockButtons}>
            {userCredits > 0 && (
              <TouchableOpacity
                style={[styles.button, styles.creditsButton]}
                onPress={handleUnlockWithCredits}
              >
                <Text style={styles.buttonText}>Utiliser 1 crédit</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[styles.button, styles.paymentButton]}
              onPress={handleUnlockWithPayment}
            >
              <Text style={styles.buttonText}>Débloquer • 2000 FCFA</Text>
            </TouchableOpacity>

            {userCredits === 0 && (
              <TouchableOpacity
                style={styles.linkButton}
                onPress={() => navigation.navigate('BuyCredits')}
              >
                <Text style={styles.linkText}>
                  Acheter des crédits et économiser
                </Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <TouchableOpacity
            style={[styles.button, styles.chatButton]}
            onPress={handleOpenChat}
          >
            <Text style={styles.buttonText}>💬 Ouvrir la discussion</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorText: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  scrollView: {
    flex: 1,
  },
  photosContainer: {
    height: 400,
  },
  photo: {
    width: width,
    height: 400,
  },
  placeholderPhoto: {
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: 80,
  },
  content: {
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  name: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  verifiedBadge: {
    marginLeft: 8,
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  verifiedText: {
    fontSize: 12,
    color: COLORS.secondary,
    fontWeight: '600',
  },
  ageLocation: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  availabilityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#E8F5E9',
    borderRadius: 16,
  },
  unavailableContainer: {
    backgroundColor: '#FFEBEE',
  },
  availabilityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.textLight,
    marginRight: 6,
  },
  availableDot: {
    backgroundColor: COLORS.secondary,
  },
  availabilityText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 12,
  },
  bio: {
    fontSize: 16,
    color: COLORS.text,
    lineHeight: 24,
  },
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  lockedSection: {
    backgroundColor: '#FFF3E0',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
  },
  lockedIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  lockedTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 8,
  },
  lockedText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 16,
  },
  creditsInfo: {
    backgroundColor: COLORS.white,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  creditsText: {
    fontSize: 14,
    color: COLORS.text,
  },
  creditsValue: {
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  unlockedSection: {
    backgroundColor: '#E8F5E9',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
  },
  unlockedIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  unlockedTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 8,
  },
  unlockedText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  unlockButtons: {
    gap: 12,
  },
  button: {
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  creditsButton: {
    backgroundColor: COLORS.accent,
  },
  paymentButton: {
    backgroundColor: COLORS.primary,
  },
  chatButton: {
    backgroundColor: COLORS.secondary,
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
    fontSize: 14,
    fontWeight: '600',
  },
});