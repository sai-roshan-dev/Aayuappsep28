import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  TextInput,
  Animated,
  Easing,
  ListRenderItemInfo,
} from 'react-native';
import { useLanguage } from '@/context/LanguageContext';

interface Country {
  code: string;
  callingCode: string;
  nameEn: string;
  nameHi: string;
  flag: string;
  cca2: string;
}

interface CustomCountryPickerProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (country: Country) => void;
  selectedCountry?: string;
  paddingTop?: number;
}

interface AnimatedCountryItemProps {
  item: Country;
  isSelected: boolean;
  onPress: () => void;
  countryName: string;
}

const COUNTRIES: Country[] = [
  { code: 'AU', callingCode: '+61', nameEn: 'Australia', nameHi: 'ऑस्ट्रेलिया', flag: '🇦🇺', cca2: 'AU' },
  { code: 'AR', callingCode: '+54', nameEn: 'Argentina', nameHi: 'अर्जेंटीना', flag: '🇦🇷', cca2: 'AR' },
  { code: 'BR', callingCode: '+55', nameEn: 'Brazil', nameHi: 'ब्राज़ील', flag: '🇧🇷', cca2: 'BR' },
  { code: 'CA', callingCode: '+1', nameEn: 'Canada', nameHi: 'कनाडा', flag: '🇨🇦', cca2: 'CA' },
  { code: 'EG', callingCode: '+20', nameEn: 'Egypt', nameHi: 'मिस्र', flag: '🇪🇬', cca2: 'EG' },
  { code: 'FR', callingCode: '+33', nameEn: 'France', nameHi: 'फ्रांस', flag: '🇫🇷', cca2: 'FR' },
  { code: 'DE', callingCode: '+49', nameEn: 'Germany', nameHi: 'जर्मनी', flag: '🇩🇪', cca2: 'DE' },
  { code: 'IN', callingCode: '+91', nameEn: 'India', nameHi: 'भारत', flag: '🇮🇳', cca2: 'IN' },
  { code: 'IT', callingCode: '+39', nameEn: 'Italy', nameHi: 'इटली', flag: '🇮🇹', cca2: 'IT' },
  { code: 'ID', callingCode: '+62', nameEn: 'Indonesia', nameHi: 'इंडोनेशिया', flag: '🇮🇩', cca2: 'ID' },
  { code: 'JP', callingCode: '+81', nameEn: 'Japan', nameHi: 'जापान', flag: '🇯🇵', cca2: 'JP' },
  { code: 'MX', callingCode: '+52', nameEn: 'Mexico', nameHi: 'मेक्सिको', flag: '🇲🇽', cca2: 'MX' },
  { code: 'RU', callingCode: '+7', nameEn: 'Russia', nameHi: 'रूस', flag: '🇷🇺', cca2: 'RU' },
  { code: 'ZA', callingCode: '+27', nameEn: 'South Africa', nameHi: 'दक्षिण अफ्रीका', flag: '🇿🇦', cca2: 'ZA' },
  { code: 'TR', callingCode: '+90', nameEn: 'Turkey', nameHi: 'तुर्की', flag: '🇹🇷', cca2: 'TR' },
  { code: 'US', callingCode: '+1', nameEn: 'United States', nameHi: 'संयुक्त राज्य अमेरिका', flag: '🇺🇸', cca2: 'US' },
  { code: 'GB', callingCode: '+44', nameEn: 'United Kingdom', nameHi: 'यूनाइटेड किंगडम', flag: '🇬🇧', cca2: 'GB' },
] as const;

const ANIMATION_DURATIONS = {
  open: 800,
  close: 350,
  press: 100,
  pressRelease: 150,
} as const;

const ANIMATION_EASINGS = {
  openSlide: Easing.bezier(0.25, 0.46, 0.45, 0.94),
  openBackdrop: Easing.out(Easing.quad),
  closeSlide: Easing.bezier(0.4, 0.0, 0.6, 1),
  closeBackdrop: Easing.in(Easing.quad),
  pressIn: Easing.out(Easing.quad),
  pressOut: Easing.out(Easing.cubic),
} as const;

