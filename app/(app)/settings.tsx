import React, { useEffect, useState, useRef } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Switch,
  StyleSheet,
  Modal,
  Pressable,
  ActivityIndicator,
  Animated,
  Easing,
  BackHandler,
  Alert,
  Image
} from 'react-native';
import { Ionicons, MaterialIcons, FontAwesome } from '@expo/vector-icons';
import { useAuth } from '@/context/AuthContext';
import * as SecureStore from 'expo-secure-store';
import { useRouter } from 'expo-router';
import { useTextSize } from '@/context/TextSettingsContext';
import { useLanguage } from '@/context/LanguageContext';
import { ThemedText } from '@/components/ThemedText';
import { setUserCountry, getUserCountry } from '@/utils/country';

// Import custom modals
import UnsavedChangesModal from '@/components/unsavedmodel';
import SuccessAlertBox from '@/components/succesbox';
import DeleteAccountModalV2 from '@/components/LogoutBox';

// Define types based on context assumptions
type Language = 'English' | 'Hindi';
type TextSizeType = 'Small' | 'Medium' | 'Large';
type Accent = 'indian' | 'US';
type CulturalPreference = 'indian' | 'US';

// Define language mapping between API codes and context values
const languageMap: Record<string, Language> = {
  en: 'English',
  hi: 'Hindi',
};

const reverseLanguageMap: Record<Language, string> = {
  English: 'en',
  Hindi: 'hi',
};

// Define text size mapping between API and context values
const textSizeMap: Record<string, TextSizeType> = {
  small: 'Small',
  medium: 'Medium',
  large: 'Large',
};

const reverseTextSizeMap: Record<TextSizeType, string> = {
  Small: 'small',
  Medium: 'medium',
  Large: 'large',
};

// Button text size values
const BUTTON_LABEL_FONT_SIZES: Record<TextSizeType, number> = {
  Small: 14,
  Medium: 16,
  Large: 18,
};

// Define accent and cultural preference mappings
const accentMap: Record<string, Accent> = {
  indian: 'indian',
  US: 'US',
};

const reverseAccentMap: Record<Accent, string> = {
  indian: 'indian',
  US: 'US',
};

const culturalPreferenceMap: Record<string, CulturalPreference> = {
  indian: 'indian',
  US: 'US',
};

const reverseCulturalPreferenceMap: Record<CulturalPreference, string> = {
  indian: 'indian',
  US: 'US',
};

// Enhanced timezone options with better formatting
const timezoneOptions = [
  { 
    label: 'India (IST)', 
    value: 'Asia/Kolkata', 
    tKey: 'india_asia_kolkata',
    offset: '+05:30',
    country: 'India'
  },
  { 
    label: 'USA Eastern (EST)', 
    value: 'America/New_York', 
    tKey: 'america_new_york',
    offset: '-05:00',
    country: 'US'
  },
  { 
    label: 'UK (GMT)', 
    value: 'Europe/London', 
    tKey: 'europe_london',
    offset: '+00:00',
    country: 'UK'
  },
  { 
    label: 'Australia (AEDT)', 
    value: 'Australia/Sydney', 
    tKey: 'australia_sydney',
    offset: '+11:00',
    country: 'Australia'
  },
  { 
    label: 'Japan (JST)', 
    value: 'Asia/Tokyo', 
    tKey: 'asia_tokyo',
    offset: '+09:00',
    country: 'Japan'
  },
  { 
    label: 'Germany (CET)', 
    value: 'Europe/Berlin', 
    tKey: 'europe_berlin',
    offset: '+01:00',
    country: 'Germany'
  },
  { 
    label: 'Brazil (BRT)', 
    value: 'America/Sao_Paulo', 
    tKey: 'america_sao_paulo',
    offset: '-03:00',
    country: 'Brazil'
  },
];

