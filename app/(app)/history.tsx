import React, { useEffect, useRef, useState, useMemo } from 'react';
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
import { useAddChatMessage, useMessages } from '@/hooks/useChatMessages';
import { formatChatTimestamp } from '@/components/utilities/timestampfomat';
import { Audio } from 'expo-av';
import Slider from '@react-native-community/slider';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { useLanguage } from '@/context/LanguageContext';
import { useTextSize } from '@/context/TextSettingsContext';
import { ThemedText } from '@/components/ThemedText';

type MessageType = {
  user_message: string;
  bot_response: string;
  timestamp: string;
  channel: string;
  mode: string;
  audio_url: string | null;
};

type ChatItem = {
  type: 'header' | 'message';
  id: string;
  data?: MessageType;
  headerText?: string;
  date?: string;
};

const MESSAGES_PER_PAGE = 20;

// WhatsApp-like animated typing dots component
const TypingDots = () => {
  const dot1 = useRef(new Animated.Value(0.3)).current;
  const dot2 = useRef(new Animated.Value(0.3)).current;
  const dot3 = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animate = () => {
      Animated.sequence([
        Animated.parallel([
          Animated.timing(dot1, { toValue: 1, duration: 300, useNativeDriver: true }),
          Animated.timing(dot2, { toValue: 0.3, duration: 300, useNativeDriver: true }),
          Animated.timing(dot3, { toValue: 0.3, duration: 300, useNativeDriver: true }),
        ]),
        Animated.parallel([
          Animated.timing(dot1, { toValue: 0.3, duration: 300, useNativeDriver: true }),
          Animated.timing(dot2, { toValue: 1, duration: 300, useNativeDriver: true }),
          Animated.timing(dot3, { toValue: 0.3, duration: 300, useNativeDriver: true }),
        ]),
        Animated.parallel([
          Animated.timing(dot1, { toValue: 0.3, duration: 300, useNativeDriver: true }),
          Animated.timing(dot2, { toValue: 0.3, duration: 300, useNativeDriver: true }),
          Animated.timing(dot3, { toValue: 1, duration: 300, useNativeDriver: true }),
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
      <Animated.View style={[styles.dot, { opacity: dot2, marginHorizontal: 4 }]} />
      <Animated.View style={[styles.dot, { opacity: dot3 }]} />
    </View>
  );
};

// Date Header Component
const DateHeader = ({ text, textSize }: { text: string; textSize: any }) => (
  <View style={styles.dateHeaderContainer}>
    <View style={styles.dateHeaderBubble}>
      <Text style={[styles.dateHeaderText, textSize.caption]}>{text}</Text>
    </View>
  </View>
);

const ChatScreen = () => {
  const [newMessage, setNewMessage] = useState('');
  const [page, setPage] = useState(1);
  const [chatItems, setChatItems] = useState<ChatItem[]>([]);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [userTimezone, setUserTimezone] = useState<string>('Asia/Kolkata');
  const flatListRef = useRef<FlatList<ChatItem>>(null);
  const soundRef = useRef<Audio.Sound | null>(null);
  const router = useRouter();
  const { t, language } = useLanguage();
  const { textSize } = useTextSize();

  const { data: chatMessages, isLoading } = useMessages();
  const { mutate: addMessage } = useAddChatMessage();

  // Dynamic font calculation system
  const fontSizes = useMemo(() => {
    const multipliers = {
      Small: 0.875,
      Medium: 1.0,
      Large: 1.125,
    };
    
    const multiplier = multipliers[textSize];
    
    const baseSizes = {
      largeTitle: 28,
      title: 24,
      subtitle: 18,
      body: 16,
      caption: 14,
      small: 12,
    };
    
    return {
      largeTitle: Math.round(baseSizes.largeTitle * multiplier),
      title: Math.round(baseSizes.title * multiplier),
      subtitle: Math.round(baseSizes.subtitle * multiplier),
      body: Math.round(baseSizes.body * multiplier),
      caption: Math.round(baseSizes.caption * multiplier),
      small: Math.round(baseSizes.small * multiplier),
    };
  }, [textSize]);

  // Dynamic styles with line heights
  const dynamicStyles = useMemo(() => StyleSheet.create({
    largeTitle: {
      fontSize: fontSizes.largeTitle,
      lineHeight: Math.round(fontSizes.largeTitle * 1.25),
    },
    title: {
      fontSize: fontSizes.title,
      lineHeight: Math.round(fontSizes.title * 1.33),
    },
    subtitle: {
      fontSize: fontSizes.subtitle,
      lineHeight: Math.round(fontSizes.subtitle * 1.33),
    },
    body: {
      fontSize: fontSizes.body,
      lineHeight: Math.round(fontSizes.body * 1.375),
    },
    caption: {
      fontSize: fontSizes.caption,
      lineHeight: Math.round(fontSizes.caption * 1.29),
    },
    small: {
      fontSize: fontSizes.small,
      lineHeight: Math.round(fontSizes.small * 1.33),
    },
  }), [fontSizes]);

  // Fetch user timezone from settings API
  const fetchSettings = async () => {
    try {
      const token = await SecureStore.getItemAsync('token');
      if (!token) {
        console.log('Authentication token not found, using default timezone');
        return;
      }

      const response = await fetch('https://bot.swarnaayu.com/user/settings/', {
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
      console.log('API settings:', data);
      
      if (data.time_zone) {
        setUserTimezone(data.time_zone);
        console.log('Timezone updated to:', data.time_zone);
      }
    } catch (error) {
      console.error('Failed to fetch user timezone:', error);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  // Helper function to convert timestamp to user's timezone
  const convertToUserTimezone = (timestamp: string): Date => {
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
  };

  // Function to format date for headers
  const formatDateHeader = (date: Date): string => {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    // Reset hours for comparison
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
      // Format as "23 December 2024" style
      const day = date.getDate();
      const month = t(`monthNames.${date.getMonth()}`);
      const year = date.getFullYear();
      return `${day} ${month} ${year}`;
    }
  };

  // Function to get date key for grouping
  const getDateKey = (date: Date): string => {
    return date.toDateString(); // Returns format like "Mon Dec 23 2024"
  };

  // Group messages by date and create chat items in chronological order
  useEffect(() => {
    if (!Array.isArray(chatMessages)) return;

    const validMessages = chatMessages.filter(msg =>
      msg &&
      (
        (
          msg.user_message &&
          msg.bot_response &&
          msg.user_message !== "undefined" &&
          msg.bot_response !== "undefined"
        )
        ||
        msg.audio_url
      )
    );

    // Sort in chronological order (oldest first)
    const sorted = [...validMessages].sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );
      
    const totalToShow = page * MESSAGES_PER_PAGE;
    const sliced = sorted.slice(-totalToShow); // Take from the end to show newest messages

    const optimisticMessages = chatMessages.filter((msg) =>
      msg.bot_response === "Typing..."
    );

    const merged = [
      ...sliced,
      ...optimisticMessages.filter(
        (om) => !sliced.some((m) => m.timestamp === om.timestamp)
      ),
    ];

    // Group messages by date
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

    // Sort dateOrder chronologically (oldest first)
    dateOrder.sort((a, b) => new Date(a).getTime() - new Date(b).getTime());

    // Create chat items with headers and messages in chronological order
    const items: ChatItem[] = [];
    
    dateOrder.forEach((dateKey) => {
      const messages = grouped[dateKey];
      const firstMessageDate = convertToUserTimezone(messages[0].timestamp);
      const headerText = formatDateHeader(firstMessageDate);
      
      // Add date header
      items.push({
        type: 'header',
        id: `header-${dateKey}`,
        headerText,
        date: dateKey,
      });

      // Add messages for this date in chronological order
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
  }, [chatMessages, page, userTimezone, t]);

  const handleSend = () => {
    if (newMessage.trim() === '') return;
    addMessage(newMessage);
    setNewMessage('');
  };

  const renderChatItem = ({ item }: { item: ChatItem }) => {
    if (item.type === 'header') {
      return <DateHeader text={item.headerText || ''} textSize={dynamicStyles} />;
    }

    if (item.type === 'message' && item.data) {
      const message = item.data;
      if (!message.user_message && !message.audio_url) return null;
      
      // Convert timestamp to user's timezone before formatting
      const timezoneAdjustedDate = convertToUserTimezone(message.timestamp);
      
      return (
        <View style={styles.messagePairContainer}>
          {/* User Message or Audio */}
          <View style={[styles.messageContainer, styles.myMessageContainer]}>
            <View style={[styles.messageBubble, styles.myMessageBubble]}>
              <View style={styles.messageHeader}>
                {message.audio_url ? (
                  <AudioPlayer url={message.audio_url} />
                ) : (
                  <ThemedText style={[styles.messageText, dynamicStyles.body]}>{message.user_message}</ThemedText>
                )}
              </View>
              <Text style={[styles.timestamp, styles.myTimestamp, dynamicStyles.small]}>
                <View style={[styles.whatsappicon]}>
                  {message.channel === 'whatsapp' && (
                    <Ionicons name="logo-whatsapp" size={16} color="#0b7d37" style={styles.channelIcon} />
                  )}
                </View>
                {formatChatTimestamp(timezoneAdjustedDate, t, language)}
              </Text>
            </View>
          </View>

          {/* Bot Response */}
          {message.bot_response && (
            <View style={[styles.messageContainer, styles.otherMessageContainer]}>
              <View style={[styles.messageBubble, styles.otherMessageBubble]}>
                <View style={styles.messageHeader}>
                  {message.bot_response === "Typing..." ? (
                    <TypingDots />
                  ) : (
                    <ThemedText style={[styles.messageText, dynamicStyles.body]}>{message.bot_response}</ThemedText>
                  )}
                </View>
                {message.bot_response !== "Typing..." && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                    {message.channel === 'whatsapp' && (
                      <Ionicons name="logo-whatsapp" size={16} color="#0b7d37" style={{ marginRight: 4, marginBottom: -2 }} />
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
  };

  // AudioPlayer component for playing audio_url
  const AudioPlayer = ({ url }: { url: string }) => {
    const [sound, setSound] = useState<Audio.Sound | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [duration, setDuration] = useState(0);
    const [position, setPosition] = useState(0);
    const [isSeeking, setIsSeeking] = useState(false);
    const [shouldPlayAfterSeek, setShouldPlayAfterSeek] = useState(false);

    const loadSound = async () => {
      if (sound) return;
      const { sound: newSound, status } = await Audio.Sound.createAsync({ uri: url }, {}, onPlaybackStatusUpdate);
      setSound(newSound);
      soundRef.current = newSound;
      if (status.isLoaded) {
        setDuration(status.durationMillis || 0);
        setPosition(status.positionMillis || 0);
      }
    };

    const onPlaybackStatusUpdate = (status: any) => {
      if (!status.isLoaded) return;
      if (!isSeeking) setPosition(status.positionMillis);
      setDuration(status.durationMillis);
      setIsPlaying(status.isPlaying);
    };

    const togglePlayPause = async () => {
      await loadSound();
      const currentSound = sound;
      if (!currentSound) return;

      const status: any = await currentSound.getStatusAsync();
      if (status.isLoaded && status.isPlaying) {
        await currentSound.pauseAsync();
      } else if (status.isLoaded) {
        await currentSound.playAsync();
      }
    };

    const onSeekSliderValueChange = (value: number) => {
      setIsSeeking(true);
      setPosition(value);
    };

    const onSeekSliderSlidingComplete = async (value: number) => {
      if (sound) {
        await sound.setPositionAsync(value);
        setIsSeeking(false);
        if (shouldPlayAfterSeek) {
          await sound.playAsync();
        }
      }
    };

    useEffect(() => {
      loadSound();
      return () => {
        if (soundRef.current) {
          soundRef.current.stopAsync();
          soundRef.current.unloadAsync();
        }
      };
    }, [url]);

    return (
      <View style={{ width: '100%' }}>
        <TouchableOpacity onPress={togglePlayPause} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
          <Ionicons name={isPlaying ? 'pause' : 'play'} size={20} color="#007AFF" style={{ marginRight: 6 }} />
          <ThemedText style={[{ color: '#007AFF', fontWeight: 'bold' }, dynamicStyles.caption]}>{isPlaying ? t('pause') : t('play_audio')}</ThemedText>
        </TouchableOpacity>
        <Slider
          style={{ width: '100%', height: 20 }}
          minimumValue={0}
          maximumValue={duration}
          value={position}
          onValueChange={onSeekSliderValueChange}
          onSlidingStart={() => {
            setShouldPlayAfterSeek(isPlaying);
            if (isPlaying && sound) sound.pauseAsync();
          }}
          onSlidingComplete={onSeekSliderSlidingComplete}
          minimumTrackTintColor="#007AFF"
          maximumTrackTintColor="#ccc"
          thumbTintColor="#007AFF"
        />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={[{ fontSize: 10 }, dynamicStyles.small]}>{formatMillis(position)}</Text>
          <Text style={[{ fontSize: 10 }, dynamicStyles.small]}>{formatMillis(duration)}</Text>
        </View>
      </View>
    );
  };

  function formatMillis(millis: number) {
    const totalSeconds = Math.floor(millis / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  return (
    <View style={styles.container}>
      {/* Top Navbar */}
      <View style={styles.navbar}>
        <TouchableOpacity onPress={() => router.back()}> 
<Ionicons name="chevron-back-outline" size={28} color="#222" style={{marginTop:10}}/>
        </TouchableOpacity>
        <ThemedText type="title" style={[styles.navbarTitle, dynamicStyles.title]}>{t('history')}</ThemedText>
        <View style={{ width: 28 }} />
      </View>
      
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}>
        <FlatList
          ref={flatListRef}
          data={chatItems}
          keyExtractor={(item) => item.id}
          renderItem={renderChatItem}
          // REMOVED: inverted prop to show normal chronological order
          contentContainerStyle={styles.messagesList}
          onEndReached={() => {
            if (chatMessages && page * MESSAGES_PER_PAGE < chatMessages.length) {
              setPage(prev => prev + 1);
              setIsLoadingMore(true);
            }
          }}
          onEndReachedThreshold={0.1}
          ListFooterComponent={
            isLoadingMore ? <ActivityIndicator size="large" style={{ marginVertical: 8 }} /> : null
          }
          // Auto-scroll to bottom when new messages arrive
          onContentSizeChange={() => {
            if (flatListRef.current && chatItems.length > 0) {
              flatListRef.current.scrollToEnd({ animated: true });
            }
          }}
        />

        <View style={styles.inputWrapper}>
          <View style={styles.inputContainer}>
            <TextInput
              style={[styles.input, dynamicStyles.body]}
              value={newMessage}
              onChangeText={setNewMessage}
              placeholder={t('type_message')}
              placeholderTextColor="#999"
            />
            <TouchableOpacity
              style={styles.sendButton}
              onPress={handleSend}
              disabled={newMessage.trim() === ''}>
              <Ionicons name="send" size={18} color="white" />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f0f0' },
  navbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 0,
    paddingBottom: 16,
    paddingHorizontal: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  navbarTitle: {
    fontWeight: '700',
    color: '#111',
    textAlign: 'center',
    marginTop: 4,
  },
  messagesList: { paddingHorizontal: 15, paddingBottom: 10 },
  messageContainer: { marginVertical: 2, flexDirection: 'row' },
  myMessageContainer: { justifyContent: 'flex-end' },
  otherMessageContainer: { justifyContent: 'flex-start' },
  messageBubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 20,
    marginVertical: 2,
  },
  whatsappicon: {
    marginTop: 6.7,
  },
  myMessageBubble: {
    backgroundColor: '#73a0ff',
    borderBottomRightRadius: 1,
  },
  otherMessageBubble: {
    backgroundColor: '#fff',
    borderBottomLeftRadius: 1,
  },
  messageText: { color: '#000' },
  timestamp: { marginTop: 2 },
  myTimestamp: { color: '#666', alignSelf: 'flex-end' },
  otherTimestamp: { color: '#666', alignSelf: 'flex-end' },
  inputWrapper: {
    backgroundColor: '#f0f0f0',
    borderTopWidth: 1,
    borderTopColor: '#ddd',
  },
  inputContainer: {
    flexDirection: 'row',
    padding: 15,
    backgroundColor: '#fff',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    backgroundColor: '#f0f0f0',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 8,
    maxHeight: 100,
  },
 sendButton: {
  marginLeft: 10,
  backgroundColor: '#5094f8',
  width: 40, // fixed width
  height: 40, // fixed height
  borderRadius: 20, // half of width/height → circle
  justifyContent: 'center',
  alignItems: 'center',
},
  messagePairContainer: {
    marginVertical: 8,
  },
  messageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  channelIcon: {
    marginRight: 6,
  },
  typingContainer: {
    padding: 10,
    alignItems: 'flex-start',
    marginLeft: 10,
  },
  typingText: {
    fontSize: 16,
    fontStyle: 'italic',
    color: '#555',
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
  // Date Header Styles - keeping minimal WhatsApp style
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
});

export default ChatScreen;