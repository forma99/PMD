// src/screens/ChatScreen.js
import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { supabase } from '../config/supabase';
import { chatService } from '../services/chatService';

const COLORS = {
  primary: '#FF6B6B',
  secondary: '#4CAF50',
  background: '#F5F5F5',
  white: '#FFFFFF',
  text: '#333333',
  textSecondary: '#666666',
  textLight: '#999999',
  chatBubbleMine: '#FF6B6B',
  chatBubbleOther: '#E0E0E0',
};

export default function ChatScreen({ route, navigation }) {
  const { conversationId, profileName } = route.params;
  
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [conversation, setConversation] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  
  const flatListRef = useRef(null);
  const subscriptionRef = useRef(null);

  useEffect(() => {
    initChat();
    
    return () => {
      // Cleanup : se désabonner
      if (subscriptionRef.current) {
        chatService.unsubscribeFromMessages(subscriptionRef.current);
      }
    };
  }, []);

  const initChat = async () => {
    try {
      // Récupérer l'utilisateur actuel
      const { data: { user } } = await supabase.auth.getUser();
      setCurrentUser(user);

      // Récupérer la conversation
      const { data: conv } = await chatService.getConversation(conversationId);
      setConversation(conv);

      // Charger les messages
      await loadMessages();

      // Marquer comme lus
      await chatService.markMessagesAsRead(conversationId, user.id);

      // S'abonner aux nouveaux messages
      subscriptionRef.current = chatService.subscribeToMessages(
        conversationId,
        handleNewMessage
      );
    } catch (error) {
      console.error('Erreur init chat:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadMessages = async () => {
    const { data } = await chatService.getMessages(conversationId);
    if (data) {
      setMessages(data);
      // Scroll vers le bas après un court délai
      setTimeout(scrollToBottom, 100);
    }
  };

  const handleNewMessage = (newMessage) => {
    setMessages((prev) => [...prev, newMessage]);
    setTimeout(scrollToBottom, 100);
    
    // Si le message vient de l'autre, marquer comme lu
    if (newMessage.sender_id !== currentUser?.id) {
      chatService.markMessagesAsRead(conversationId, currentUser?.id);
    }
  };

  const handleSend = async () => {
    if (!inputText.trim() || !currentUser) return;

    const messageContent = inputText.trim();
    setInputText('');
    setSending(true);

    try {
      const { data, error } = await chatService.sendMessage(
        conversationId,
        currentUser.id,
        messageContent
      );

      if (error) {
        Alert.alert('Erreur', 'Impossible d\'envoyer le message');
        setInputText(messageContent); // Restaurer le texte
      } else {
        // Le message sera ajouté via la subscription
        scrollToBottom();
      }
    } catch (error) {
      console.error('Erreur envoi:', error);
    } finally {
      setSending(false);
    }
  };

  const scrollToBottom = () => {
    if (flatListRef.current && messages.length > 0) {
      flatListRef.current.scrollToEnd({ animated: true });
    }
  };

  const handleUnlockEarly = () => {
    Alert.alert(
      'Débloquer le numéro',
      'Débloquez le numéro maintenant pour 1000 FCFA',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Débloquer',
          onPress: async () => {
            // TODO: Vérifier paiement
            const { error } = await chatService.unlockPhoneEarly(conversationId, currentUser?.id);
            if (!error) {
              Alert.alert('✅ Numéro débloqué !', 'Vous pouvez maintenant voir le numéro');
              initChat(); // Recharger
            }
          },
        },
      ]
    );
  };

  const renderMessage = ({ item, index }) => {
    const isMine = item.sender_id === currentUser?.id;
    const isSystem = item.type === 'system';
    
    if (isSystem) {
      return (
        <View style={styles.systemMessageContainer}>
          <Text style={styles.systemMessage}>{item.content}</Text>
        </View>
      );
    }

    return (
      <View style={[styles.messageContainer, isMine && styles.myMessageContainer]}>
        <View style={[styles.messageBubble, isMine ? styles.myBubble : styles.otherBubble]}>
          <Text style={[styles.messageText, isMine && styles.myMessageText]}>
            {item.content}
          </Text>
          <Text style={[styles.messageTime, isMine && styles.myMessageTime]}>
            {new Date(item.created_at).toLocaleTimeString('fr-FR', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Text>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  const messagesRemaining = conversation?.phone_revealed 
    ? 0 
    : Math.max(0, (conversation?.phone_reveal_threshold || 5) - (conversation?.message_count || 0));

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      {/* Header avec progression */}
      {!conversation?.phone_revealed && messagesRemaining > 0 && (
        <View style={styles.progressHeader}>
          <Text style={styles.progressText}>
            🔒 {messagesRemaining} message{messagesRemaining > 1 ? 's' : ''} restant{messagesRemaining > 1 ? 's' : ''} pour débloquer le numéro
          </Text>
          <TouchableOpacity onPress={handleUnlockEarly}>
            <Text style={styles.unlockEarlyText}>Débloquer maintenant</Text>
          </TouchableOpacity>
        </View>
      )}

      {conversation?.phone_revealed && (
        <View style={styles.unlockedHeader}>
          <Text style={styles.unlockedText}>
            ✅ Numéro débloqué : {conversation.profiles?.phone_number || 'N/A'}
          </Text>
        </View>
      )}

      {/* Liste des messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderMessage}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.messagesList}
        onContentSizeChange={scrollToBottom}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>
              Aucun message encore.{'\n'}Commencez la conversation ! 👋
            </Text>
          </View>
        }
      />

      {/* Input de message */}
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Votre message..."
          value={inputText}
          onChangeText={setInputText}
          multiline
          maxLength={500}
          placeholderTextColor={COLORS.textLight}
        />
        <TouchableOpacity
          style={[styles.sendButton, (!inputText.trim() || sending) && styles.sendButtonDisabled]}
          onPress={handleSend}
          disabled={!inputText.trim() || sending}
        >
          {sending ? (
            <ActivityIndicator size="small" color={COLORS.white} />
          ) : (
            <Text style={styles.sendButtonText}>➤</Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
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
  progressHeader: {
    backgroundColor: '#FFF3E0',
    padding: 12,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  progressText: {
    fontSize: 14,
    color: COLORS.text,
    fontWeight: '600',
    marginBottom: 4,
  },
  unlockEarlyText: {
    fontSize: 13,
    color: COLORS.primary,
    fontWeight: '600',
  },
  unlockedHeader: {
    backgroundColor: '#E8F5E9',
    padding: 12,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  unlockedText: {
    fontSize: 14,
    color: COLORS.secondary,
    fontWeight: '600',
  },
  messagesList: {
    padding: 16,
    paddingBottom: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
  messageContainer: {
    marginBottom: 12,
    flexDirection: 'row',
  },
  myMessageContainer: {
    justifyContent: 'flex-end',
  },
  messageBubble: {
    maxWidth: '75%',
    padding: 12,
    borderRadius: 16,
  },
  myBubble: {
    backgroundColor: COLORS.chatBubbleMine,
    borderBottomRightRadius: 4,
  },
  otherBubble: {
    backgroundColor: COLORS.chatBubbleOther,
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 16,
    color: COLORS.text,
    lineHeight: 22,
  },
  myMessageText: {
    color: COLORS.white,
  },
  messageTime: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 4,
    textAlign: 'right',
  },
  myMessageTime: {
    color: 'rgba(255, 255, 255, 0.8)',
  },
  systemMessageContainer: {
    alignItems: 'center',
    marginVertical: 12,
  },
  systemMessage: {
    fontSize: 13,
    color: COLORS.textSecondary,
    backgroundColor: COLORS.white,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
  },
  inputContainer: {
    flexDirection: 'row',
    padding: 12,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    alignItems: 'center',
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 100,
    backgroundColor: COLORS.background,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 16,
    color: COLORS.text,
    marginRight: 8,
  },
  sendButton: {
    width: 40,
    height: 40,
    backgroundColor: COLORS.primary,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  sendButtonText: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: 'bold',
  },
});