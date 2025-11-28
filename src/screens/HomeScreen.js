// src/screens/HomeScreen.js
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { supabase } from '../config/supabase';
import { COLORS } from '../config/constants';

export default function HomeScreen({ navigation }) {
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadProfiles();
  }, []);

  const loadProfiles = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('is_active', true)
        .order('is_featured', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Erreur chargement profils:', error);
      } else {
        console.log('✅ Profils chargés:', data?.length || 0);
        setProfiles(data || []);
      }
    } catch (error) {
      console.error('Erreur:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadProfiles();
    setRefreshing(false);
  };

  const renderProfile = ({ item }) => {
    const mainPhoto = item.photos && item.photos.length > 0 ? item.photos[0] : null;

    return (
      <TouchableOpacity
        style={styles.profileCard}
        onPress={() => {
          // Navigation active vers ProfileDetail
          navigation.navigate('ProfileDetail', { profileId: item.id });
        }}
      >
        {/* Photo */}
        {mainPhoto ? (
          <Image source={{ uri: mainPhoto }} style={styles.profileImage} />
        ) : (
          <View style={[styles.profileImage, styles.placeholderImage]}>
            <Text style={styles.placeholderText}>📷</Text>
          </View>
        )}

        {/* Infos */}
        <View style={styles.profileInfo}>
          <View style={styles.profileHeader}>
            <Text style={styles.profileName}>{item.nickname}</Text>
            {item.is_verified && (
              <Text style={styles.verifiedBadge}>✓</Text>
            )}
          </View>

          <Text style={styles.profileAge}>
            {item.age} ans • {item.location}
          </Text>

          {item.bio && (
            <Text style={styles.profileBio} numberOfLines={2}>
              {item.bio}
            </Text>
          )}

          <View style={styles.profileFooter}>
            {/* Badge disponibilité */}
            <View style={[
              styles.availabilityBadge,
              item.availability !== 'available' && styles.unavailableBadge
            ]}>
              <View style={[
                styles.availabilityDot,
                item.availability === 'available' && styles.availableDot
              ]} />
              <Text style={styles.availabilityText}>
                {item.availability === 'available' ? 'Disponible' : 'Occupée'}
              </Text>
            </View>

            {/* Badge featured */}
            {item.is_featured && (
              <View style={styles.featuredBadge}>
                <Text style={styles.featuredText}>⭐ VIP</Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Chargement des profils...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header avec filtres */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.filterButton}>
          <Text style={styles.filterButtonText}>🔍 Filtrer</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.myUnlocksButton}
          onPress={() => {
            // Navigation vers mes contacts (à créer)
            console.log('Mes contacts');
          }}
        >
          <Text style={styles.myUnlocksButtonText}>💬 Mes contacts</Text>
        </TouchableOpacity>
      </View>

      {/* Liste des profils */}
      <FlatList
        data={profiles}
        renderItem={renderProfile}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>🌶️</Text>
            <Text style={styles.emptyText}>
              Aucun profil disponible pour le moment
            </Text>
            <TouchableOpacity
              style={styles.reloadButton}
              onPress={loadProfiles}
            >
              <Text style={styles.reloadButtonText}>Recharger</Text>
            </TouchableOpacity>
          </View>
        }
      />

      {/* Bouton créer profil (pour les prestataires) */}
      <TouchableOpacity
        style={styles.createProfileButton}
        onPress={() => {
          console.log('Créer mon profil');
          // navigation.navigate('CreateProfile');
        }}
      >
        <Text style={styles.createProfileText}>+ Créer mon profil</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 12,
  },
  filterButton: {
    flex: 1,
    height: 44,
    backgroundColor: COLORS.background,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  myUnlocksButton: {
    flex: 1,
    height: 44,
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  myUnlocksButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.white,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  listContent: {
    padding: 16,
  },
  profileCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  profileImage: {
    width: 120,
    height: 150,
    backgroundColor: COLORS.background,
  },
  placeholderImage: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: 40,
  },
  profileInfo: {
    flex: 1,
    padding: 12,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  profileName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  verifiedBadge: {
    marginLeft: 6,
    fontSize: 16,
    color: COLORS.secondary,
  },
  profileAge: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  profileBio: {
    fontSize: 14,
    color: COLORS.text,
    lineHeight: 20,
    marginBottom: 8,
  },
  profileFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 'auto',
  },
  availabilityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: '#E8F5E9',
    borderRadius: 12,
  },
  unavailableBadge: {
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
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  featuredBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: '#FFF3E0',
    borderRadius: 12,
  },
  featuredText: {
    fontSize: 12,
    color: '#FF9800',
    fontWeight: '600',
  },
  emptyContainer: {
    padding: 48,
    alignItems: 'center',
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
  },
  reloadButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  reloadButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },
  createProfileButton: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  createProfileText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
});