import React, { useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../context/LanguageContext';
import { useTextSize } from '../context/TextSettingsContext';
import * as SecureStore from 'expo-secure-store';

const { width } = Dimensions.get('window');

export default function LanguageOnboarding() {
  const { language, setLanguage, t } = useLanguage();
  const router = useRouter();
  const { textSize } = useTextSize();

  const fontSizes = useMemo(() => {
    const multipliers = {
      Small: 0.875,
      Medium: 1.0,
      Large: 1.125
    };
    const multiplier = multipliers[textSize];
    return {
      title: Math.round(24 * multiplier),
      subtitle: Math.round(18 * multiplier),
      body: Math.round(16 * multiplier),
    };
  }, [textSize]);

  const dynamicStyles = useMemo(() => StyleSheet.create({
    question: {
      fontSize: fontSizes.title,
      fontWeight: '600',
      color: '#111',
      textAlign: 'center',
      marginBottom: 48,
      lineHeight: Math.round(fontSizes.title * 1.5),
    },
    radioLabel: {
      fontSize: fontSizes.subtitle,
      color: '#222',
      fontWeight: '400',
    },
    radioLabelSelected: {
      color: '#564CF3',
      fontWeight: '700',
    },
    buttonText: {
      color: '#fff',
      fontSize: fontSizes.body,
      fontWeight: '700',
    },
  }), [fontSizes]);

  const LANGUAGES = [
    { label: t('english'), value: 'English' as const },
    { label: t('hindi'), value: 'Hindi' as const },
  ];

  const handleLanguageSelection = async (selectedLanguage: 'English' | 'Hindi') => {
    // Update UI immediately for a responsive feel.
    if (setLanguage) {
      setLanguage(selectedLanguage);
    }

    // Store the choice in a temporary key. The OTP screen will use this after login.
    try {
      await SecureStore.setItemAsync('pending_language_selection', selectedLanguage);
      console.log(`ONBOARDING: Stored '${selectedLanguage}' in temporary key for post-login sync.`);
    } catch (error) {
      console.error('ONBOARDING: Failed to store pending language selection.', error);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <TouchableOpacity style={styles.backButton} onPress={() => router.replace('/font-size-onboarding' as any)}>
<Ionicons name="chevron-back-outline" size={28} color="#222" />
      </TouchableOpacity>
      <Text style={dynamicStyles.question}>{t('language_preference_question')}</Text>
      <View style={styles.radioGroup}>
        {LANGUAGES.map((lang) => (
          <TouchableOpacity
            key={lang.value}
            style={styles.radioOption}
            onPress={() => handleLanguageSelection(lang.value)}
          >
            <View style={[styles.radioCircle, language === lang.value && styles.radioCircleSelected]}>
              {language === lang.value && <View style={styles.radioDot} />}
            </View>
            <Text style={[dynamicStyles.radioLabel, language === lang.value && dynamicStyles.radioLabelSelected]}>{lang.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <TouchableOpacity
        style={[styles.button, !language && styles.buttonDisabled]}
        onPress={() => router.replace('/onboarding-container' as any)}
        disabled={!language}
      >
        <Text style={dynamicStyles.buttonText}>{t('proceed')}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
  flex: 1,
  backgroundColor: '#fff',
  justifyContent: 'flex-start',  // Change from 'center' to 'flex-start'
  alignItems: 'center',
  paddingHorizontal: 24,
  paddingTop: 120,  // Add top padding to position content below back button
},
  backButton: {
    position: 'absolute',
    top: 24,
    left: 24,
    zIndex: 10,
  },
  radioGroup: {
    width: width * 0.7,
    alignSelf: 'center',
    marginBottom: 48,
    marginLeft: 30,
    marginTop: 40,
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 28,
    
  },
  radioCircle: {
    height: 28,
    width: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#222',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    marginRight: 16,
  },
  radioCircleSelected: {
  borderColor: '#564CF3',
  backgroundColor: '#564CF3',  // Add this line - fills the circle with purple
},
  radioDot: {
  height: 10,
  width: 10,
  borderRadius: 7,
  backgroundColor: '#fff',  // Change from '#564CF3' to '#fff' - makes dot white
},
  button: {
    position: 'absolute',
    bottom: 48,
    left: 24,
    right: 24,
    backgroundColor: '#564CF3',
    paddingVertical: 20,
    borderRadius: 6,
    alignItems: 'center',
    width: width - 48,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
});