const ANIMATION_VALUES = {
  slideStart: 600,
  slideEnd: 0,
  backdropStart: 0,
  backdropEnd: 1,
  scaleNormal: 1,
  scalePressed: 0.96,
} as const;

const DEFAULT_PADDING_TOP = 250;
const ACTIVE_OPACITY = 0.7;

const COLORS = {
  modalBackground: 'rgba(0, 0, 0, 0.5)',
  contentBackground: '#fff',
  searchBackground: '#f5f5f5',
  searchBorder: '#ddd',
  searchText: '#222',
  placeholderFocused: 'rgba(0, 0, 0, 0.2)',
  placeholderUnfocused: 'rgba(0, 0, 0, 1)',
  selectedItemBackground: 'rgba(108, 99, 255, 0.08)',
} as const;

const AnimatedCountryItem = React.memo(
  ({ item, isSelected, onPress, countryName }: AnimatedCountryItemProps) => {
    const scaleAnim = useRef(new Animated.Value(ANIMATION_VALUES.scaleNormal)).current;

    const handlePress = useCallback(() => {
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: ANIMATION_VALUES.scalePressed,
          duration: ANIMATION_DURATIONS.press,
          useNativeDriver: true,
          easing: ANIMATION_EASINGS.pressIn,
        }),
        Animated.timing(scaleAnim, {
          toValue: ANIMATION_VALUES.scaleNormal,
          duration: ANIMATION_DURATIONS.pressRelease,
          useNativeDriver: true,
          easing: ANIMATION_EASINGS.pressOut,
        }),
      ]).start(() => onPress());
    }, [scaleAnim, onPress]);

    return (
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <TouchableOpacity
          style={[styles.countryItem, isSelected && styles.selectedItem]}
          onPress={handlePress}
          activeOpacity={ACTIVE_OPACITY}
        >
          <Text style={styles.flag}>{item.flag}</Text>
          <Text style={styles.callingCode}>{item.callingCode}</Text>
          <Text style={styles.countryName}>{countryName}</Text>
        </TouchableOpacity>
      </Animated.View>
    );
  }
);

AnimatedCountryItem.displayName = 'AnimatedCountryItem';

