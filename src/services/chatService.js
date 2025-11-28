// src/services/chatService.js
import { supabase } from '../config/supabase';

export const chatService = {
  /**
   * Créer une nouvelle conversation après déblocage
   */
  async createConversation(unlockId, userId, profileId) {
    try {
      const { data, error } = await supabase
        .from('conversations')
        .insert({
          unlock_id: unlockId,
          user_id: userId,
          profile_id: profileId,
          status: 'active',
          phone_revealed: false,
          message_count: 0,
        })
        .select()
        .single();

      if (error) throw error;
      
      console.log('✅ Conversation créée:', data.id);
      return { data, error: null };
    } catch (error) {
      console.error('❌ Erreur création conversation:', error);
      return { data: null, error };
    }
  },

  /**
   * Récupérer une conversation existante
   */
  async getConversation(unlockId) {
    try {
      const { data, error } = await supabase
        .from('conversations')
        .select(`
          *,
          profiles!conversations_profile_id_fkey (
            nickname,
            photos,
            phone_number
          )
        `)
        .eq('unlock_id', unlockId)
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('❌ Erreur récupération conversation:', error);
      return { data: null, error };
    }
  },

  /**
   * Récupérer toutes les conversations d'un utilisateur
   */
  async getUserConversations(userId) {
    try {
      const { data, error } = await supabase
        .from('conversations')
        .select(`
          *,
          profiles!conversations_profile_id_fkey (
            nickname,
            photos,
            availability
          )
        `)
        .eq('user_id', userId)
        .order('last_message_at', { ascending: false });

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('❌ Erreur récupération conversations:', error);
      return { data: null, error };
    }
  },

  /**
   * Envoyer un message
   */
  async sendMessage(conversationId, senderId, content, type = 'text') {
    try {
      const { data, error } = await supabase
        .from('messages')
        .insert({
          conversation_id: conversationId,
          sender_id: senderId,
          content: content,
          type: type,
          is_read: false,
        })
        .select()
        .single();

      if (error) throw error;

      // Vérifier si le seuil de révélation est atteint
      await this.checkPhoneRevealThreshold(conversationId);

      console.log('✅ Message envoyé:', data.id);
      return { data, error: null };
    } catch (error) {
      console.error('❌ Erreur envoi message:', error);
      return { data: null, error };
    }
  },

  /**
   * Récupérer les messages d'une conversation
   */
  async getMessages(conversationId, limit = 50, offset = 0) {
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .eq('is_deleted', false)
        .order('created_at', { ascending: true })
        .range(offset, offset + limit - 1);

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('❌ Erreur récupération messages:', error);
      return { data: null, error };
    }
  },

  /**
   * Marquer les messages comme lus
   */
  async markMessagesAsRead(conversationId, userId) {
    try {
      const { error } = await supabase
        .from('messages')
        .update({ is_read: true })
        .eq('conversation_id', conversationId)
        .neq('sender_id', userId)
        .eq('is_read', false);

      if (error) throw error;
      console.log('✅ Messages marqués comme lus');
      return { error: null };
    } catch (error) {
      console.error('❌ Erreur marquage messages:', error);
      return { error };
    }
  },

  /**
   * Vérifier le seuil de révélation du numéro
   */
  async checkPhoneRevealThreshold(conversationId) {
    try {
      // Récupérer la conversation
      const { data: conversation, error: convError } = await supabase
        .from('conversations')
        .select('*')
        .eq('id', conversationId)
        .single();

      if (convError) throw convError;

      // Si déjà révélé, rien à faire
      if (conversation.phone_revealed) {
        return { revealed: true, error: null };
      }

      // Compter les messages
      const { count, error: countError } = await supabase
        .from('messages')
        .select('*', { count: 'exact', head: true })
        .eq('conversation_id', conversationId)
        .eq('is_deleted', false);

      if (countError) throw countError;

      console.log(`📊 Messages dans la conversation: ${count}/${conversation.phone_reveal_threshold}`);

      // Si le seuil est atteint, révéler le numéro
      if (count >= conversation.phone_reveal_threshold) {
        const { error: updateError } = await supabase
          .from('conversations')
          .update({
            phone_revealed: true,
            phone_revealed_at: new Date().toISOString(),
          })
          .eq('id', conversationId);

        if (updateError) throw updateError;

        console.log('🔓 Numéro révélé automatiquement !');
        
        // Envoyer un message système
        await this.sendMessage(
          conversationId,
          'system',
          '🎉 Le numéro de téléphone a été révélé ! Vous pouvez maintenant contacter directement.',
          'system'
        );

        return { revealed: true, error: null };
      }

      return { revealed: false, remaining: conversation.phone_reveal_threshold - count, error: null };
    } catch (error) {
      console.error('❌ Erreur vérification seuil:', error);
      return { revealed: false, error };
    }
  },

  /**
   * Débloquer le numéro de manière anticipée (payant)
   */
  async unlockPhoneEarly(conversationId, userId) {
    try {
      // TODO: Vérifier le paiement (1000 FCFA ou 0.5 crédit)
      
      const { error } = await supabase
        .from('conversations')
        .update({
          phone_revealed: true,
          phone_revealed_at: new Date().toISOString(),
        })
        .eq('id', conversationId);

      if (error) throw error;

      // Envoyer un message système
      await this.sendMessage(
        conversationId,
        'system',
        '🔓 Numéro débloqué de manière anticipée !',
        'system'
      );

      console.log('🔓 Numéro débloqué (payant)');
      return { error: null };
    } catch (error) {
      console.error('❌ Erreur déblocage anticipé:', error);
      return { error };
    }
  },

  /**
   * S'abonner aux nouveaux messages (temps réel)
   */
  subscribeToMessages(conversationId, callback) {
    const subscription = supabase
      .channel(`messages:${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          console.log('📨 Nouveau message reçu:', payload.new);
          callback(payload.new);
        }
      )
      .subscribe();

    return subscription;
  },

  /**
   * Se désabonner des messages
   */
  unsubscribeFromMessages(subscription) {
    if (subscription) {
      supabase.removeChannel(subscription);
      console.log('🔌 Déconnexion du chat');
    }
  },

  /**
   * Supprimer un message
   */
  async deleteMessage(messageId, userId) {
    try {
      // Vérifier que l'utilisateur est l'expéditeur
      const { data: message, error: fetchError } = await supabase
        .from('messages')
        .select('sender_id')
        .eq('id', messageId)
        .single();

      if (fetchError) throw fetchError;

      if (message.sender_id !== userId) {
        throw new Error('Non autorisé à supprimer ce message');
      }

      // Marquer comme supprimé (soft delete)
      const { error } = await supabase
        .from('messages')
        .update({ is_deleted: true })
        .eq('id', messageId);

      if (error) throw error;

      console.log('🗑️ Message supprimé');
      return { error: null };
    } catch (error) {
      console.error('❌ Erreur suppression message:', error);
      return { error };
    }
  },

  /**
   * Archiver une conversation
   */
  async archiveConversation(conversationId, userId) {
    try {
      const { error } = await supabase
        .from('conversations')
        .update({ status: 'archived' })
        .eq('id', conversationId)
        .eq('user_id', userId);

      if (error) throw error;

      console.log('📦 Conversation archivée');
      return { error: null };
    } catch (error) {
      console.error('❌ Erreur archivage conversation:', error);
      return { error };
    }
  },
};