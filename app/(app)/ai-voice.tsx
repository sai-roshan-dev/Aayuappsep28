import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ActivityIndicator, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useConversation } from '@11labs/react';
import VoiceBubble from '@/components/VoiceBubble';
import VoiceActions from '@/components/VoiceActions';
import { useAuthRedirect } from '@/hooks/useAuthCheck';
import { useBackExit } from '@/hooks/useBackClick';
import { useLanguage } from '@/context/LanguageContext';
import { getSignedUrl } from '@/utils/api';
import { logger } from '@/utils/logger';

// Constants
const AGENT_ID = 'EIsgvJT3rwoPvRFG6c4n';
const DEFAULT_LANGUAGE = 'English';

// Types
type VoiceStatus = 'idle' | 'connecting' | 'listening' | 'mic-off' | 'speaking';

interface ConversationMessage {
  source: 'ai' | 'user';
  [key: string]: any;
}

export default function AiVoice(): JSX.Element {
  const router = useRouter();
  const languageContext = useLanguage();
  const language = languageContext?.language || DEFAULT_LANGUAGE;

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [status, setStatus] = useState<VoiceStatus>('idle');

  useBackExit();
  useAuthRedirect();

  // Conversation event handlers
  const handleConnect = useCallback(() => {
    logger.debug('Connected to ElevenLabs ConvAI');
    setStatus('listening');
    setIsLoading(false);
  }, []);

  const handleDisconnect = useCallback(() => {
    logger.debug('Disconnected from ElevenLabs ConvAI');
    setStatus('idle');
    setIsLoading(false);
  }, []);

  const handleMessage = useCallback((message: ConversationMessage) => {
    if (message.source === 'ai') {
      logger.debug('AI speaking:', message);
      setStatus('speaking');
    } else if (message.source === 'user') {
      logger.debug('User speaking:', message);
      setStatus('listening');
    }
  }, []);

  const handleError = useCallback((error: any) => {
    logger.error('ConvAI Error:', error);
    setStatus('idle');
    setIsLoading(false);
  }, []);

  // ElevenLabs conversation hook
  const conversation = useConversation({
    onConnect: handleConnect,
    onDisconnect: handleDisconnect,
    onMessage: handleMessage,
    onError: handleError,
  });

  // Testing effect - remove in production
  useEffect(() => {
    logger.debug('AiVoice component mounted');
    logger.debug('Language context:', languageContext);
    logger.debug('Selected language:', language);
    
    // Temporary: Force speaking status for Lottie testing
    setStatus('speaking');
  }, [languageContext, language]);

  const startConversation = async (): Promise<void> => {
    try {
      setIsLoading(true);
      setStatus('connecting');
      
      const signedUrl = await getSignedUrl(AGENT_ID);
      
      const conversationId = await conversation.startSession({
        signedUrl,
        onConnect: handleConnect,
        onDisconnect: handleDisconnect,
        onError: handleError,
      });

      logger.debug('ElevenLabs conversation_id:', conversationId);
    } catch (error) {
      logger.error('Failed to start conversation:', error);
      setStatus('idle');
      setIsLoading(false);
    }
  };

  const handleVoiceButtonPress = useCallback((): void => {
    if (status === 'idle') {
      startConversation();
    }
  }, [status]);

  const handleMicToggle = useCallback((): void => {
    setStatus((prevStatus) => 
      prevStatus === 'mic-off' ? 'idle' : 'mic-off'
    );
  }, []);

  const renderLoadingIndicator = () => {
    if (!isLoading) return null;

    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1976D2" />
        <Text style={styles.loadingText}>
          {status === 'connecting' ? 'Connecting to AI...' : 'Processing...'}
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.bubbleContainer}>
        <TouchableOpacity 
          onPress={handleVoiceButtonPress} 
          disabled={isLoading}
          activeOpacity={0.8}
        >
          <VoiceBubble status={status} language={language} />
        </TouchableOpacity>
      </View>

      {renderLoadingIndicator()}

      <View style={styles.actionsContainer}>
        <VoiceActions
          status={status}
          onMicToggle={handleMicToggle}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  bubbleContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
  loadingContainer: {
    alignItems: 'center',
    marginTop: 10,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  actionsContainer: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 10,
  },
});