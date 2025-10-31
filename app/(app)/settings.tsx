import React, { useEffect, useState, useRef } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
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
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/context/AuthContext';
import * as SecureStore from 'expo-secure-store';
import { useRouter } from 'expo-router';
import { useTextSize } from '@/context/TextSettingsContext';
import { useLanguage } from '@/context/LanguageContext';
import { ThemedText } from '@/components/ThemedText';

// Import custom modals
import UnsavedChangesModal from '@/components/unsavedmodel';
import SuccessAlertBox from '@/components/succesbox';
import DeleteAccountModalV2 from '@/components/DeleteAccountModalV2';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

type Language = 'English' | 'Hindi';
type TextSizeType = 'Small' | 'Medium' | 'Large';
type Accent = 'indian' | 'US';
type CulturalPreference = 'indian' | 'US';

interface Settings {
  language: Language;
  textSize: TextSizeType;
  accent: Accent;
  culturalPreference: CulturalPreference;
  timezone: string;
  country: string;
}

interface TimezoneOption {
  label: string;
  value: string;
  tKey: string;
  offset: string;
  country: string;
}

// ============================================================================
// CONSTANTS & MAPPINGS
// ============================================================================

const LANGUAGE_MAP: Record<string, Language> = {
  en: 'English',
  hi: 'Hindi',
};

const REVERSE_LANGUAGE_MAP: Record<Language, string> = {
  English: 'en',
  Hindi: 'hi',
};

const TEXT_SIZE_MAP: Record<string, TextSizeType> = {
  small: 'Small',
  medium: 'Medium',
  large: 'Large',
};

const REVERSE_TEXT_SIZE_MAP: Record<TextSizeType, string> = {
  Small: 'small',
  Medium: 'medium',
  Large: 'large',
};

const BUTTON_LABEL_FONT_SIZES: Record<TextSizeType, number> = {
  Small: 14,
  Medium: 16,
  Large: 18,
};

const ACCENT_OPTIONS: Accent[] = ['indian', 'US'];
const TEXT_SIZE_OPTIONS: TextSizeType[] = ['Small', 'Medium', 'Large'];

const TIMEZONE_OPTIONS: TimezoneOption[] = [
  { label: 'India (IST)', value: 'Asia/Kolkata', tKey: 'india_asia_kolkata', offset: '+05:30', country: 'India' },
  { label: 'USA Eastern (EST)', value: 'America/New_York', tKey: 'america_new_york', offset: '-05:00', country: 'US' },
  { label: 'UK (GMT)', value: 'Europe/London', tKey: 'europe_london', offset: '+00:00', country: 'UK' },
  { label: 'Australia (AEDT)', value: 'Australia/Sydney', tKey: 'australia_sydney', offset: '+11:00', country: 'Australia' },
  { label: 'Japan (JST)', value: 'Asia/Tokyo', tKey: 'asia_tokyo', offset: '+09:00', country: 'Japan' },
  { label: 'Germany (CET)', value: 'Europe/Berlin', tKey: 'europe_berlin', offset: '+01:00', country: 'Germany' },
  { label: 'Brazil (BRT)', value: 'America/Sao_Paulo', tKey: 'america_sao_paulo', offset: '-03:00', country: 'Brazil' },
];

const COUNTRY_CODE_TO_TIMEZONE: Record<string, string> = {
  '91': 'Asia/Kolkata',
  '1': 'America/New_York',
  '44': 'Europe/London',
  '61': 'Australia/Sydney',
  '81': 'Asia/Tokyo',
  '49': 'Europe/Berlin',
  '55': 'America/Sao_Paulo',
};

const DEFAULT_SETTINGS: Settings = {
  language: 'English',
  textSize: 'Medium',
  accent: 'indian',
  culturalPreference: 'indian',
  timezone: 'Asia/Kolkata',
  country: 'India',
};

const API_BASE_URL = 'https://bot.swarnaayu.com';

