import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, Platform, Text } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Audio } from 'expo-av';
import * as SecureStore from 'expo-secure-store';
import ConvAiDOMComponent from '@/components/ConvAi';
import GradientBackground from '@/components/GradientBackground';
import { useLanguage } from '@/context/LanguageContext';
import { useTextSize } from '@/context/TextSettingsContext';
import { logger } from '@/utils/logger';
import { useBackExit } from '@/hooks/useBackClick';
import tools from '@/utils/tools';
import "../../global.css";

// Constants
const API_BASE_URL = 'https://bot.swarnaayu.com';
const SETTINGS_CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

// Types
type VoiceStatus = 'idle' | 'connecting' | 'listening' | 'mic-off' | 'speaking';
type PermissionStatus = 'undetermined' | 'granted' | 'denied';

interface OpeningMessageResponse {
  openingMessage: string;
  summary: string;
}

interface UserSettings {
  cultural_preference: string;
}

// API functions
const fetchUserSettings = async (token: string): Promise<UserSettings | null> => {
  try {
    const response = await fetch(`${API_BASE_URL}/user/settings/`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Token ${token}`,
      },
    });

    if (response.ok) {
      const data = await response.json();
      logger.debug('User settings fetched:', data);
      return data;
    } else {
      logger.error('Failed to fetch settings:', response.status);
      return null;
    }
  } catch (error) {
    logger.error('Error fetching user settings:', error);
    return null;
  }
};

const fetchOpeningMessage = async (token: string): Promise<OpeningMessageResponse> => {
  try {
  logger.debug('Fetching opening message...');
    
    const response = await fetch(`${API_BASE_URL}/conversation/opening-message/`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Token ${token}`,
      },
    });

    if (response.ok) {
  const data = await response.json();
  logger.debug('Opening message fetched:', data);
      
      return {
        openingMessage: data.opening_message || '',
        summary: data.summary || '',
      };
    } else {
      logger.error('Failed to fetch opening message:', response.status);
      return { openingMessage: '', summary: '' };
    }
  } catch (error) {
    logger.error('Error fetching opening message:', error);
    return { openingMessage: '', summary: '' };
  }
};

const testFetchChat = async (conversationId: string, token: string): Promise<void> => {
  try {
    const response = await fetch(`${API_BASE_URL}/conversation/chat/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Token ${token}`,
      },
      body: JSON.stringify({
        message: 'hi',
        mode: 'voice',
        conversation_id: conversationId,
      }),
    });

    logger.debug('Test fetch status:', response.status);
    const text = await response.text();
    logger.debug('Test fetch response:', text);
  } catch (error) {
    logger.error('Test fetch failed:', error);
  }
};

// Cache helper functions
const shouldUseCachedSettings = async (): Promise<boolean> => {
  const settingsJustUpdated = await SecureStore.getItemAsync('settings_just_updated');
  const updateTimestamp = await SecureStore.getItemAsync('settings_update_timestamp');
  
  if (settingsJustUpdated === 'true' && updateTimestamp) {
    const timeDiff = Date.now() - parseInt(updateTimestamp, 10);
    return timeDiff < SETTINGS_CACHE_DURATION;
  }
  
  return false;
};

const clearCacheFlags = async (): Promise<void> => {
  await SecureStore.deleteItemAsync('settings_just_updated');
  await SecureStore.deleteItemAsync('settings_update_timestamp');
};

