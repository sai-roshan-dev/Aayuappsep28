import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Animated
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { Audio } from 'expo-av';
import Slider from '@react-native-community/slider';
import { ThemedText } from '@/components/ThemedText';
import { useAddChatMessage, useMessages } from '@/hooks/useChatMessages';
import { formatChatTimestamp } from '@/components/utilities/timestampfomat';
import { useLanguage } from '@/context/LanguageContext';
import { useTextSize } from '@/context/TextSettingsContext';
import { logger } from '@/utils/logger';

// Constants
const MESSAGES_PER_PAGE = 20;
const DEFAULT_TIMEZONE = 'Asia/Kolkata';
const API_URL = 'https://bot.swarnaayu.com/user/settings/';
const TYPING_ANIMATION_DURATION = 300;

// Types
type TextSizeType = 'Small' | 'Medium' | 'Large';

interface MessageType {
  user_message: string;
  bot_response: string;
  timestamp: string;
  channel: string;
  mode: string;
  audio_url: string | null;
}

interface ChatItem {
  type: 'header' | 'message';
  id: string;
  data?: MessageType;
  headerText?: string;
  date?: string;
}

interface FontSizes {
  largeTitle: number;
  title: number;
  subtitle: number;
  body: number;
  caption: number;
  small: number;
}

interface AudioPlayerProps {
  url: string;
}

interface DateHeaderProps {
  text: string;
  textSize: any;
}

// Font configuration
const TEXT_SIZE_MULTIPLIERS: Record<TextSizeType, number> = {
  Small: 0.875,
  Medium: 1.0,
  Large: 1.125,
};

const BASE_FONT_SIZES: FontSizes = {
  largeTitle: 28,
  title: 24,
  subtitle: 18,
  body: 16,
  caption: 14,
  small: 12,
};

const LINE_HEIGHT_RATIOS = {
  largeTitle: 1.25,
  title: 1.33,
  subtitle: 1.33,
  body: 1.375,
  caption: 1.29,
  small: 1.33,
} as const;

// Utility functions
const calculateFontSizes = (textSize: TextSizeType): FontSizes => {
  const multiplier = TEXT_SIZE_MULTIPLIERS[textSize];
  
  return Object.entries(BASE_FONT_SIZES).reduce((acc, [key, value]) => ({
    ...acc,
    [key]: Math.round(value * multiplier),
  }), {} as FontSizes);
};

const createDynamicStyles = (fontSizes: FontSizes) =>
  StyleSheet.create({
    largeTitle: {
      fontSize: fontSizes.largeTitle,
      lineHeight: Math.round(fontSizes.largeTitle * LINE_HEIGHT_RATIOS.largeTitle),
    },
    title: {
      fontSize: fontSizes.title,
      lineHeight: Math.round(fontSizes.title * LINE_HEIGHT_RATIOS.title),
    },
    subtitle: {
      fontSize: fontSizes.subtitle,
      lineHeight: Math.round(fontSizes.subtitle * LINE_HEIGHT_RATIOS.subtitle),
    },
    body: {
      fontSize: fontSizes.body,
      lineHeight: Math.round(fontSizes.body * LINE_HEIGHT_RATIOS.body),
    },
    caption: {
      fontSize: fontSizes.caption,
      lineHeight: Math.round(fontSizes.caption * LINE_HEIGHT_RATIOS.caption),
    },
    small: {
      fontSize: fontSizes.small,
      lineHeight: Math.round(fontSizes.small * LINE_HEIGHT_RATIOS.small),
    },
  });