// ============================================================================
// ANIMATED MODAL COMPONENT
// ============================================================================

interface AnimatedModalProps {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

const AnimatedModal: React.FC<AnimatedModalProps> = ({ visible, onClose, children }) => {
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
      ]).start(() => setIsModalVisible(false));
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
            { backgroundColor: 'rgba(0, 0, 0, 0.3)', opacity: backdropAnim }
          ]}
        />
      </Pressable>
      
      <Animated.View style={[styles.modalContent, { transform: [{ translateY: slideAnim }] }]}>
        {children}
      </Animated.View>
    </Modal>
  );
};

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export default function SettingsScreen() {
  const router = useRouter();
  const { signout } = useAuth();
  const { textSize, setTextSize, getFontSize } = useTextSize();
  const { t, setLanguage, language } = useLanguage();

  // State management
  const [phoneNumber, setPhoneNumber] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Settings states
  const [timezone, setTimezone] = useState(DEFAULT_SETTINGS.timezone);
  const [country, setCountry] = useState(DEFAULT_SETTINGS.country);
  const [accent, setAccent] = useState<Accent>(DEFAULT_SETTINGS.accent);
  const [culturalPreference, setCulturalPreference] = useState<CulturalPreference>(DEFAULT_SETTINGS.culturalPreference);
  const [originalSettings, setOriginalSettings] = useState<Settings>(DEFAULT_SETTINGS);

  // Modal visibility states
  const [languageModalVisible, setLanguageModalVisible] = useState(false);
  const [timezoneModalVisible, setTimezoneModalVisible] = useState(false);
  const [countryModalVisible, setCountryModalVisible] = useState(false);
  const [accentModalVisible, setAccentModalVisible] = useState(false);
  const [culturalPreferenceModalVisible, setCulturalPreferenceModalVisible] = useState(false);
  const [unsavedChangesModalVisible, setUnsavedChangesModalVisible] = useState(false);
  const [successAlertVisible, setSuccessAlertVisible] = useState(false);
  const [logoutModalVisible, setLogoutModalVisible] = useState(false);

  // ============================================================================
  // HELPER FUNCTIONS
  // ============================================================================

  const checkForChanges = (): boolean => {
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

  const getPhoneNumber = async () => {
    try {
      const phone = await SecureStore.getItemAsync('phone_number');
      if (phone) {
        setPhoneNumber(phone);
        const code = phone.startsWith('+') ? phone.slice(1, 3) : phone.slice(0, 2);
        const tz = COUNTRY_CODE_TO_TIMEZONE[code];
        if (tz && !timezone) {
          setTimezone(tz);
        }
      }
    } catch (error) {
      console.error('Error loading phone number:', error);
      Alert.alert(t('error'), t('failed_load_phone'), [{ text: t('ok') }]);
    }
  };

  const loadStoredSettings = async () => {
    try {
      const [storedTextSize, storedAccent, storedCulturalPreference, storedCountry] = await Promise.all([
        SecureStore.getItemAsync('text_size'),
        SecureStore.getItemAsync('accent'),
        SecureStore.getItemAsync('cultural_preference'),
        SecureStore.getItemAsync('user_country'),
      ]);

      if (storedTextSize && TEXT_SIZE_OPTIONS.includes(storedTextSize as TextSizeType)) {
        setTextSize(storedTextSize as TextSizeType);
      }
      if (storedAccent && ACCENT_OPTIONS.includes(storedAccent as Accent)) {
        setAccent(storedAccent as Accent);
      }
      if (storedCulturalPreference && ACCENT_OPTIONS.includes(storedCulturalPreference as CulturalPreference)) {
        setCulturalPreference(storedCulturalPreference as CulturalPreference);
      }
      if (storedCountry) {
        setCountry(storedCountry);
      } else {
        await SecureStore.setItemAsync('user_country', 'India');
      }
    } catch (error) {
      console.error('Error loading stored settings:', error);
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

      const response = await fetch(`${API_BASE_URL}/user/settings/`, {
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

      const settingsFromAPI: Settings = {
        language: LANGUAGE_MAP[data.language] || DEFAULT_SETTINGS.language,
        textSize: TEXT_SIZE_MAP[data.font_size?.toLowerCase()] || DEFAULT_SETTINGS.textSize,
        accent: data.accent || DEFAULT_SETTINGS.accent,
        culturalPreference: data.cultural_preference || DEFAULT_SETTINGS.culturalPreference,
        timezone: data.time_zone || DEFAULT_SETTINGS.timezone,
        country: data.country || DEFAULT_SETTINGS.country,
      };

      setLanguage(settingsFromAPI.language);
      setTextSize(settingsFromAPI.textSize);
      setAccent(settingsFromAPI.accent);
      setCulturalPreference(settingsFromAPI.culturalPreference);
      setTimezone(settingsFromAPI.timezone);
      setCountry(settingsFromAPI.country);

      await Promise.all([
        SecureStore.setItemAsync('text_size', settingsFromAPI.textSize),
        SecureStore.setItemAsync('accent', settingsFromAPI.accent),
        SecureStore.setItemAsync('cultural_preference', settingsFromAPI.culturalPreference),
        SecureStore.setItemAsync('user_country', settingsFromAPI.country),
      ]);

      setOriginalSettings(settingsFromAPI);
      setHasUnsavedChanges(false);

    } catch (error) {
      console.error('Error fetching settings:', error);
      Alert.alert(t('error'), t('failed_load_settings_server'), [{ text: t('ok') }]);
      await loadStoredSettings();
    } finally {
      setIsLoading(false);
    }
  };

  const saveSettings = async (skipSuccessAlert: boolean = false): Promise<boolean> => {
    try {
      setIsSaving(true);
      const token = await SecureStore.getItemAsync('token');
      if (!token) {
        Alert.alert(t('error'), t('no_auth_token'), [{ text: t('ok') }]);
        return false;
      }

      const payload = {
        language: REVERSE_LANGUAGE_MAP[language] || 'en',
        font_size: REVERSE_TEXT_SIZE_MAP[textSize] || 'medium',
        accent,
        cultural_preference: culturalPreference,
        time_zone: timezone,
        country,
      };

      const response = await fetch(`${API_BASE_URL}/user/settings/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Token ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`Failed to save settings: ${response.status}`);
      }

      await Promise.all([
        SecureStore.setItemAsync('user_country', country),
        SecureStore.setItemAsync('text_size', textSize),
        SecureStore.setItemAsync('accent', accent),
        SecureStore.setItemAsync('cultural_preference', culturalPreference),
        SecureStore.setItemAsync('timezone', timezone),
        SecureStore.setItemAsync('settings_just_updated', 'true'),
        SecureStore.setItemAsync('settings_update_timestamp', Date.now().toString()),
      ]);
      
      setOriginalSettings({ language, textSize, accent, culturalPreference, timezone, country });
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

  const navigateBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  // ============================================================================
  // EVENT HANDLERS
  // ============================================================================

  const handleBackNavigation = () => {
    if (hasUnsavedChanges) {
      setUnsavedChangesModalVisible(true);
    } else {
      navigateBack();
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
    navigateBack();
  };

  const handleSaveFromModal = async () => {
    setUnsavedChangesModalVisible(false);
    const success = await saveSettings(true);
    if (success) {
      navigateBack();
    }
  };

  const handleCountryChange = (newCountry: string) => {
    setCountry(newCountry);
    setCountryModalVisible(false);
    const newTimezone = newCountry === 'India' ? 'Asia/Kolkata' : 'America/New_York';
    setTimezone(newTimezone);
  };

  const getCurrentTimezoneDisplay = (): string => {
    const timezoneOption = TIMEZONE_OPTIONS.find(tz => tz.value === timezone);
    return timezoneOption ? `${t(timezoneOption.tKey)} (${timezoneOption.offset})` : timezone;
  };

  // ============================================================================
  // EFFECTS
  // ============================================================================

  useEffect(() => {
    checkForChanges();
  }, [language, textSize, accent, culturalPreference, timezone, country]);

  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      if (hasUnsavedChanges) {
        saveSettings(true).then((success) => {
          if (success) {
            navigateBack();
          }
        });
        return true;
      }
      return false;
    });

    return () => backHandler.remove();
  }, [hasUnsavedChanges, language, textSize, accent, culturalPreference, timezone, country]);

  useEffect(() => {
    const initialize = async () => {
      try {
        setIsLoading(true);
        await loadStoredSettings();
        await Promise.all([getPhoneNumber(), fetchSettings()]);
      } catch (error) {
        console.error('Error initializing settings:', error);
        Alert.alert(t('error'), t('failed_initialize_settings'), [{ text: t('ok') }]);
      } finally {
        setIsLoading(false);
      }
    };
    
    initialize();
  }, []);

  // ============================================================================
  // SUB-COMPONENTS
  // ============================================================================

  interface SettingRowProps {
    label: string;
    value?: string;
    onPress?: () => void;
    hasArrow?: boolean;
    icon?: React.ReactNode;
    disabled?: boolean;
    valueFontSize?: number;
    labelFontSize?: number;
  }

  const SettingRow: React.FC<SettingRowProps> = ({
    label,
    value,
    onPress,
    hasArrow = true,
    icon,
    disabled = false,
    valueFontSize,
    labelFontSize
  }) => {
    const useRightArrow = [t('edit_profile'), t('my_privacy'), t('about_aayu'), t('help_center')].includes(label);
    
    return (
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={onPress && !disabled ? 0.6 : 1}
        style={[styles.row, disabled && styles.rowDisabled]}
        disabled={disabled}
      >
        {icon && <View style={styles.left}>{icon}</View>}
        <View style={styles.middle}>
          <ThemedText style={[styles.label, { fontSize: getFontSize() }, disabled && styles.labelDisabled]}>
            {label}
          </ThemedText>
        </View>
        <View style={styles.right}>
          {value && (
            <ThemedText style={[
              styles.value, 
              { fontSize: valueFontSize || (textSize === 'Large' ? 14 : getFontSize()) }, 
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

  interface ModalOptionProps {
    label: string;
    isSelected: boolean;
    onPress: () => void;
    offset?: string;
  }

  const ModalOption: React.FC<ModalOptionProps> = ({ label, isSelected, onPress, offset }) => (
    <TouchableOpacity
      style={[styles.modalOption, isSelected && styles.modalOptionSelected]}
      onPress={onPress}
    >
      <View style={offset ? styles.timezoneOptionContent : undefined}>
        <ThemedText
          style={[
            styles.modalOptionText,
            { fontSize: getFontSize() },
            isSelected && styles.modalOptionTextSelected
          ]}
        >
          {label}
        </ThemedText>
        {offset && (
          <ThemedText
            style={[
              styles.timezoneOffset,
              { fontSize: getFontSize() - 2 },
              isSelected && { color: '#6c63ff' }
            ]}
          >
            {offset}
          </ThemedText>
        )}
      </View>
    </TouchableOpacity>
  );

  // ============================================================================
  // RENDER
  // ============================================================================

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
      {/* Header */}
      <View style={styles.headerContainer}>
        <View style={styles.navbar}>
          <TouchableOpacity
            onPress={handleBackNavigation}
            style={styles.navButton}
            accessibilityLabel={t('back_button')}
          >
            <Ionicons name="chevron-back-outline" size={24} color="#222" style={{ marginTop: 8 }} />
          </TouchableOpacity>
          
          <ThemedText style={[styles.navbarTitle, { fontSize: getFontSize() + 8 }]} numberOfLines={1}>
            {t('settings')}
          </ThemedText>

          <TouchableOpacity
            onPress={() => saveSettings(false)}
            style={styles.navButton}
            accessibilityLabel={t('save_settings')}
            disabled={isSaving}
          >
            {isSaving ? (
              <ActivityIndicator size="small" style={{ paddingTop: 8 }} color={hasUnsavedChanges ? '#fff' : '#6c63ff'} />
            ) : (
              <ThemedText style={[styles.saveButtonText, { fontSize: getFontSize() }]}>
                {t('save')}
              </ThemedText>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Modals */}
      <UnsavedChangesModal
        visible={unsavedChangesModalVisible}
        onDiscard={handleDiscardChanges}
        onSave={handleSaveFromModal}
      />

      <SuccessAlertBox
        visible={successAlertVisible}
        onClose={() => setSuccessAlertVisible(false)}
      />

      <DeleteAccountModalV2
        visible={logoutModalVisible}
        onCancel={() => setLogoutModalVisible(false)}
        onConfirm={() => {
          setLogoutModalVisible(false);
          signout();
        }}
      />

      {/* Language Modal */}
      <AnimatedModal visible={languageModalVisible} onClose={() => setLanguageModalVisible(false)}>
        <ThemedText style={[styles.modalTitle, { fontSize: getFontSize() + 2 }]}>
          {t('Select your language')}
        </ThemedText>
        <ScrollView showsVerticalScrollIndicator={false}>
          {[
            { label: t('english'), value: 'English' as Language },
            { label: t('hindi'), value: 'Hindi' as Language },
          ].map((lang) => (
            <ModalOption
              key={lang.value}
              label={lang.label}
              isSelected={language === lang.value}
              onPress={() => {
                setLanguage(lang.value);
                setLanguageModalVisible(false);
              }}
            />
          ))}
        </ScrollView>
      </AnimatedModal>

      {/* Country Modal */}
      <AnimatedModal visible={countryModalVisible} onClose={() => setCountryModalVisible(false)}>
        <ThemedText style={[styles.modalTitle, { fontSize: getFontSize() + 2 }]}>
          {t('country')}
        </ThemedText>
        <ScrollView showsVerticalScrollIndicator={false}>
          {[
            { label: t('india'), value: 'India' },
            { label: t('us_country'), value: 'US' },
          ].map((c) => (
            <ModalOption
              key={c.value}
              label={c.label}
              isSelected={country === c.value}
              onPress={() => handleCountryChange(c.value)}
            />
          ))}
        </ScrollView>
      </AnimatedModal>

      {/* Timezone Modal */}
      <AnimatedModal visible={timezoneModalVisible} onClose={() => setTimezoneModalVisible(false)}>
        <ThemedText style={[styles.modalTitle, { fontSize: getFontSize() + 2 }]}>
          {t('timezone')}
        </ThemedText>
        <ScrollView style={styles.modalScrollView} showsVerticalScrollIndicator={false}>
          {TIMEZONE_OPTIONS.map((tz) => (
            <ModalOption
              key={tz.value}
              label={t(tz.tKey)}
              isSelected={timezone === tz.value}
              onPress={() => {
                setTimezone(tz.value);
                setTimezoneModalVisible(false);
              }}
              offset={tz.offset}
            />
          ))}
        </ScrollView>
      </AnimatedModal>

      {/* Accent Modal */}
      <AnimatedModal visible={accentModalVisible} onClose={() => setAccentModalVisible(false)}>
        <ThemedText style={[styles.modalTitle, { fontSize: getFontSize() + 2 }]}>
          {t('accent')}
        </ThemedText>
        <ScrollView showsVerticalScrollIndicator={false}>
          {ACCENT_OPTIONS.map((accentOption) => (
            <ModalOption
              key={accentOption}
              label={accentOption === 'indian' ? t('indian') : 'US'}
              isSelected={accent === accentOption}
              onPress={() => {
                setAccent(accentOption);
                setAccentModalVisible(false);
              }}
            />
          ))}
        </ScrollView>
      </AnimatedModal>

      {/* Cultural Preference Modal */}
      <AnimatedModal visible={culturalPreferenceModalVisible} onClose={() => setCulturalPreferenceModalVisible(false)}>
        <ThemedText style={[styles.modalTitle, { fontSize: getFontSize() + 2 }]}>
          {t('cultural_preference')}
        </ThemedText>
        <ScrollView showsVerticalScrollIndicator={false}>
          {[
            { label: t('indian'), value: 'indian' as CulturalPreference },
            { label: t('us_accent'), value: 'US' as CulturalPreference },
          ].map((cp) => (
            <ModalOption
              key={cp.value}
              label={cp.label}
              isSelected={culturalPreference === cp.value}
              onPress={() => {
                setCulturalPreference(cp.value);
                setCulturalPreferenceModalVisible(false);
              }}
            />
          ))}
        </ScrollView>
      </AnimatedModal>

      {/* Main Content */}
      <ScrollView style={styles.container}>
        {/* Account Section */}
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
        />
        <SettingRow 
          label={t('my_privacy')} 
          onPress={() => router.push('/my-privacy')} 
        />

        {/* Voice & Audio Section */}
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
        />

        {/* Language Section */}
        <ThemedText type="title" style={[styles.sectionTitleMain, { fontSize: getFontSize() + 4 }]}>
          {t('language')}
        </ThemedText>
        <SettingRow
          label={t('main_language')}
          value={t(language.toLowerCase())}
          onPress={() => setLanguageModalVisible(true)}
        />

        {/* Country Section */}
        <ThemedText type="title" style={[styles.sectionTitleMain, { fontSize: getFontSize() + 4 }]}>
          {t('country')}
        </ThemedText>
        <SettingRow
          label={t('country')}
          value={country === 'US' ? t('us_country') : t(country.toLowerCase())}
          onPress={() => setCountryModalVisible(true)}
        />

        {/* Cultural Preference Section */}
        <ThemedText type="title" style={[styles.sectionTitleMain, { fontSize: getFontSize() + 4 }]}>
          {t('cultural_preference')}
        </ThemedText>
        <SettingRow
          label={t('cultural_preference')}
          value={t(culturalPreference)}
          onPress={() => setCulturalPreferenceModalVisible(true)}
        />

        {/* Text Size Section */}
        <ThemedText type="title" style={[styles.sectionTitleMain, { fontSize: getFontSize() + 4 }]}>
          {t('text_size')}
        </ThemedText>
        <View style={styles.textSizeRow}>
          {TEXT_SIZE_OPTIONS.map((size) => (
            <TouchableOpacity
              key={size}
              style={[styles.textSizeButton, textSize === size && styles.textSizeButtonActive]}
              onPress={() => setTextSize(size)}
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

        {/* Timezone Section */}
        <ThemedText type="title" style={[styles.sectionTitleMain, { fontSize: getFontSize() + 4 }]}>
          {t('timezone')}
        </ThemedText>
        <SettingRow
          label={t('current_timezone')}
          value={getCurrentTimezoneDisplay()}
          onPress={() => setTimezoneModalVisible(true)}
          valueFontSize={textSize === 'Large' ? 12 : getFontSize() - 2}
        />

        {/* Support Section */}
        <ThemedText type="title" style={[styles.sectionTitleMain, { fontSize: getFontSize() + 4 }]}>
          {t('support')}
        </ThemedText>
        <SettingRow
          label={t('help_center')}
          onPress={() => router.push('/help-center')}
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
        />

        {/* Logout Button */}
        <TouchableOpacity style={styles.logout} onPress={() => setLogoutModalVisible(true)}>
          <View style={{ justifyContent: 'center', alignItems: 'center', marginTop: 5 }}>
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

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  safeAreaContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  headerContainer: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    marginTop: -38,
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
  saveButtonText: {
    color: '#6c63ff',
    fontWeight: '600',
    paddingTop: 8,
  },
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
});