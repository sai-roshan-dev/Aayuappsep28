import React, { useState, useRef, useEffect } from 'react';
import { View, Text, Modal, TouchableOpacity, FlatList, StyleSheet, TextInput, Animated, Easing } from 'react-native';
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
];

// Animated Country Item Component
const AnimatedCountryItem = ({ 
  item, 
  isSelected, 
  onPress, 
  countryName 
}: { 
  item: Country; 
  isSelected: boolean; 
  onPress: () => void; 
  countryName: string;
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.96,
        duration: 100,
        useNativeDriver: true,
        easing: Easing.out(Easing.quad),
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
        easing: Easing.out(Easing.cubic),
      })
    ]).start(() => onPress());
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        style={[styles.countryItem, isSelected && styles.selectedItem]}
        onPress={handlePress}
        activeOpacity={0.7}
      >
        <Text style={styles.flag}>{item.flag}</Text>
        <Text style={styles.callingCode}>{item.callingCode}</Text>
        <Text style={styles.countryName}>{countryName}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
};

export default function CustomCountryPicker({
  visible,
  onClose,
  onSelect,
  selectedCountry,
  paddingTop = 250,
}: CustomCountryPickerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const { t, language } = useLanguage();

  // Animation refs
  const slideAnim = useRef(new Animated.Value(600)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;

  // Trigger animation when visible prop changes
  useEffect(() => {
    if (visible) {
      setIsModalVisible(true);
      
      // SLOW GRACEFUL RISE - Like reverse gravity, floating upward
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 800, // Slower for graceful, watchable motion
          useNativeDriver: true,
          easing: Easing.bezier(0.25, 0.46, 0.45, 0.94), // Gentle ease-out curve
        }),
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
          easing: Easing.out(Easing.quad),
        })
      ]).start();
    } else {
      // Smooth close animation (faster than open)
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 600,
          duration: 350,
          useNativeDriver: true,
          easing: Easing.bezier(0.4, 0.0, 0.6, 1),
        }),
        Animated.timing(backdropAnim, {
          toValue: 0,
          duration: 350,
          useNativeDriver: true,
          easing: Easing.in(Easing.quad),
        })
      ]).start(() => {
        setIsModalVisible(false);
        setSearchQuery('');
        setIsSearchFocused(false); // Reset focus state
      });
    }
  }, [visible, slideAnim, backdropAnim]);

  const filteredCountries = COUNTRIES.filter((country) => {
    const query = searchQuery.toLowerCase();
    const countryName = language === 'Hindi' ? country.nameHi : country.nameEn;
    return (
      countryName.toLowerCase().includes(query) ||
      country.callingCode.includes(query)
    );
  });

  const handleSelectCountry = (item: Country) => {
    onSelect(item);
    setSearchQuery('');
    onClose();
  };

  const renderCountryItem = ({ item }: { item: Country }) => {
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
  };

  return (
    <Modal
      visible={isModalVisible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <TouchableOpacity
        style={[styles.modalContainer, { paddingTop }]}
        activeOpacity={1}
        onPress={onClose}
      >
        {/* Animated Backdrop */}
        <Animated.View 
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: 'rgba(0, 0, 0, 0.5)',
              opacity: backdropAnim,
            }
          ]}
        />

        {/* Animated Modal Content */}
        <Animated.View
          style={[
            styles.modalContent,
            {
              transform: [{ translateY: slideAnim }]
            }
          ]}
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={(e) => e.stopPropagation()}
            style={{ flex: 1 }}
          >
            {/* Search Input */}
            <TextInput
              style={styles.searchInput}
              placeholder={t('select_country')}
              placeholderTextColor={isSearchFocused ? 'rgba(0, 0, 0, 0.2)' : 'rgba(0, 0, 0, 1)'}
              value={searchQuery}
              onChangeText={setSearchQuery}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setIsSearchFocused(false)}
              autoCapitalize="none"
              autoCorrect={false}
            />
            
            {/* Country List */}
            <FlatList
              data={filteredCountries}
              keyExtractor={(item) => item.code}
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
    backgroundColor: '#fff',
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
  searchInput: {
    marginHorizontal: 24,
    marginBottom: 20,
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: '#f5f5f5',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    fontSize: 18,
    color: '#222',
    fontWeight: '500'
  },
  listContent: {
    paddingBottom: 20,
  },
  countryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 50,
    backgroundColor: '#fff',
  },
  selectedItem: {
    backgroundColor: 'rgba(108, 99, 255, 0.08)',
  },
  flag: {
    fontSize: 22,
    marginRight: 16,
    width: 32,
  },
  callingCode: {
    fontSize: 16,
    fontWeight: '400',
    color: '#222',
    marginRight: 0,
    width: 50,
  },
  countryName: {
    fontSize: 16,
    fontWeight: '400',
    color: '#222',
    flex: 1,
  },
});