const formatMillis = (millis: number): string => {
  const totalSeconds = Math.floor(millis / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
};

const getDateKey = (date: Date): string => {
  return date.toDateString();
};

const isValidMessage = (msg: MessageType): boolean => {
  return !!(
    msg &&
    (
      (
        msg.user_message &&
        msg.bot_response &&
        msg.user_message !== "undefined" &&
        msg.bot_response !== "undefined"
      ) ||
      msg.audio_url
    )
  );
};

// WhatsApp-like animated typing dots component
const TypingDots = React.memo(() => {
  const dot1 = useRef(new Animated.Value(0.3)).current;
  const dot2 = useRef(new Animated.Value(0.3)).current;
  const dot3 = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animate = () => {
      Animated.sequence([
        Animated.parallel([
          Animated.timing(dot1, { toValue: 1, duration: TYPING_ANIMATION_DURATION, useNativeDriver: true }),
          Animated.timing(dot2, { toValue: 0.3, duration: TYPING_ANIMATION_DURATION, useNativeDriver: true }),
          Animated.timing(dot3, { toValue: 0.3, duration: TYPING_ANIMATION_DURATION, useNativeDriver: true }),
        ]),
        Animated.parallel([
          Animated.timing(dot1, { toValue: 0.3, duration: TYPING_ANIMATION_DURATION, useNativeDriver: true }),
          Animated.timing(dot2, { toValue: 1, duration: TYPING_ANIMATION_DURATION, useNativeDriver: true }),
          Animated.timing(dot3, { toValue: 0.3, duration: TYPING_ANIMATION_DURATION, useNativeDriver: true }),
        ]),
        Animated.parallel([
          Animated.timing(dot1, { toValue: 0.3, duration: TYPING_ANIMATION_DURATION, useNativeDriver: true }),
          Animated.timing(dot2, { toValue: 0.3, duration: TYPING_ANIMATION_DURATION, useNativeDriver: true }),
          Animated.timing(dot3, { toValue: 1, duration: TYPING_ANIMATION_DURATION, useNativeDriver: true }),
        ]),
      ]).start(() => animate());
    };
    
    animate();
    
    return () => {
      dot1.stopAnimation();
      dot2.stopAnimation();
      dot3.stopAnimation();
    };
  }, [dot1, dot2, dot3]);

  return (
    <View style={styles.dotsContainer}>
      <Animated.View style={[styles.dot, { opacity: dot1 }]} />
      <Animated.View style={[styles.dot, styles.dotSpacing, { opacity: dot2 }]} />
      <Animated.View style={[styles.dot, { opacity: dot3 }]} />
    </View>
  );
});

TypingDots.displayName = 'TypingDots';

// Date Header Component
const DateHeader = React.memo(({ text, textSize }: DateHeaderProps) => (
  <View style={styles.dateHeaderContainer}>
    <View style={styles.dateHeaderBubble}>
      <Text style={[styles.dateHeaderText, textSize.caption]}>{text}</Text>
    </View>
  </View>
));

DateHeader.displayName = 'DateHeader';