export default function App() {
  const { language } = useLanguage();
  const { textSize, getFontSize } = useTextSize();

  const [userName, setUserName] = useState<string>('');
  const [phoneNumber, setPhoneNumber] = useState<string>('');
  const [status, setStatus] = useState<VoiceStatus>('idle');
  const [permissionStatus, setPermissionStatus] = useState<PermissionStatus>('undetermined');
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [culturalPreference, setCulturalPreference] = useState<string>('');
  const [accent, setAccent] = useState<string>('default');
  const [isSettingsLoaded, setIsSettingsLoaded] = useState<boolean>(false);
  const [openingMessage, setOpeningMessage] = useState<string>('');
  const [summary, setSummary] = useState<string>('');

  useBackExit();

  // Initialize data on mount
  useEffect(() => {
  logger.debug('Language from context:', language);
  logger.debug('TextSize from context:', textSize);
  logger.debug('Font size value:', getFontSize());

    initializeApp();
  }, []);

  // Refresh cultural preference and accent on focus
  useFocusEffect(
    useCallback(() => {
      refreshCachedSettings();
    }, [])
  );

  const initializeApp = async () => {
    await getUserDetails();
    await loadUserSettings();
    await loadOpeningMessage();
    await checkMicPermission();
    await getAuthToken();
  };

  const getUserDetails = async () => {
    const cachedName = await SecureStore.getItemAsync('name');
    const cachedPhone = await SecureStore.getItemAsync('phone_number');
    
    if (cachedName) setUserName(cachedName);
    if (cachedPhone) setPhoneNumber(cachedPhone);
  };

  const loadUserSettings = async () => {
  logger.debug('Loading user settings...');
    
    try {
      const token = await SecureStore.getItemAsync('token');
      
      if (!token) {
  logger.debug('No token available');
        setIsSettingsLoaded(true);
        return;
      }

      // Check if we should use cached settings
      const useCached = await shouldUseCachedSettings();
      
      if (useCached) {
  logger.debug('Using cached settings');
        const cachedPreference = await SecureStore.getItemAsync('cultural_preference');
        
        if (cachedPreference) {
          setCulturalPreference(cachedPreference);
          logger.debug('Cultural preference loaded from cache:', cachedPreference);
        }
        
        setIsSettingsLoaded(true);
        await clearCacheFlags();
        return;
      }

      // Fetch fresh settings from API
      const settings = await fetchUserSettings(token);
      
      if (settings) {
        const preference = settings.cultural_preference;
        setCulturalPreference(preference);
  logger.debug('Cultural preference set:', preference);
        
        // Cache the preference
        await SecureStore.setItemAsync('cultural_preference', preference);
      }

      setIsSettingsLoaded(true);
    } catch (error) {
    logger.error('Error loading user settings:', error);
      setIsSettingsLoaded(true);
    }
  };

  const loadOpeningMessage = async () => {
    try {
      const token = await SecureStore.getItemAsync('token');
      
      if (!token) {
  logger.debug('No token available for opening message');
        return;
      }

      const { openingMessage: msg, summary: sum } = await fetchOpeningMessage(token);
      setOpeningMessage(msg);
      setSummary(sum);
    } catch (error) {
  logger.error('Error loading opening message:', error);
    }
  };

  const refreshCachedSettings = async () => {
    const cachedPreference = await SecureStore.getItemAsync('cultural_preference');
    const cachedAccent = await SecureStore.getItemAsync('accent');
    
    if (cachedPreference && cachedPreference !== culturalPreference) {
      logger.debug('Refreshing cultural preference from cache:', cachedPreference);
      setCulturalPreference(cachedPreference);
    }
    
    if (cachedAccent && cachedAccent !== accent) {
      logger.debug('Refreshing accent from cache:', cachedAccent);
      setAccent(cachedAccent);
    }
  };

  const getAuthToken = async () => {
    const token = await SecureStore.getItemAsync('token');
    if (token) {
      setAuthToken(token);
    }
  };

  const checkMicPermission = async () => {
    const { status } = await Audio.getPermissionsAsync();
    setPermissionStatus(status);
  };

  const handleTestFetch = useCallback(async (conversationId: string) => {
    if (authToken) {
      await testFetchChat(conversationId, authToken);
    }
  }, [authToken]);

  const handleFetchOpeningMessage = useCallback(async () => {
    if (authToken) {
      const { openingMessage: msg, summary: sum } = await fetchOpeningMessage(authToken);
      setOpeningMessage(msg);
      setSummary(sum);
      return { openingMessage: msg, summary: sum };
    }
    return { openingMessage: '', summary: '' };
  }, [authToken]);

  const renderStatusIndicator = () => {
    if (status !== 'speaking' && status !== 'listening') {
      return null;
    }

    return (
      <View style={styles.statusContainer}>
        <Text style={styles.statusText}>
          {status === 'speaking' ? 'Speaking' : 'Listening'}
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <GradientBackground />
      
      {renderStatusIndicator()}

      <View style={styles.domComponentContainer}>
        <ConvAiDOMComponent
          dom={{ style: styles.domComponent }}
          language={language}
          textSize={textSize}
          getFontSize={getFontSize}
          permissionStatus={permissionStatus}
          checkMicPermission={checkMicPermission}
          platform={Platform.OS}
          user_name={userName}
          phone_number={phoneNumber}
          auth_token={authToken}
          get_battery_level={tools.get_battery_level}
          change_brightness={tools.change_brightness}
          flash_screen={tools.flash_screen}
          status={status}
          setStatus={setStatus}
          cult={culturalPreference}
          isSettingsLoaded={isSettingsLoaded}
          openingMessage={openingMessage}
          summary={summary}
          testFetch={handleTestFetch}
          fetchOpeningMessage={handleFetchOpeningMessage}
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
  },
  domComponentContainer: {
    width: 800,
    height: 700,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  domComponent: {
    width: 600,
    height: 500,
  },
  statusContainer: {
    position: 'absolute',
    top: 40,
    right: 20,
    zIndex: 2,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  statusText: {
    fontWeight: 'bold',
    color: '#007BFF',
    fontSize: 16,
  },
});