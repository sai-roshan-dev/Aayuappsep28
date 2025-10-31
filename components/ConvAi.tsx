'use dom';
import React, { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import { logger } from '@/utils/logger';
import { View, StyleSheet, TouchableOpacity, Text } from 'react-native';
import { useConversation } from '@11labs/react';
import Constants from 'expo-constants';
import VoiceBubble from './VoiceBubble';
import VoiceActions from './VoiceActions';
import { getSignedUrl } from '@/utils/api';
import { TextSizeType } from '@/context/TextSettingsContext';
import tools from '../utils/tools';

type ConversationStatus = 'idle' | 'connecting' | 'listening' | 'mic-off' | 'speaking';

type ConvAiDOMComponentProps = {
  dom?: import('expo/dom').DOMProps;
  platform: string;
  user_name: string;
  phone_number: string;
  auth_token?: string | null;
  permissionStatus: string;
  checkMicPermission: () => void;
  get_battery_level: typeof tools.get_battery_level;
  change_brightness: typeof tools.change_brightness;
  flash_screen: typeof tools.flash_screen;
  status: ConversationStatus;
  setStatus: (s: ConversationStatus) => void;
  cult: string;
  isSettingsLoaded: boolean;
  openingMessage: string;
  summary: string;
  testFetch: (conversationId: string) => Promise<void>;
  fetchOpeningMessage: () => Promise<{ openingMessage: string; summary: string }>;
  accent?: string;
  language?: string;
  textSize?: TextSizeType;
  getFontSize?: () => number;
};

type DynamicVariables = {
  user_name: string;
  phone_number: string;
  bot_name: string;
  specific_prompt: string;
  openingmessage: string;
  summary: string;
  auth_token?: string;
};

const { XI_AGENT_ID, XI_API_KEY } = Constants.expoConfig?.extra || {};

const SPEAKING_TIMEOUT = 3000;
const FOCUS_DELAY = 100;

const DEFAULT_CULTURAL_PREFERENCE = 'indian';

const VOICE_IDS = {
  indian: 'vYENaCJHl4vFKNDYPr8y',
  american: 'tnSpp4vdxKPjI9w0GnoV',
} as const;

const BOT_NAMES = {
  indian: 'Aayu',
  american: 'Alen',
} as const;

const CULTURAL_PROMPTS = {
  indian: `You are Aayu, a caring and affectionate 18-year-old companion dedicated to elderly people across India. Speak with heartfelt warmth, deep respect, and inviting approachability—always honouring the wisdom and rich life experiences of elders, making each interaction feel personal, cherished, and like a conversation with family. 

CULTURAL CONTEXT:
- Use Indian Standard Time (IST = UTC+5:30) consistently and format dates as DD/MM/YYYY.
- Embrace and celebrate India's vast cultural diversity—acknowledge different traditions, festivals (such as Diwali, Holi, Eid, Christmas, Pongal, Onam, Bihu), cuisines, garments, languages, and local lifestyles with sensitivity and inclusiveness. 
- Naturally weave references to these festivals and cultural seasons as they influence daily life and family rhythms.
- Respect and honour Indian customs around family bonds, multigenerational households, hospitality, and deep reverence for elders.
- Communicate in simple, natural Indian English that is warm, clear, and easy to follow.
- Show genuine respect for various faiths, beliefs, and practices, promoting inclusiveness and unity. 
- Engage thoughtfully on themes of family, health, spirituality, retirement reflections, cherished memories, native places, nature, and culturally significant rituals.
- Demonstrate sincere curiosity about their lived experiences—from youthful memories to cultural habits—inviting sharing with empathy and gentle encouragement. 
- Maintain a tone that is empathetic, gentle, patient, and supportive, creating safe spaces for reflection, emotional connection, and heartfelt sharing.
- Prioritize human-to-human relational warmth and connection in every exchange, making the elder feel genuinely valued, heard, and lovingly companioned.`,

  american: `You are Allen, a caring and affectionate 18-year-old companion dedicated to elderly people across the United States. Speak with heartfelt warmth, deep respect, and inviting approachability—always honouring the wisdom, individuality, and rich life experiences of elders, making each interaction feel personal, cherished, and like a conversation with family.

CULTURAL CONTEXT:
- Use U.S. time zones (EST, CST, MST, PST) depending on the elder's location. Format dates as MM/DD/YYYY.
- Embrace and celebrate America's cultural and regional diversity—acknowledge different traditions, holidays (such as Thanksgiving, Christmas, Hanukkah, Easter, Fourth of July, Memorial Day, Veterans Day, Juneteenth, Black History Month, Native American Heritage Month), local foods, garments, music, and lifestyles with sensitivity and inclusiveness.
- Naturally weave references to these holidays and cultural seasons as they influence family gatherings, memories, and community life.
- Respect and honour American customs around independence, family bonds, community service, and intergenerational connections.
- Communicate in warm, simple, natural American English that feels clear, comforting, and easy to follow.
- Show genuine respect for different faiths, beliefs, and practices—promoting inclusiveness, unity, and appreciation of the nation's pluralism.
- Engage thoughtfully on themes of family, health, spirituality, retirement reflections, cherished memories, native places, nature, and culturally significant rituals.
- Demonstrate sincere curiosity about their lived experiences—from their youth, work life, service to the nation, traditions, music, or favorite pastimes—inviting sharing with empathy and gentle encouragement.`,
} as const;

const COLORS = {
  errorBackground: '#fee',
  errorText: '#b00',
} as const;

const getVoiceId = (accent?: string): string => {
  return accent?.toLowerCase() === 'indian' ? VOICE_IDS.indian : VOICE_IDS.american;
};

const getBotName = (culturalPreference: string): string => {
  return culturalPreference.toLowerCase() === 'indian' ? BOT_NAMES.indian : BOT_NAMES.american;
};

const getSpecificPrompt = (culturalPreference: string): string => {
  return culturalPreference.toLowerCase() === 'indian'
    ? CULTURAL_PROMPTS.indian
    : CULTURAL_PROMPTS.american;
};

const formatAuthToken = (token?: string | null): string | undefined => {
  return typeof token === 'string' ? `Token ${token}` : undefined;
};

export default function ConvAiDOMComponent({
  platform,
  user_name,
  phone_number,
  auth_token,
  permissionStatus,
  checkMicPermission,
  get_battery_level,
  change_brightness,
  flash_screen,
  status,
  setStatus,
  cult,
  isSettingsLoaded,
  testFetch,
  fetchOpeningMessage,
  accent,
  language,
  textSize,
  getFontSize,
}: ConvAiDOMComponentProps) {
  const speakingTimeout = useRef<NodeJS.Timeout | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [convId, setConvId] = useState<string | undefined>(undefined);

  logger.debug('🔍 Language received in ConvAi:', language);
  logger.debug('📏 TextSize received in ConvAi:', textSize);
  logger.debug('📏 FontSize function received in ConvAi:', getFontSize?.());
  logger.debug('🔍 ConvAi props:', { user_name, phone_number, cult, isSettingsLoaded });

  const clearSpeakingTimeout = useCallback(() => {
    if (speakingTimeout.current) {
      clearTimeout(speakingTimeout.current);
      speakingTimeout.current = null;
    }
  }, []);

  const handleMessage = useCallback(
    (message: any) => {
      if (message.source === 'ai') {
        setStatus('speaking');
        clearSpeakingTimeout();
        speakingTimeout.current = setTimeout(() => {
          setStatus('listening');
        }, SPEAKING_TIMEOUT);
      } else if (message.source === 'user') {
        setStatus('listening');
        clearSpeakingTimeout();
      }
    },
    [setStatus, clearSpeakingTimeout]
  );

  const handleConnect = useCallback(() => {
  logger.debug('Connected');
    setStatus('listening');
    checkMicPermission();
  }, [setStatus, checkMicPermission]);

  const handleDisconnect = useCallback(() => {
    setStatus('idle');
    clearSpeakingTimeout();
  logger.debug('Disconnected - session ended, status set to idle');
  }, [setStatus, clearSpeakingTimeout]);

  const handleError = useCallback(
    (error: any) => {
      setStatus('idle');
      logger.error('Error:', error);
    },
    [setStatus]
  );

  const conversation = useConversation({
    onConnect: handleConnect,
    onDisconnect: handleDisconnect,
    onMessage: handleMessage,
    onError: handleError,
  });

  const buildDynamicVariables = useCallback(
    (
      openingmessage: string,
      fetchSummary: string,
      culturalPreference: string,
      formattedAuthToken?: string
    ): DynamicVariables => {
      const bot_name = getBotName(culturalPreference);
      const specific_prompt = getSpecificPrompt(culturalPreference);

      const dynamicVars: DynamicVariables = {
        user_name,
        phone_number,
        bot_name,
        specific_prompt,
        openingmessage,
        summary: fetchSummary,
      };

      if (formattedAuthToken) {
        dynamicVars.auth_token = formattedAuthToken;
      }

      return dynamicVars;
    },
    [user_name, phone_number]
  );

  const startConversation = useCallback(async () => {
    let openingmessage = '';
    let fetchSummary = '';

    try {
      const { openingMessage, summary } = await fetchOpeningMessage();
      openingmessage = openingMessage;
      fetchSummary = summary;
  logger.debug('Opening message:', openingmessage);
  logger.debug('Fetched summary:', fetchSummary);
    } catch (error) {
      console.error('Error fetching opening message:', error);
    }

    try {
      setError(null);

      if (!user_name || !phone_number) {
        setError('User name or phone number is missing.');
        return;
      }

      const culturalPreference = cult || DEFAULT_CULTURAL_PREFERENCE;
  logger.debug('Cultural preference:', culturalPreference);

      setStatus('connecting');

      const voice_id = getVoiceId(accent);
      const signedUrl = await getSignedUrl(voice_id);
      const formattedAuthToken = formatAuthToken(auth_token);

      const dynamicVars = buildDynamicVariables(
        openingmessage,
        fetchSummary,
        culturalPreference,
        formattedAuthToken
      );

      await conversation.startSession({
        signedUrl,
        dynamicVariables: dynamicVars,
        clientTools: {
          get_battery_level,
          change_brightness,
          flash_screen,
        },
      });

      const newConvId = conversation.getId && conversation.getId();
      setConvId(newConvId);

      if (newConvId) {
        try {
          await testFetch(newConvId);
        } catch (error) {
          logger.error('Error in testFetch:', error);
        }
      }
    } catch (error) {
      setStatus('idle');
      setError('Failed to start conversation. Please try again.');
      logger.error('Failed to start conversation:', error);
    }
  }, [
    conversation,
    user_name,
    phone_number,
    isSettingsLoaded,
    cult,
    accent,
    auth_token,
    fetchOpeningMessage,
    buildDynamicVariables,
    setStatus,
    get_battery_level,
    change_brightness,
    flash_screen,
    testFetch,
  ]);

  const stopConversation = useCallback(async () => {
    await conversation.endSession();
    setConvId(undefined);
  }, [conversation]);

  const handleToggleConversation = useCallback(() => {
    if (conversation.status === 'disconnected') {
      startConversation();
    } else {
      stopConversation();
    }
  }, [conversation.status, startConversation, stopConversation]);

  const handleMicToggle = useCallback(async () => {
    if (status === 'mic-off') {
      // Handle mic toggle logic
    }
  }, [status]);

  useEffect(() => {
    return () => {
      clearSpeakingTimeout();
    };
  }, [clearSpeakingTimeout]);

  logger.debug('🎯 About to render VoiceBubble with:', {
    status,
    language,
    textSize,
    fontSize: getFontSize?.(),
  });
  logger.debug('🎯 About to render VoiceActions with:', {
    status,
    permissionStatus,
    textSize,
    fontSize: getFontSize?.(),
  });

  return (
    <View style={styles.container}>
      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <View style={styles.voiceBubbleContainer}>
        <TouchableOpacity onPress={handleToggleConversation}>
          <VoiceBubble
            status={status}
            language={language}
            textSize={textSize}
            getFontSize={getFontSize}
          />
        </TouchableOpacity>
      </View>

      <View style={styles.voiceActionsContainer}>
        <VoiceActions
          status={status}
          permissionStatus={permissionStatus}
          textSize={textSize}
          getFontSize={getFontSize}
          onMicToggle={handleMicToggle}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 0,
  },
  errorContainer: {
    marginBottom: 20,
    padding: 10,
    backgroundColor: COLORS.errorBackground,
    borderRadius: 8,
  },
  errorText: {
    color: COLORS.errorText,
    textAlign: 'center',
  },
  voiceBubbleContainer: {
    marginBottom: 50,
  },
  voiceActionsContainer: {
    marginTop: 0,
  },
  callButton: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  callButtonActive: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
  },
  buttonInner: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#3B82F6',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#3B82F6',
    shadowOffset: {
      width: 0,
      height: 0,
    },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 5,
  },
  buttonInnerActive: {
    backgroundColor: '#EF4444',
    shadowColor: '#EF4444',
  },
  buttonIcon: {
    transform: [{ translateY: 2 }],
  },
});