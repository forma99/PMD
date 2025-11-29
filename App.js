// App.js
import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View, StyleSheet } from 'react-native';

// Configuration
import { supabase, testConnection } from './src/config/supabase';
import { COLORS } from './src/config/constants';

// Screens
import SplashScreen from './src/screens/SplashScreen';
import AuthScreen from './src/screens/AuthScreen';
import HomeScreen from './src/screens/HomeScreen';
import ProfileDetailScreen from './src/screens/ProfileDetailScreen';
import ChatScreen from './src/screens/ChatScreen';
import BuyCreditsScreen from './src/screens/BuyCreditsScreen';
import PaymentScreen from './src/screens/PaymentScreen';
import MyConversationsScreen from './src/screens/MyConversationsScreen';
import CreateProfileScreen from './src/screens/CreateProfileScreen';





const Stack = createStackNavigator();

export default function App() {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState(null);

  useEffect(() => {
    // Fonction asynchrone pour initialiser l'app
    const initializeApp = async () => {
      try {
        // Test de connexion Supabase
        await testConnection();

        // Vérifier si l'utilisateur est déjà connecté
        const { data: { session }, error } = await supabase.auth.getSession();

        if (error) {
          console.error('Erreur session:', error.message);
        }

        setSession(session);
      } catch (error) {
        console.error('Erreur initialisation:', error);
      } finally {
        setLoading(false);
      }
    };

    initializeApp();

    // Écouter les changements d'authentification
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      console.log('Auth state changed:', _event);
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <NavigationContainer>
        <Stack.Navigator
          screenOptions={{
            headerStyle: {
              backgroundColor: COLORS.primary,
            },
            headerTintColor: COLORS.white,
            headerTitleStyle: {
              fontWeight: 'bold',
            },
          }}
        >
          {!session ? (
            // Écrans non authentifiés
            <>
              <Stack.Screen
                name="Splash"
                component={SplashScreen}
                options={{ headerShown: false }}
              />
              <Stack.Screen
                name="Auth"
                component={AuthScreen}
                options={{ headerShown: false }}
              />
            </>
          ) : (
            // Écrans authentifiés
            <>
              <Stack.Screen
                name="Home"
                component={HomeScreen}
                options={{ title: '🌶️ Piment Doux' }}
              />
              <Stack.Screen
                name="ProfileDetail"
                component={ProfileDetailScreen}
                options={{ title: 'Profil' }}
              />
              <Stack.Screen
                name="Chat"
                component={ChatScreen}
                options={({ route }) => ({
                  title: route.params?.profileName || 'Discussion',
                })}
              />
              <Stack.Screen
                name="MyConversations"
                component={MyConversationsScreen}
                options={{ title: '💬 Mes discussions' }}
              />

              <Stack.Screen
  name="CreateProfile"
  component={CreateProfileScreen}
  options={{ title: 'Créer mon profil' }}
/>
              <Stack.Screen
                name="BuyCredits"
                component={BuyCreditsScreen}
                options={{ title: 'Acheter des crédits' }}
              />

              <Stack.Screen
                name="Payment"
                component={PaymentScreen}
                options={{ title: 'Paiement sécurisé' }}
              />
              
            </>
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.white,
  },
});