export default function CustomCountryPicker({
  visible,
  onClose,
  onSelect,
  selectedCountry,
  paddingTop = DEFAULT_PADDING_TOP,
}: CustomCountryPickerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const { t, language } = useLanguage();

  const slideAnim = useRef(new Animated.Value(ANIMATION_VALUES.slideStart)).current;
  const backdropAnim = useRef(new Animated.Value(ANIMATION_VALUES.backdropStart)).current;

  const openModal = useCallback(() => {
    setIsModalVisible(true);

    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: ANIMATION_VALUES.slideEnd,
        duration: ANIMATION_DURATIONS.open,
        useNativeDriver: true,
        easing: ANIMATION_EASINGS.openSlide,
      }),
      Animated.timing(backdropAnim, {
        toValue: ANIMATION_VALUES.backdropEnd,
        duration: ANIMATION_DURATIONS.open,
        useNativeDriver: true,
        easing: ANIMATION_EASINGS.openBackdrop,
      }),
    ]).start();
  }, [slideAnim, backdropAnim]);

  const closeModal = useCallback(() => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: ANIMATION_VALUES.slideStart,
        duration: ANIMATION_DURATIONS.close,
        useNativeDriver: true,
        easing: ANIMATION_EASINGS.closeSlide,
      }),
      Animated.timing(backdropAnim, {
        toValue: ANIMATION_VALUES.backdropStart,
        duration: ANIMATION_DURATIONS.close,
        useNativeDriver: true,
        easing: ANIMATION_EASINGS.closeBackdrop,
      }),
    ]).start(() => {
      setIsModalVisible(false);
      setSearchQuery('');
      setIsSearchFocused(false);
    });
  }, [slideAnim, backdropAnim]);

  useEffect(() => {
    if (visible) {
      openModal();
    } else {
      closeModal();
    }
  }, [visible, openModal, closeModal]);

  const filteredCountries = useMemo(() => {
    return COUNTRIES.filter((country) => {
      const query = searchQuery.toLowerCase();
      const countryName = language === 'Hindi' ? country.nameHi : country.nameEn;
      return (
        countryName.toLowerCase().includes(query) || country.callingCode.includes(query)
      );
    });
  }, [searchQuery, language]);

  const handleSelectCountry = useCallback(
    (item: Country) => {
      onSelect(item);
      setSearchQuery('');
      onClose();
    },
    [onSelect, onClose]
  );

  const handleSearchFocus = useCallback(() => {
    setIsSearchFocused(true);
  }, []);

  const handleSearchBlur = useCallback(() => {
    setIsSearchFocused(false);
  }, []);

  const handleSearchChange = useCallback((text: string) => {
    setSearchQuery(text);
  }, []);

  const handleBackdropPress = useCallback(() => {
    onClose();
  }, [onClose]);

  const handleContentPress = useCallback((e: any) => {
    e.stopPropagation();
  }, []);

  const renderCountryItem = useCallback(
    ({ item }: ListRenderItemInfo<Country>) => {
      const isSelected = selectedCountry === item.callingCode;
      const countryName = language === 'Hindi' ? item.nameHi : item.nameEn;

      return (
        <AnimatedCountryItem
          item={item}
          isSelected={isSelected}
          onPress={() => handleSelectCountry(item)}
          countryName={countryName}
        />
      );
    },
    [selectedCountry, language, handleSelectCountry]
  );

  const keyExtractor = useCallback((item: Country) => item.code, []);

  const placeholderColor = useMemo(
    () => (isSearchFocused ? COLORS.placeholderFocused : COLORS.placeholderUnfocused),
    [isSearchFocused]
  );

  const backdropStyle = useMemo(
    () => [
      StyleSheet.absoluteFill,
      {
        backgroundColor: COLORS.modalBackground,
        opacity: backdropAnim,
      },
    ],
    [backdropAnim]
  );

  const modalContentStyle = useMemo(
    () => [
      styles.modalContent,
      {
        transform: [{ translateY: slideAnim }],
      },
    ],
    [slideAnim]
  );

  const modalContainerStyle = useMemo(
    () => [styles.modalContainer, { paddingTop }],
    [paddingTop]
  );

  return (
    <Modal
      visible={isModalVisible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <TouchableOpacity
        style={modalContainerStyle}
        activeOpacity={1}
        onPress={handleBackdropPress}
      >
        <Animated.View style={backdropStyle} />

        <Animated.View style={modalContentStyle}>
          <TouchableOpacity
            activeOpacity={1}
            onPress={handleContentPress}
            style={styles.contentTouchable}
          >
            <TextInput
              style={styles.searchInput}
              placeholder={t('select_country')}
              placeholderTextColor={placeholderColor}
              value={searchQuery}
              onChangeText={handleSearchChange}
              onFocus={handleSearchFocus}
              onBlur={handleSearchBlur}
              autoCapitalize="none"
              autoCorrect={false}
            />

            <FlatList
              data={filteredCountries}
              keyExtractor={keyExtractor}
              renderItem={renderCountryItem}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listContent}
              keyboardShouldPersistTaps="handled"
            />
          </TouchableOpacity>
        </Animated.View>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.contentBackground,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingTop: 32,
    paddingBottom: 40,
    flex: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  contentTouchable: {
    flex: 1,
  },
  searchInput: {
    marginHorizontal: 24,
    marginBottom: 20,
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: COLORS.searchBackground,
    borderWidth: 1,
    borderColor: COLORS.searchBorder,
    borderRadius: 10,
    fontSize: 18,
    color: COLORS.searchText,
    fontWeight: '500',
  },
  listContent: {
    paddingBottom: 20,
  },
  countryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 50,
    backgroundColor: COLORS.contentBackground,
  },
  selectedItem: {
    backgroundColor: COLORS.selectedItemBackground,
  },
  flag: {
    fontSize: 22,
    marginRight: 16,
    width: 32,
  },
  callingCode: {
    fontSize: 16,
    fontWeight: '400',
    color: COLORS.searchText,
    marginRight: 0,
    width: 50,
  },
  countryName: {
    fontSize: 16,
    fontWeight: '400',
    color: COLORS.searchText,
    flex: 1,
  },
});