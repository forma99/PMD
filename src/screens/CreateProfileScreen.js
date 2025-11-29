// src/screens/CreateProfileScreen.js
import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '../config/supabase';
import { COLORS, LOCATIONS } from '../config/constants';

export default function CreateProfileScreen({ navigation }) {
  const [nickname, setNickname] = useState('');
  const [age, setAge] = useState('');
  const [location, setLocation] = useState('');
  const [bio, setBio] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showLocationPicker, setShowLocationPicker] = useState(false);

  const pickImage = async () => {
    if (photos.length >= 5) {
      Alert.alert('Limite atteinte', 'Vous pouvez ajouter maximum 5 photos');
      return;
    }

    // Demander la permission
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (status !== 'granted') {
      Alert.alert(
        'Permission requise',
        'Nous avons besoin de votre permission pour accéder aux photos'
      );
      return;
    }

    // Ouvrir la galerie
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.8,
    });

    if (!result.canceled) {
      setPhotos([...photos, result.assets[0].uri]);
    }
  };

  const removePhoto = (index) => {
    const newPhotos = photos.filter((_, i) => i !== index);
    setPhotos(newPhotos);
  };

  const uploadPhoto = async (uri) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Non connecté');

      // Créer un FormData pour React Native
      const fileName = `${user.id}/${Date.now()}.jpg`;
      
      // Pour React Native, on utilise directement l'URI
      const photo = {
        uri: uri,
        type: 'image/jpeg',
        name: fileName,
      };

      // Lire le fichier comme ArrayBuffer
      const response = await fetch(uri);
      const arrayBuffer = await response.arrayBuffer();
      
      // Upload vers Supabase Storage
      const { data, error } = await supabase.storage
        .from('profile-photos')
        .upload(fileName, arrayBuffer, {
          contentType: 'image/jpeg',
          upsert: false,
        });

      if (error) throw error;

      // Récupérer l'URL publique
      const { data: urlData } = supabase.storage
        .from('profile-photos')
        .getPublicUrl(fileName);

      console.log('✅ Photo uploadée:', urlData.publicUrl);
      return urlData.publicUrl;
    } catch (error) {
      console.error('❌ Erreur upload photo:', error);
      return null;
    }
  };

  const validateForm = () => {
    if (!nickname.trim()) {
      Alert.alert('Erreur', 'Entrez votre pseudo');
      return false;
    }

    if (!age || parseInt(age) < 18 || parseInt(age) > 60) {
      Alert.alert('Erreur', 'Âge doit être entre 18 et 60 ans');
      return false;
    }

    if (!location) {
      Alert.alert('Erreur', 'Choisissez votre ville');
      return false;
    }

    if (!bio.trim() || bio.length < 20) {
      Alert.alert('Erreur', 'La bio doit contenir au moins 20 caractères');
      return false;
    }

    if (!phoneNumber.trim() || phoneNumber.length < 8) {
      Alert.alert('Erreur', 'Numéro de téléphone invalide');
      return false;
    }

    if (photos.length === 0) {
      Alert.alert('Erreur', 'Ajoutez au moins 1 photo');
      return false;
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    Alert.alert(
      'Créer le profil',
      'Votre profil sera soumis à validation avant publication. Confirmez-vous ?',
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Confirmer', onPress: submitProfile },
      ]
    );
  };

  const submitProfile = async () => {
    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Non connecté');

      // Upload toutes les photos
      const uploadedPhotos = await Promise.all(
        photos.map(uri => uploadPhoto(uri))
      );

      const validPhotos = uploadedPhotos.filter(url => url !== null);

      if (validPhotos.length === 0) {
        throw new Error('Erreur lors de l\'upload des photos');
      }

      // Créer le profil
      const { data, error } = await supabase
        .from('profiles')
        .insert({
          user_id: user.id,
          nickname: nickname.trim(),
          age: parseInt(age),
          location: location,
          bio: bio.trim(),
          phone_number: phoneNumber.trim(),
          photos: validPhotos,
          is_active: false, // En attente de validation
          is_verified: false,
          availability: 'available',
        })
        .select()
        .single();

      if (error) throw error;

      Alert.alert(
        'Profil créé ! 🎉',
        'Votre profil a été soumis pour validation. Vous serez notifié une fois approuvé.',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error) {
      console.error('Erreur création profil:', error);
      Alert.alert(
        'Erreur',
        error.message || 'Impossible de créer le profil'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Créer mon profil</Text>
        <Text style={styles.subtitle}>
          Remplissez les informations pour créer votre profil de prestataire
        </Text>
      </View>

      {/* Photos */}
      <View style={styles.section}>
        <Text style={styles.label}>Photos ({photos.length}/5)</Text>
        <Text style={styles.hint}>Ajoutez des photos de qualité</Text>
        
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.photosScroll}>
          {photos.map((uri, index) => (
            <View key={index} style={styles.photoContainer}>
              <Image source={{ uri }} style={styles.photo} />
              <TouchableOpacity
                style={styles.removeButton}
                onPress={() => removePhoto(index)}
              >
                <Text style={styles.removeText}>✕</Text>
              </TouchableOpacity>
            </View>
          ))}
          
          {photos.length < 5 && (
            <TouchableOpacity style={styles.addPhotoButton} onPress={pickImage}>
              <Text style={styles.addPhotoText}>+</Text>
              <Text style={styles.addPhotoLabel}>Ajouter</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </View>

      {/* Pseudo */}
      <View style={styles.section}>
        <Text style={styles.label}>Pseudo *</Text>
        <TextInput
          style={styles.input}
          placeholder="Ex: Sophie"
          value={nickname}
          onChangeText={setNickname}
          maxLength={30}
        />
      </View>

      {/* Âge */}
      <View style={styles.section}>
        <Text style={styles.label}>Âge *</Text>
        <TextInput
          style={styles.input}
          placeholder="Ex: 24"
          value={age}
          onChangeText={setAge}
          keyboardType="number-pad"
          maxLength={2}
        />
      </View>

      {/* Ville */}
      <View style={styles.section}>
        <Text style={styles.label}>Ville *</Text>
        <TouchableOpacity
          style={styles.selectButton}
          onPress={() => setShowLocationPicker(!showLocationPicker)}
        >
          <Text style={[styles.selectText, !location && styles.selectPlaceholder]}>
            {location || 'Choisir votre ville'}
          </Text>
          <Text style={styles.chevron}>▼</Text>
        </TouchableOpacity>

        {showLocationPicker && (
          <View style={styles.picker}>
            {LOCATIONS.map((loc) => (
              <TouchableOpacity
                key={loc}
                style={styles.pickerItem}
                onPress={() => {
                  setLocation(loc);
                  setShowLocationPicker(false);
                }}
              >
                <Text style={styles.pickerItemText}>{loc}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      {/* Bio */}
      <View style={styles.section}>
        <Text style={styles.label}>Bio * ({bio.length}/500)</Text>
        <Text style={styles.hint}>
          Présentez-vous de manière authentique et respectueuse
        </Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Ex: Douce et discrète, j'aime les rencontres authentiques..."
          value={bio}
          onChangeText={setBio}
          multiline
          numberOfLines={6}
          maxLength={500}
        />
      </View>

      {/* Numéro de téléphone */}
      <View style={styles.section}>
        <Text style={styles.label}>Numéro de téléphone *</Text>
        <Text style={styles.hint}>
          Ce numéro sera révélé aux personnes qui débloquent votre profil
        </Text>
        <TextInput
          style={styles.input}
          placeholder="+226 70 12 34 56"
          value={phoneNumber}
          onChangeText={setPhoneNumber}
          keyboardType="phone-pad"
          maxLength={20}
        />
      </View>

      {/* Info validation */}
      <View style={styles.infoBox}>
        <Text style={styles.infoTitle}>📋 Validation du profil</Text>
        <Text style={styles.infoText}>
          Votre profil sera vérifié par notre équipe avant d'être publié. Cela prend généralement 24-48h.
        </Text>
      </View>

      {/* Info revenus */}
      <View style={styles.revenueBox}>
        <Text style={styles.revenueTitle}>💰 Vos revenus</Text>
        <Text style={styles.revenueText}>
          • Vous recevez 70% de chaque déblocage (1400 FCFA){'\n'}
          • Paiements hebdomadaires via Mobile Money{'\n'}
          • Aucun frais d'inscription
        </Text>
      </View>

      {/* Bouton soumettre */}
      <TouchableOpacity
        style={[styles.submitButton, loading && styles.submitButtonDisabled]}
        onPress={handleSubmit}
        disabled={loading}
      >
        {loading ? (
          <>
            <ActivityIndicator color={COLORS.white} style={{ marginRight: 8 }} />
            <Text style={styles.submitButtonText}>Création...</Text>
          </>
        ) : (
          <Text style={styles.submitButtonText}>Créer mon profil</Text>
        )}
      </TouchableOpacity>

      {/* CGU */}
      <Text style={styles.terms}>
        En créant votre profil, vous acceptez nos conditions d'utilisation et confirmez avoir au moins 18 ans.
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
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  section: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  hint: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  input: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: COLORS.text,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  textArea: {
    height: 120,
    textAlignVertical: 'top',
  },
  photosScroll: {
    flexDirection: 'row',
  },
  photoContainer: {
    position: 'relative',
    marginRight: 12,
  },
  photo: {
    width: 120,
    height: 160,
    borderRadius: 12,
    backgroundColor: COLORS.background,
  },
  removeButton: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  addPhotoButton: {
    width: 120,
    height: 160,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addPhotoText: {
    fontSize: 40,
    color: COLORS.primary,
    marginBottom: 4,
  },
  addPhotoLabel: {
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: '600',
  },
  selectButton: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  selectText: {
    fontSize: 16,
    color: COLORS.text,
  },
  selectPlaceholder: {
    color: COLORS.textLight,
  },
  chevron: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  picker: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    maxHeight: 200,
  },
  pickerItem: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  pickerItemText: {
    fontSize: 16,
    color: COLORS.text,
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
  revenueBox: {
    backgroundColor: '#FFF3E0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  revenueTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  revenueText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  submitButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 16,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  terms: {
    fontSize: 12,
    color: COLORS.textLight,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 24,
  },
});