const ChatScreen = () => {
  const router = useRouter();
  const { t, language } = useLanguage();
  const { textSize } = useTextSize();
  const flatListRef = useRef<FlatList<ChatItem>>(null);
  const soundRef = useRef<Audio.Sound | null>(null);

  const [newMessage, setNewMessage] = useState('');
  const [page, setPage] = useState(1);
  const [chatItems, setChatItems] = useState<ChatItem[]>([]);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [userTimezone, setUserTimezone] = useState<string>(DEFAULT_TIMEZONE);

  const { data: chatMessages, isLoading } = useMessages();
  const { mutate: addMessage } = useAddChatMessage();

  // Memoized values
  const fontSizes = useMemo(() => calculateFontSizes(textSize), [textSize]);
  const dynamicStyles = useMemo(() => createDynamicStyles(fontSizes), [fontSizes]);

  // Fetch user timezone
  const fetchSettings = useCallback(async () => {
    try {
      const token = await SecureStore.getItemAsync('token');
      
      if (!token) {
        logger.debug('Authentication token not found, using default timezone');
        return;
      }

      const response = await fetch(API_URL, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Token ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch settings');
      }

      const data = await response.json();
      logger.debug('API settings:', data);
      
      if (data.time_zone) {
        setUserTimezone(data.time_zone);
        logger.debug('Timezone updated to:', data.time_zone);
      }
    } catch (error) {
      logger.error('Failed to fetch user timezone:', error);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  // Helper function to convert timestamp to user's timezone
  const convertToUserTimezone = useCallback((timestamp: string): Date => {
    if (!userTimezone) {
      return new Date(timestamp);
    }

    try {
      const date = new Date(timestamp);
      
      const formatter = new Intl.DateTimeFormat('en-CA', {
        timeZone: userTimezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      });

      const parts = formatter.formatToParts(date);
      const year = parts.find(p => p.type === 'year')?.value;
      const month = parts.find(p => p.type === 'month')?.value;
      const day = parts.find(p => p.type === 'day')?.value;
      const hour = parts.find(p => p.type === 'hour')?.value;
      const minute = parts.find(p => p.type === 'minute')?.value;
      const second = parts.find(p => p.type === 'second')?.value;

      return new Date(`${year}-${month}-${day}T${hour}:${minute}:${second}`);
    } catch (error) {
      console.error('Error converting timezone:', error);
      return new Date(timestamp);
    }
  }, [userTimezone]);

  // Function to format date for headers
  const formatDateHeader = useCallback((date: Date): string => {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const dateOnly = new Date(date);
    dateOnly.setHours(0, 0, 0, 0);
    
    const todayOnly = new Date(today);
    todayOnly.setHours(0, 0, 0, 0);
    
    const yesterdayOnly = new Date(yesterday);
    yesterdayOnly.setHours(0, 0, 0, 0);

    if (dateOnly.getTime() === todayOnly.getTime()) {
      return t('today');
    } else if (dateOnly.getTime() === yesterdayOnly.getTime()) {
      return t('yesterday');
    } else {
      const day = date.getDate();
      const month = t(`monthNames.${date.getMonth()}`);
      const year = date.getFullYear();
      return `${day} ${month} ${year}`;
    }
  }, [t]);

  // Group messages by date and create chat items
  useEffect(() => {
    if (!Array.isArray(chatMessages)) return;

    const validMessages = chatMessages.filter(isValidMessage);

    const sorted = [...validMessages].sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );
      
    const totalToShow = page * MESSAGES_PER_PAGE;
    const sliced = sorted.slice(-totalToShow);

    const optimisticMessages = chatMessages.filter((msg) =>
      msg.bot_response === "Typing..."
    );

    const merged = [
      ...sliced,
      ...optimisticMessages.filter(
        (om) => !sliced.some((m) => m.timestamp === om.timestamp)
      ),
    ];

    const grouped: { [key: string]: MessageType[] } = {};
    const dateOrder: string[] = [];

    merged.forEach((message) => {
      const messageDate = convertToUserTimezone(message.timestamp);
      const dateKey = getDateKey(messageDate);
      
      if (!grouped[dateKey]) {
        grouped[dateKey] = [];
        dateOrder.push(dateKey);
      }
      grouped[dateKey].push(message);
    });

    dateOrder.sort((a, b) => new Date(a).getTime() - new Date(b).getTime());

    const items: ChatItem[] = [];
    
    dateOrder.forEach((dateKey) => {
      const messages = grouped[dateKey];
      const firstMessageDate = convertToUserTimezone(messages[0].timestamp);
      const headerText = formatDateHeader(firstMessageDate);
      
      items.push({
        type: 'header',
        id: `header-${dateKey}`,
        headerText,
        date: dateKey,
      });

      messages.forEach((message, index) => {
        items.push({
          type: 'message',
          id: `${message.timestamp}-${index}`,
          data: message,
        });
      });
    });

    setChatItems(items);
    setIsLoadingMore(false);
  }, [chatMessages, page, convertToUserTimezone, formatDateHeader]);

  const handleSend = useCallback(() => {
    if (newMessage.trim() === '') return;
    addMessage(newMessage);
    setNewMessage('');
  }, [newMessage, addMessage]);

  const handleEndReached = useCallback(() => {
    if (chatMessages && page * MESSAGES_PER_PAGE < chatMessages.length) {
      setPage(prev => prev + 1);
      setIsLoadingMore(true);
    }
  }, [chatMessages, page]);

  const handleContentSizeChange = useCallback(() => {
    if (flatListRef.current && chatItems.length > 0) {
      flatListRef.current.scrollToEnd({ animated: true });
    }
  }, [chatItems.length]);

  // AudioPlayer component
  const AudioPlayer = React.memo(({ url }: AudioPlayerProps) => {
    const [sound, setSound] = useState<Audio.Sound | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [duration, setDuration] = useState(0);
    const [position, setPosition] = useState(0);
    const [isSeeking, setIsSeeking] = useState(false);
    const [shouldPlayAfterSeek, setShouldPlayAfterSeek] = useState(false);

    const onPlaybackStatusUpdate = useCallback((status: any) => {
      if (!status.isLoaded) return;
      if (!isSeeking) setPosition(status.positionMillis);
      setDuration(status.durationMillis);
      setIsPlaying(status.isPlaying);
    }, [isSeeking]);

    const loadSound = useCallback(async () => {
      if (sound) return;
      const { sound: newSound, status } = await Audio.Sound.createAsync(
        { uri: url },
        {},
        onPlaybackStatusUpdate
      );
      setSound(newSound);
      soundRef.current = newSound;
      if (status.isLoaded) {
        setDuration(status.durationMillis || 0);
        setPosition(status.positionMillis || 0);
      }
    }, [sound, url, onPlaybackStatusUpdate]);

    const togglePlayPause = useCallback(async () => {
      await loadSound();
      const currentSound = sound;
      if (!currentSound) return;

      const status: any = await currentSound.getStatusAsync();
      if (status.isLoaded && status.isPlaying) {
        await currentSound.pauseAsync();
      } else if (status.isLoaded) {
        await currentSound.playAsync();
      }
    }, [sound, loadSound]);

    const onSeekSliderValueChange = useCallback((value: number) => {
      setIsSeeking(true);
      setPosition(value);
    }, []);

    const onSeekSliderSlidingComplete = useCallback(async (value: number) => {
      if (sound) {
        await sound.setPositionAsync(value);
        setIsSeeking(false);
        if (shouldPlayAfterSeek) {
          await sound.playAsync();
        }
      }
    }, [sound, shouldPlayAfterSeek]);

    const handleSlidingStart = useCallback(() => {
      setShouldPlayAfterSeek(isPlaying);
      if (isPlaying && sound) sound.pauseAsync();
    }, [isPlaying, sound]);

    useEffect(() => {
      loadSound();
      return () => {
        if (soundRef.current) {
          soundRef.current.stopAsync();
          soundRef.current.unloadAsync();
        }
      };
    }, [loadSound]);

    return (
      <View style={styles.audioPlayerContainer}>
        <TouchableOpacity onPress={togglePlayPause} style={styles.audioControlButton}>
          <Ionicons name={isPlaying ? 'pause' : 'play'} size={20} color="#007AFF" style={styles.audioIcon} />
          <ThemedText style={[styles.audioButtonText, dynamicStyles.caption]}>
            {isPlaying ? t('pause') : t('play_audio')}
          </ThemedText>
        </TouchableOpacity>
        
        <Slider
          style={styles.audioSlider}
          minimumValue={0}
          maximumValue={duration}
          value={position}
          onValueChange={onSeekSliderValueChange}
          onSlidingStart={handleSlidingStart}
          onSlidingComplete={onSeekSliderSlidingComplete}
          minimumTrackTintColor="#007AFF"
          maximumTrackTintColor="#ccc"
          thumbTintColor="#007AFF"
        />
        
        <View style={styles.audioTimeContainer}>
          <Text style={[styles.audioTimeText, dynamicStyles.small]}>{formatMillis(position)}</Text>
          <Text style={[styles.audioTimeText, dynamicStyles.small]}>{formatMillis(duration)}</Text>
        </View>
      </View>
    );
  });

  AudioPlayer.displayName = 'AudioPlayer';

  const renderChatItem = useCallback(({ item }: { item: ChatItem }) => {
    if (item.type === 'header') {
      return <DateHeader text={item.headerText || ''} textSize={dynamicStyles} />;
    }

    if (item.type === 'message' && item.data) {
      const message = item.data;
      if (!message.user_message && !message.audio_url) return null;
      
      const timezoneAdjustedDate = convertToUserTimezone(message.timestamp);
      
      return (
        <View style={styles.messagePairContainer}>
          <View style={[styles.messageContainer, styles.myMessageContainer]}>
            <View style={[styles.messageBubble, styles.myMessageBubble]}>
              <View style={styles.messageHeader}>
                {message.audio_url ? (
                  <AudioPlayer url={message.audio_url} />
                ) : (
                  <ThemedText style={[styles.messageText, dynamicStyles.body]}>
                    {message.user_message}
                  </ThemedText>
                )}
              </View>
              <View style={styles.timestampContainer}>
                {message.channel === 'whatsapp' && (
                  <Ionicons name="logo-whatsapp" size={16} color="#0b7d37" style={styles.channelIcon} />
                )}
                <Text style={[styles.timestamp, styles.myTimestamp, dynamicStyles.small]}>
                  {formatChatTimestamp(timezoneAdjustedDate, t, language)}
                </Text>
              </View>
            </View>
          </View>

          {message.bot_response && (
            <View style={[styles.messageContainer, styles.otherMessageContainer]}>
              <View style={[styles.messageBubble, styles.otherMessageBubble]}>
                <View style={styles.messageHeader}>
                  {message.bot_response === "Typing..." ? (
                    <TypingDots />
                  ) : (
                    <ThemedText style={[styles.messageText, dynamicStyles.body]}>
                      {message.bot_response}
                    </ThemedText>
                  )}
                </View>
                {message.bot_response !== "Typing..." && (
                  <View style={styles.timestampContainer}>
                    {message.channel === 'whatsapp' && (
                      <Ionicons name="logo-whatsapp" size={16} color="#0b7d37" style={styles.channelIcon} />
                    )}
                    <Text style={[styles.timestamp, styles.otherTimestamp, dynamicStyles.small]}>
                      {formatChatTimestamp(timezoneAdjustedDate, t, language)}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          )}
        </View>
      );
    }

    return null;
  }, [dynamicStyles, convertToUserTimezone, t, language]);

  const renderListFooter = useCallback(() => {
    return isLoadingMore ? <ActivityIndicator size="large" style={styles.loadingFooter} /> : null;
  }, [isLoadingMore]);

  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  return (
    <View style={styles.container}>
      <View style={styles.navbar}>
        <TouchableOpacity onPress={handleBack} accessibilityLabel={t('go_back')} accessibilityRole="button">
          <Ionicons name="chevron-back-outline" size={28} color="#222" style={styles.backIcon} />
        </TouchableOpacity>
        <ThemedText type="title" style={[styles.navbarTitle, dynamicStyles.title]}>
          {t('history')}
        </ThemedText>
        <View style={styles.navbarSpacer} />
      </View>
      
      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <FlatList
          ref={flatListRef}
          data={chatItems}
          keyExtractor={(item) => item.id}
          renderItem={renderChatItem}
          contentContainerStyle={styles.messagesList}
          onEndReached={handleEndReached}
          onEndReachedThreshold={0.1}
          ListFooterComponent={renderListFooter}
          onContentSizeChange={handleContentSizeChange}
        />

        <View style={styles.inputWrapper}>
          <View style={styles.inputContainer}>
            <TextInput
              style={[styles.input, dynamicStyles.body]}
              value={newMessage}
              onChangeText={setNewMessage}
              placeholder={t('type_message')}
              placeholderTextColor="#999"
              textAlignVertical="center"
            />
            <TouchableOpacity
              style={styles.sendButton}
              onPress={handleSend}
              disabled={newMessage.trim() === ''}
              activeOpacity={0.7}
            >
              <Ionicons name="send" size={18} color="white" />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  navbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 62,
    paddingHorizontal: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  backIcon: {
    marginTop: 0,
  },
  navbarTitle: {
    flex: 1,
    fontWeight: '700',
    color: '#111',
    textAlign: 'center',
  },
  navbarSpacer: {
    width: 28,
  },
  keyboardAvoid: {
    flex: 1,
  },
  messagesList: {
    paddingHorizontal: 15,
    paddingBottom: 10,
  },
  messagePairContainer: {
    marginVertical: 8,
  },
  messageContainer: {
    marginVertical: 2,
    flexDirection: 'row',
  },
  myMessageContainer: {
    justifyContent: 'flex-end',
  },
  otherMessageContainer: {
    justifyContent: 'flex-start',
  },
  messageBubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 20,
    marginVertical: 2,
  },
  myMessageBubble: {
    backgroundColor: 'rgba(79, 70, 229, 0.45)',
    borderBottomRightRadius: 1,
  },
  otherMessageBubble: {
    backgroundColor: '#fff',
    borderBottomLeftRadius: 1,
  },
  messageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  messageText: {
    color: '#000',
  },
  timestampContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  timestamp: {
    marginTop: 2,
  },
  myTimestamp: {
    color: '#666',
    alignSelf: 'flex-end',
  },
  otherTimestamp: {
    color: '#666',
    alignSelf: 'flex-end',
  },
  channelIcon: {
    marginRight: 4,
    marginBottom: -2,
  },
  inputWrapper: {
    backgroundColor: '#f0f0f0',
  },
  inputContainer: {
    flexDirection: 'row',
    padding: 15,
    backgroundColor: '#fff',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    backgroundColor: 'rgba(79, 70, 229, 0.1)',
    borderRadius: 24,
    height: 46,
    paddingHorizontal: 15,
    maxHeight: 100,
  },
  sendButton: {
    marginLeft: 10,
    backgroundColor: '#4f46E5',
    width: 46,
    height: 46,
    borderRadius: 23,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dotsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 20,
    paddingVertical: 2,
    paddingHorizontal: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#888',
  },
  dotSpacing: {
    marginHorizontal: 4,
  },
  dateHeaderContainer: {
    alignItems: 'center',
    marginVertical: 8,
  },
  dateHeaderBubble: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  dateHeaderText: {
    color: '#666',
    fontWeight: '500',
    textAlign: 'center',
  },
  audioPlayerContainer: {
    width: '100%',
  },
  audioControlButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  audioIcon: {
    marginRight: 6,
  },
  audioButtonText: {
    color: '#007AFF',
    fontWeight: 'bold',
  },
  audioSlider: {
    width: '100%',
    height: 20,
  },
  audioTimeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  audioTimeText: {
    fontSize: 10,
  },
  loadingFooter: {
    marginVertical: 8,
  },
});

export default ChatScreen;