// Animated Modal Component
const AnimatedModal = ({ 
  visible, 
  onClose, 
  children 
}: { 
  visible: boolean; 
  onClose: () => void; 
  children: React.ReactNode;
}) => {
  const [isModalVisible, setIsModalVisible] = useState(false);
  const slideAnim = useRef(new Animated.Value(500)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setIsModalVisible(true);
      
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
          easing: Easing.out(Easing.cubic),
        }),
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
          easing: Easing.out(Easing.ease),
        })
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 500,
          duration: 300,
          useNativeDriver: true,
          easing: Easing.in(Easing.cubic),
        }),
        Animated.timing(backdropAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
          easing: Easing.in(Easing.ease),
        })
      ]).start(() => {
        setIsModalVisible(false);
      });
    }
  }, [visible, slideAnim, backdropAnim]);

  if (!isModalVisible) return null;

  return (
    <Modal
      visible={isModalVisible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <Animated.View 
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: 'rgba(0, 0, 0, 0.3)',
              opacity: backdropAnim,
            }
          ]}
        />
      </Pressable>
      
      <Animated.View
        style={[
          styles.modalContent,
          {
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        {children}
      </Animated.View>
    </Modal>
  );
};

export default function SettingsScreen() {
  const [handsFree, setHandsFree] = useState(true);
  const [phoneNumber, setPhoneNumber] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { siginout } = useAuth();
  const [expanded, setExpanded] = useState<{ [key: string]: boolean }>({});
  const { textSize, setTextSize, getFontSize } = useTextSize();
  const { t, setLanguage, language } = useLanguage();
  const router = useRouter();
  
  // Modal states
  const [languageModalVisible, setLanguageModalVisible] = useState(false);
  const [timezoneModalVisible, setTimezoneModalVisible] = useState(false);
  const [countryModalVisible, setCountryModalVisible] = useState(false);
  const [accentModalVisible, setAccentModalVisible] = useState(false);
  const [culturalPreferenceModalVisible, setCulturalPreferenceModalVisible] = useState(false);
  
  // Custom modal states
  const [unsavedChangesModalVisible, setUnsavedChangesModalVisible] = useState(false);
  const [successAlertVisible, setSuccessAlertVisible] = useState(false);
  const [logoutModalVisible, setLogoutModalVisible] = useState(false);
  
  // Settings states
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [country, setCountry] = useState<string>('India');
  const [accent, setAccent] = useState<Accent>('indian');
  const [culturalPreference, setCulturalPreference] = useState<CulturalPreference>('indian');

  // Original values for change detection
  const [originalSettings, setOriginalSettings] = useState({
    language: 'English' as Language,
    textSize: 'Medium' as TextSizeType,
    accent: 'indian' as Accent,
    culturalPreference: 'indian' as CulturalPreference,
    timezone: 'Asia/Kolkata',
    country: 'India',
  });

  // Track if there are unsaved changes
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Function to check if settings have changed
  const checkForChanges = () => {
    const hasChanges = 
      language !== originalSettings.language ||
      textSize !== originalSettings.textSize ||
      accent !== originalSettings.accent ||
      culturalPreference !== originalSettings.culturalPreference ||
      timezone !== originalSettings.timezone ||
      country !== originalSettings.country;
    
    setHasUnsavedChanges(hasChanges);
    return hasChanges;
  };

  // Enhanced language options
  const languageOptions = [
    { label: t('english'), value: 'en', contextValue: 'English' as Language },
    { label: t('hindi'), value: 'hi', contextValue: 'Hindi' as Language },
  ];

  const countryOptions = [
    { label: t('india'), value: 'India' },
    { label: t('us_country'), value: 'US' },
  ];

  const accentOptions = [
    { label: t('indian'), value: 'indian' as Accent },
    { label: t('us_accent'), value: 'US' as Accent },
  ];

  const culturalPreferenceOptions = [
    { label: t('indian'), value: 'indian' as CulturalPreference },
    { label: t('us_accent'), value: 'US' as CulturalPreference },
  ];

  const countryCodeToTimezone: Record<string, string> = {
    '91': 'Asia/Kolkata',
    '1': 'America/New_York',
    '44': 'Europe/London',
    '61': 'Australia/Sydney',
    '81': 'Asia/Tokyo',
    '49': 'Europe/Berlin',
    '55': 'America/Sao_Paulo',
  };

  const getPhone = async () => {
    try {
      const phoneNumber = await SecureStore.getItemAsync('phone_number');
      if (phoneNumber) {
        setPhoneNumber(phoneNumber);
        const code = phoneNumber.startsWith('+') ? phoneNumber.slice(1, 3) : phoneNumber.slice(0, 2);
        const tz = countryCodeToTimezone[code];
        if (tz && !timezone) {
          setTimezone(tz);
        }
      }
    } catch (error) {
      console.error('Error loading phone number:', error);
      Alert.alert(t('error'), t('failed_load_phone'), [{ text: t('ok') }]);
    }
  };

  const fetchSettings = async () => {
    try {
      setIsLoading(true);
      const token = await SecureStore.getItemAsync('token');
      if (!token) {
        Alert.alert(t('error'), t('no_auth_token'), [{ text: t('ok') }]);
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
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      const languageValue = data.language && languageMap[data.language] 
        ? languageMap[data.language] 
        : 'English';
      setLanguage(languageValue);

      const textSizeValue = data.font_size && textSizeMap[data.font_size.toLowerCase()] 
        ? textSizeMap[data.font_size.toLowerCase()] 
        : 'Medium';
      setTextSize(textSizeValue);
      await SecureStore.setItemAsync('text_size', textSizeValue);

      const accentValue = data.accent && accentMap[data.accent] 
        ? accentMap[data.accent] 
        : 'indian';
      setAccent(accentValue);
      await SecureStore.setItemAsync('accent', accentValue);

      const culturalPreferenceValue = data.cultural_preference && culturalPreferenceMap[data.cultural_preference] 
        ? culturalPreferenceMap[data.cultural_preference] 
        : 'indian';
      setCulturalPreference(culturalPreferenceValue);
      await SecureStore.setItemAsync('cultural_preference', culturalPreferenceValue);

      const timezoneValue = data.time_zone || 'Asia/Kolkata';
      setTimezone(timezoneValue);
      const countryValue = data.country || 'India';
      setCountry(countryValue);
      await SecureStore.setItemAsync('user_country', countryValue);

      const originalValues = {
        language: languageValue,
        textSize: textSizeValue,
        accent: accentValue,
        culturalPreference: culturalPreferenceValue,
        timezone: timezoneValue,
        country: countryValue,
      };
      setOriginalSettings(originalValues);
      setHasUnsavedChanges(false);

    } catch (error) {
      console.error('Error fetching settings:', error);
      Alert.alert(t('error'), t('failed_load_settings_server'), [{ text: t('ok') }]);
      
      try {
        const [storedTextSize, storedAccent, storedCulturalPreference, storedCountry] = await Promise.all([
          SecureStore.getItemAsync('text_size'),
          SecureStore.getItemAsync('accent'),
          SecureStore.getItemAsync('cultural_preference'),
          SecureStore.getItemAsync('user_country'),
        ]);

        if (storedTextSize && ['Small', 'Medium', 'Large'].includes(storedTextSize)) {
          setTextSize(storedTextSize as TextSizeType);
        }
        
        if (storedAccent && ['indian', 'US'].includes(storedAccent)) {
          setAccent(storedAccent as Accent);
        }
        
        if (storedCulturalPreference && ['indian', 'US'].includes(storedCulturalPreference)) {
          setCulturalPreference(storedCulturalPreference as CulturalPreference);
        }

        if (storedCountry) {
          setCountry(storedCountry);
        }
      } catch (storageError) {
        console.error('Error reading from secure store:', storageError);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const saveSettings = async (skipSuccessAlert: boolean = false) => {
    try {
      setIsSaving(true);
      const token = await SecureStore.getItemAsync('token');
      if (!token) {
        Alert.alert(t('error'), t('no_auth_token'), [{ text: t('ok') }]);
        return false;
      }

      const payload = {
        language: reverseLanguageMap[language] || 'en',
        font_size: reverseTextSizeMap[textSize] || 'medium',
        accent: reverseAccentMap[accent] || 'indian',
        cultural_preference: reverseCulturalPreferenceMap[culturalPreference] || 'indian',
        time_zone: timezone,
        country,
      };

      const response = await fetch('https://bot.swarnaayu.com/user/settings/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Token ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`Failed to save settings: ${response.status}`);
      }

      try {
        await Promise.all([
          SecureStore.setItemAsync('user_country', country),
          SecureStore.setItemAsync('text_size', textSize),
          SecureStore.setItemAsync('accent', accent),
          SecureStore.setItemAsync('cultural_preference', reverseCulturalPreferenceMap[culturalPreference] || 'indian'),
          SecureStore.setItemAsync('timezone', timezone),
          SecureStore.setItemAsync('settings_just_updated', 'true'),
          SecureStore.setItemAsync('settings_update_timestamp', Date.now().toString()),
        ]);
      } catch (storageError) {
        console.error('Error storing settings locally:', storageError);
      }
      
      setOriginalSettings({
        language,
        textSize,
        accent,
        culturalPreference,
        timezone,
        country,
      });

      setHasUnsavedChanges(false);
      
      if (!skipSuccessAlert) {
        setSuccessAlertVisible(true);
      }
      return true;

    } catch (error) {
      console.error('Error saving settings:', error);
      Alert.alert(t('error'), t('failed_save_settings'), [{ text: t('ok') }]);
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    checkForChanges();
  }, [language, textSize, accent, culturalPreference, timezone, country]);

  const handleBackNavigation = () => {
    if (hasUnsavedChanges) {
      setUnsavedChangesModalVisible(true);
    } else {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/');
      }
    }
  };

  const handleDiscardChanges = () => {
    setLanguage(originalSettings.language);
    setTextSize(originalSettings.textSize);
    setAccent(originalSettings.accent);
    setCulturalPreference(originalSettings.culturalPreference);
    setTimezone(originalSettings.timezone);
    setCountry(originalSettings.country);
    setHasUnsavedChanges(false);
    setUnsavedChangesModalVisible(false);
    
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  const handleSaveFromModal = async () => {
    setUnsavedChangesModalVisible(false);
    const success = await saveSettings(true); // Save without showing success alert
    if (success) {
      // Navigate back immediately after save
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/');
      }
    }
  };

  const handleSuccessClose = () => {
    setSuccessAlertVisible(false);
    // Stay on settings page - don't navigate
  };

  const handleLogout = () => {
    setLogoutModalVisible(true);
  };

  const handleLogoutConfirm = () => {
    setLogoutModalVisible(false);
    siginout();
  };

  const handleLogoutCancel = () => {
    setLogoutModalVisible(false);
  };

  // Hardware back button handler
  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      if (hasUnsavedChanges) {
        // Auto-save and navigate back
        saveSettings(true).then((success) => {
          if (success) {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/');
            }
          }
        });
        return true; // Prevent default back action
      }
      return false; // Allow default back action
    });

    return () => backHandler.remove();
  }, [hasUnsavedChanges, language, textSize, accent, culturalPreference, timezone, country]);

  useEffect(() => {
    const init = async () => {
      try {
        setIsLoading(true);
        
        try {
          const [storedTextSize, storedAccent, storedCulturalPreference, storedCountry] = await Promise.all([
            SecureStore.getItemAsync('text_size'),
            SecureStore.getItemAsync('accent'),
            SecureStore.getItemAsync('cultural_preference'),
            SecureStore.getItemAsync('user_country'),
          ]);

          if (storedTextSize && ['Small', 'Medium', 'Large'].includes(storedTextSize)) {
            setTextSize(storedTextSize as TextSizeType);
          }
          if (storedAccent && ['indian', 'US'].includes(storedAccent)) {
            setAccent(storedAccent as Accent);
          }
          if (storedCulturalPreference && ['indian', 'US'].includes(storedCulturalPreference)) {
            setCulturalPreference(storedCulturalPreference as CulturalPreference);
          }
          if (storedCountry) {
            setCountry(storedCountry);
          } else {
            await SecureStore.setItemAsync('user_country', 'India');
          }
        } catch (storageError) {
          console.error('Error loading stored settings:', storageError);
        }

        await Promise.all([getPhone(), fetchSettings()]);
        
      } catch (error) {
        console.error('Error initializing settings:', error);
        Alert.alert(t('error'), t('failed_initialize_settings'), [{ text: t('ok') }]);
      } finally {
        setIsLoading(false);
      }
    };
    
    init();
  }, []);

  const SettingRow = ({
    label,
    value,
    onPress,
    hasArrow = true,
    icon,
    disabled = false,
    valueFontSize,
    labelFontSize
  }: {
    label: string;
    value?: string;
    onPress?: () => void;
    hasArrow?: boolean;
    icon?: React.ReactNode;
    disabled?: boolean;
    valueFontSize?: number;
     labelFontSize?: number;
  }) => {
    const useRightArrow = [t('edit_profile'), t('my_privacy'), t('about_aayu'), t('help_center')].includes(label);
    
    return (
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={onPress && !disabled ? 0.6 : 1}
        style={[styles.row, disabled && styles.rowDisabled]}
        disabled={disabled}
      >
        <View style={styles.left}>{icon}</View>
        <View style={styles.middle}>
          <ThemedText style={[styles.label, { fontSize: getFontSize() }, disabled && styles.labelDisabled]}>
            {label}
          </ThemedText>
        </View>
        <View style={styles.right}>
          {value && (
            <ThemedText style={[
              styles.value, 
              { 
                fontSize: valueFontSize || (textSize === 'Large' ? 14 : getFontSize() )
              }, 
              disabled && styles.valueDisabled
            ]}>
              {value}
            </ThemedText>
          )}
          {hasArrow && (
            <Ionicons
              name={useRightArrow ? 'chevron-forward' : 'chevron-down'}
              size={20}
              color={disabled ? '#ccc' : '#6c63ff'}
            />
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const getCurrentTimezoneDisplay = () => {
    const timezoneOption = timezoneOptions.find(tz => tz.value === timezone);
    return timezoneOption ? `${t(timezoneOption.tKey)} (${timezoneOption.offset})` : timezone;
  };

  const dynamicStyles = {
    modalOptionText: {
      fontSize: getFontSize(),
      color: '#222',
      textAlign: 'center' as const,
    },
    modalOptionTextSelected: {
      color: '#6c63ff',
      fontWeight: '700' as const,
    },
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeAreaContainer} edges={['top']}>
        <View style={[styles.container, styles.loadingContainer]}>
          <ActivityIndicator size="large" color="#6c63ff" />
          <ThemedText style={styles.loadingText}>{t('loading')}</ThemedText>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeAreaContainer} edges={['top']}>
      <View style={styles.headerContainer}>
        <View style={styles.navbar}>
          <TouchableOpacity
            onPress={handleBackNavigation}
            style={styles.navButton}
            accessibilityLabel={t('back_button')}
          >
            <Ionicons name="chevron-back-outline" size={24} color="#222" style={{ marginTop: 8 }} />
          </TouchableOpacity>
          
          <ThemedText style={[styles.navbarTitle, { fontSize: getFontSize() + 4 }]} numberOfLines={1}>
            {t('settings')}
          </ThemedText>

          <TouchableOpacity
            onPress={() => saveSettings(false)}
            style={[
              styles.navButton,
              hasUnsavedChanges && styles.saveButtonActive
            ]}
            accessibilityLabel={t('save_settings')}
            disabled={isSaving}
          >
            {isSaving ? (
              <ActivityIndicator size="small" style={{paddingTop:8}} color={hasUnsavedChanges ? '#fff' : '#6c63ff'} />// match the padding top of save text 
            ) : (
              <ThemedText style={[
                styles.saveButtonText,
                { fontSize: getFontSize() },
                hasUnsavedChanges && styles.saveButtonTextActive
              ]}>
                {t('save')}
              </ThemedText>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Custom Modals */}
      <UnsavedChangesModal
        visible={unsavedChangesModalVisible}
        onDiscard={handleDiscardChanges}
        onSave={handleSaveFromModal}
      />

      <SuccessAlertBox
        visible={successAlertVisible}
        onClose={handleSuccessClose}
      />

      <DeleteAccountModalV2
        visible={logoutModalVisible}
        onCancel={handleLogoutCancel}
        onConfirm={handleLogoutConfirm}
      />

      {/* Language Modal */}
      <AnimatedModal
        visible={languageModalVisible}
        onClose={() => setLanguageModalVisible(false)}
      >
        <ThemedText style={[styles.modalTitle, { fontSize: getFontSize() + 2 }]}>
          {t('Select your language')}
        </ThemedText>
        <ScrollView showsVerticalScrollIndicator={false}>
          {languageOptions.map((lang) => (
            <TouchableOpacity
              key={lang.value}
              style={[styles.modalOption, language === lang.contextValue && styles.modalOptionSelected]}
              onPress={() => {
                setLanguage(lang.contextValue);
                setLanguageModalVisible(false);
              }}
            >
              <ThemedText
                style={[
                  dynamicStyles.modalOptionText, 
                  language === lang.contextValue && dynamicStyles.modalOptionTextSelected
                ]}
              >
                {lang.label}
              </ThemedText>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </AnimatedModal>

      {/* Country Modal */}
      <AnimatedModal
        visible={countryModalVisible}
        onClose={() => setCountryModalVisible(false)}
      >
        <ThemedText style={[styles.modalTitle, { fontSize: getFontSize() + 2 }]}>
          {t('country')}
        </ThemedText>
        <ScrollView showsVerticalScrollIndicator={false}>
          {countryOptions.map((c) => (
            <TouchableOpacity
              key={c.value}
              style={[styles.modalOption, country === c.value && styles.modalOptionSelected]}
              onPress={() => {
                setCountry(c.value as 'India' | 'US');
                setCountryModalVisible(false);
                const newTimezone = c.value === 'India' ? 'Asia/Kolkata' : 'America/New_York';
                setTimezone(newTimezone);
              }}
            >
              <ThemedText
                style={[
                  dynamicStyles.modalOptionText, 
                  country === c.value && dynamicStyles.modalOptionTextSelected
                ]}
              >
                {c.label}
              </ThemedText>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </AnimatedModal>

      {/* Timezone Modal */}
      <AnimatedModal
        visible={timezoneModalVisible}
        onClose={() => setTimezoneModalVisible(false)}
      >
        <ThemedText style={[styles.modalTitle, { fontSize: getFontSize() + 2 }]}>
          {t('timezone')}
        </ThemedText>
        <ScrollView style={styles.modalScrollView} showsVerticalScrollIndicator={false}>
          {timezoneOptions.map((tz) => (
            <TouchableOpacity
              key={tz.value}
              style={[styles.modalOption, timezone === tz.value && styles.modalOptionSelected]}
              onPress={() => {
                setTimezone(tz.value);
                setTimezoneModalVisible(false);
              }}
            >
              <View style={styles.timezoneOptionContent}>
                <ThemedText
                  style={[
                    dynamicStyles.modalOptionText,
                    timezone === tz.value && dynamicStyles.modalOptionTextSelected
                  ]}
                >
                  {t(tz.tKey)}
                </ThemedText>
                <ThemedText
                  style={[
                    styles.timezoneOffset,
                    { fontSize: getFontSize() - 2 },
                    timezone === tz.value && { color: '#6c63ff' }
                  ]}
                >
                  {tz.offset}
                </ThemedText>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </AnimatedModal>

      {/* Accent Modal */}
      <AnimatedModal
        visible={accentModalVisible}
        onClose={() => setAccentModalVisible(false)}
      >
        <ThemedText style={[styles.modalTitle, { fontSize: getFontSize() + 2 }]}>
          {t('accent')}
        </ThemedText>
        <ScrollView showsVerticalScrollIndicator={false}>
          {(['indian', 'US'] as Accent[]).map((accentOption) => (
            <TouchableOpacity
              key={accentOption}
              style={[styles.modalOption, accent === accentOption && styles.modalOptionSelected]}
              onPress={() => {
                setAccent(accentOption);
                setAccentModalVisible(false);
              }}
            >
              <ThemedText
                style={[
                  dynamicStyles.modalOptionText,
                  accent === accentOption && dynamicStyles.modalOptionTextSelected
                ]}
              >
                {accentOption === 'indian' ? t('indian') : 'US'}
              </ThemedText>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </AnimatedModal>

      {/* Cultural Preference Modal */}
      <AnimatedModal
        visible={culturalPreferenceModalVisible}
        onClose={() => setCulturalPreferenceModalVisible(false)}
      >
        <ThemedText style={[styles.modalTitle, { fontSize: getFontSize() + 2 }]}>
          {t('cultural_preference')}
        </ThemedText>
        <ScrollView showsVerticalScrollIndicator={false}>
          {culturalPreferenceOptions.map((cp) => (
            <TouchableOpacity
              key={cp.value}
              style={[styles.modalOption, culturalPreference === cp.value && styles.modalOptionSelected]}
              onPress={() => {
                setCulturalPreference(cp.value);
                setCulturalPreferenceModalVisible(false);
              }}
            >
              <ThemedText
                style={[
                  dynamicStyles.modalOptionText, 
                  culturalPreference === cp.value && dynamicStyles.modalOptionTextSelected
                ]}
              >
                {cp.label}
              </ThemedText>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </AnimatedModal>

      <ScrollView style={styles.container}>
        <ThemedText type="title" style={[styles.sectionTitleMain, { fontSize: getFontSize() + 4 }]}>
          {t('account')}
        </ThemedText>
        <SettingRow 
          label={t('whatsapp_number')} 
          value={phoneNumber || t('loading')} 
          hasArrow={false} 
          valueFontSize={textSize === 'Large' ? 16 : getFontSize()}
        />
        <SettingRow 
          label={t('edit_profile')} 
          onPress={() => router.push('/edit-profile')} 
          hasArrow 
        />
        <SettingRow 
          label={t('my_privacy')} 
          onPress={() => router.push('/my-privacy')} 
          hasArrow 
        />

        <ThemedText type="title" style={[styles.sectionTitleMain, { fontSize: getFontSize() + 4 }]}>
          {t('voice_audio')}
        </ThemedText>
        <SettingRow 
          label={t('microphone_access')} 
          value={t('allowed')} 
          hasArrow={false} 
        />
        <SettingRow
          label={t('accent')}
          value={accent === 'indian' ? t('indian') : 'US'}
          onPress={() => setAccentModalVisible(true)}
          hasArrow
        />

        <ThemedText type="title" style={[styles.sectionTitleMain, { fontSize: getFontSize() + 4 }]}>
          {t('language')}
        </ThemedText>
        <SettingRow
          label={t('main_language')}
          value={t(language.toLowerCase())}
          onPress={() => setLanguageModalVisible(true)}
          hasArrow
        />

        <ThemedText type="title" style={[styles.sectionTitleMain, { fontSize: getFontSize() + 4 }]}>
          {t('country')}
        </ThemedText>
        <SettingRow
          label={t('country')}
          value={t(country.toLowerCase())}
          onPress={() => setCountryModalVisible(true)}
          hasArrow
        />

        <ThemedText type="title" style={[styles.sectionTitleMain, { fontSize: getFontSize() + 4 }]}>
          {t('cultural_preference')}
        </ThemedText>
        <SettingRow
          label={t('cultural_preference')}
          value={t(culturalPreference)}
          onPress={() => setCulturalPreferenceModalVisible(true)}
          hasArrow
        />

        <ThemedText type="title" style={[styles.sectionTitleMain, { fontSize: getFontSize() + 4 }]}>
          {t('text_size')}
        </ThemedText>
        <View style={styles.textSizeRow}>
          {(['Small', 'Medium', 'Large'] as TextSizeType[]).map((size) => (
            <TouchableOpacity
              key={size}
              style={[styles.textSizeButton, textSize === size && styles.textSizeButtonActive]}
              onPress={() => {
                setTextSize(size);
              }}
            >
              <ThemedText 
                style={[
                  styles.textSizeButtonText,
                  textSize === size && styles.textSizeButtonTextActive,
                  { 
                    fontSize: BUTTON_LABEL_FONT_SIZES[size],
                    fontWeight: size === 'Small' ? '400' : size === 'Medium' ? '500' : '600'
                  }
                ]}
              >
                {t(size.toLowerCase())}
              </ThemedText>
            </TouchableOpacity>
          ))}
        </View>

        <ThemedText type="title" style={[styles.sectionTitleMain, { fontSize: getFontSize() + 4 }]}>
          {t('timezone')}
        </ThemedText>
        <SettingRow
          label={t('current_timezone')}
          value={getCurrentTimezoneDisplay()}
          onPress={() => setTimezoneModalVisible(true)}
          hasArrow
          valueFontSize={textSize === 'Large' ? 12 : getFontSize() - 2}
          labelFontSize={textSize === 'Large' ? 16 : getFontSize()}
        />

        <ThemedText type="title" style={[styles.sectionTitleMain, { fontSize: getFontSize() + 4 }]}>
          {t('support')}
        </ThemedText>
        <SettingRow
          label={t('help_center')}
          onPress={() => router.push('/help-center')}
          hasArrow
          icon={
            <Ionicons
              name="logo-whatsapp"
              size={getFontSize() + 4}
              color="#25D366"
              style={{ margin: -5, marginLeft: 2 }}
            />
          }
        />
        <SettingRow 
          label={t('about_aayu')} 
          onPress={() => router.push('/about-aayu')} 
          hasArrow 
        />
<TouchableOpacity style={styles.logout} onPress={handleLogout}>
  <View style={{justifyContent: 'center', alignItems: 'center', marginTop: 5}}>
    <Image
      source={require('../../assets/images/logout.png')}
      style={{ width: 24, height: 24, tintColor: '#F50000' }}
    />
  </View>
  <ThemedText style={[styles.logoutText, { fontSize: getFontSize() + 4 }]}>
    {t('logout')}
  </ThemedText>
</TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeAreaContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  headerContainer: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    marginTop: -40,
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    backgroundColor: '#fff',
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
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
  navButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  navbarTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 26,
    fontWeight: '700',
    color: '#111',
    paddingTop: 4,
    lineHeight: 30,
  },
  saveButtonActive: {},
  saveButtonText: {
    color: '#6c63ff',
    fontWeight: '600',
    paddingTop: 8,
  },
  saveButtonTextActive: {},
  sectionTitleMain: {
    marginTop: 20,
    marginBottom: 0,
    fontWeight: '700',
    color: '#111',
    textAlign: 'left',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 18,
    borderBottomColor: '#eee',
    borderBottomWidth: 1,
    paddingHorizontal: 0,
  },
  rowDisabled: {
    opacity: 0.5,
  },
  left: {
    marginRight: 12,
  },
  middle: {
    flex: 1,
  },
  label: {
    color: '#222',
    fontWeight: '500',
  },
  labelDisabled: {
    color: '#999',
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  value: {
    color: '#6c63ff',
    fontSize: 16,
    marginRight: 4,
    fontWeight: '500',
  },
  valueDisabled: {
    color: '#ccc',
  },
  textSizeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 18,
    marginHorizontal: 8,
    gap: 10,
  },
  textSizeButton: {
    width: 90,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#f3f2fa',
    marginHorizontal: 0,
    alignItems: 'center',
  },
  textSizeButtonActive: {
    backgroundColor: '#564CF3',
    borderWidth: 0,
  },
  textSizeButtonText: {
    color: '#333',
    fontWeight: '500',
  },
  textSizeButtonTextActive: {
    color: '#fff',
    fontWeight: '700',
  },
  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 32,
    justifyContent: 'center',
  },
  logoutText: {
    color: '#e53935',
    fontWeight: '700',
    fontSize: 20,
    marginLeft: 10,
  },
  modalOverlay: {
    flex: 1,
  },
  modalContent: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
    maxHeight: '70%',
  },
  modalScrollView: {
    maxHeight: 300,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
    color: '#222',
    textAlign: 'center',
  },
  modalOption: {
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: '#f3f2fa',
  },
  modalOptionSelected: {
    backgroundColor: '#ece8ff',
    borderWidth: 1,
    borderColor: '#6c63ff',
  },
  modalOptionText: {
    fontSize: 16,
    color: '#222',
    textAlign: 'center',
  },
  modalOptionTextSelected: {
    color: '#6c63ff',
    fontWeight: '700',
  },
  timezoneOptionContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timezoneOffset: {
    color: '#666',
    fontSize: 14,
  },
  unsavedChangesIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#fff3e0',
    borderRadius: 8,
    marginVertical: 16,
    gap: 8,
  },
  unsavedChangesText: {
    color: '#ff9800',
    fontSize: 14,
    fontWeight: '600',
  },
});