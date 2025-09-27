import React, { useState, useEffect } from 'react';
import { View, Text, ActivityIndicator, StyleSheet, TouchableOpacity } from 'react-native';
import VoiceBubble from '@/components/VoiceBubble';
import VoiceActions from '@/components/VoiceActions';
import { useAuthRedirect } from '@/hooks/useAuthCheck';
import { useRouter } from 'expo-router';
import { useBackExit } from '@/hooks/useBackClick';
import { useConversation } from '@11labs/react';
import { getSignedUrl } from '@/utils/api';
// ADD THIS IMPORT - Make sure your LanguageContext path is correct
import { useLanguage } from '@/context/LanguageContext';

// TypeScript type definitions
type VoiceStatus = 'idle' | 'connecting' | 'listening' | 'mic-off' | 'speaking';

export default function AiVoice(): JSX.Element {
  console.log("Ai file rendered");
  
  // ADD THIS LINE - Get the language from context with proper typing
  const languageContext = useLanguage();
  console.log('🔍 Full language context:', languageContext);
  console.log('🔍 Language value from context:', languageContext?.language);
  
  // Extract language with fallback
  const language = languageContext?.language || 'English';
  console.log('🔍 Final language being passed:', language);
  
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [status, setStatus] = useState<VoiceStatus>('idle');
  const router = useRouter();
  useBackExit();
  useAuthRedirect();

  // ✅ TEMPORARY: Force status to "speaking" on mount for Lottie testing
  useEffect(() => {
    setStatus('speaking');
  }, []);

  // ElevenLabs ConvAI conversation hook
  const conversation = useConversation({
    onConnect: () => {
      console.log('Connected to ElevenLabs ConvAI');
      setStatus('listening');
      setIsLoading(false);
    },
    onDisconnect: () => {
      console.log('Disconnected from ElevenLabs ConvAI');
      setStatus('idle');
      setIsLoading(false);
    },
    onMessage: (message) => {
      if (message.source === 'ai') {
        console.log('AI speaking:', message);
        setStatus('speaking');
      } else if (message.source === 'user') {
        console.log('User speaking:', message);
        setStatus('listening');
      }
    },
    onError: (error) => {
      console.error('ConvAI Error:', error);
      setStatus('idle');
      setIsLoading(false);
    },
  });

  const startConversation = async (): Promise<void> => {
    try {
      setIsLoading(true);
      setStatus('connecting');
      
      // Get signed URL from ElevenLabs
      const signedUrl = await getSignedUrl('EIsgvJT3rwoPvRFG6c4n');
      
      // Start the conversation session and capture the conversationId
      const conversationId = await conversation.startSession({
        signedUrl,
        onConnect: () => {
          console.log('Session connected');
          setStatus('listening');
          setIsLoading(false);
        },
        onDisconnect: () => {
          console.log('Session disconnected');
          setStatus('idle');
          setIsLoading(false);
        },
        onError: (error) => {
          console.error('Session error:', error);
          setStatus('idle');
          setIsLoading(false);
        },
      });

      // Log the conversationId to test if you receive it
      console.log('📌 ElevenLabs conversation_id:', conversationId);

    } catch (error) {
      console.error('Failed to start conversation:', error);
      setStatus('idle');
      setIsLoading(false);
    }
  };

  const handleVoiceButtonPress = (): void => {
    if (status === 'idle') {
      startConversation();
    }
    // The conversation will handle disconnection automatically
    // when the user stops speaking or the session ends
  };

  return (
    <View style={styles.container}>
      <View style={styles.bubbleContainer}>
        <TouchableOpacity 
          onPress={handleVoiceButtonPress} 
          disabled={isLoading}
        >
          {/* 👇 Pass forced status for Lottie testing */}
          <VoiceBubble status={status} language={language} />
        </TouchableOpacity>
      </View>

      {isLoading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" />
          <Text style={styles.loadingText}>
            {status === 'connecting' ? 'Connecting to AI...' : 'Processing...'}
          </Text>
        </View>
      )}

      <View style={styles.actionsContainer}>
        <VoiceActions
          status={status}
          onMicToggle={() => {
            if (status === 'mic-off') {
              setStatus('idle');
            } else {
              setStatus('mic-off');
            }
          }}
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
