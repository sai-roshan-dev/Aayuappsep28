import React, { useState, useMemo, useCallback } from 'react';
import { View, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { ThemedText } from '@/components/ThemedText';
import { useLanguage } from '@/context/LanguageContext';
import { useTextSize } from '@/context/TextSettingsContext';
import ErrorAlertBox from '@/components/ErrorAlertBox';
import SuccessAlertBox from '@/components/editsuccesbox';

// Constants
const API_URL = 'https://bot.swarnaayu.com/user/update_profile/';
const HEADER_ICON_SIZE = 28;
const MIN_AGE = 1;
const MAX_AGE = 150;

// Types
type TextSizeType = 'Small' | 'Medium' | 'Large';
type GenderType = 'Male' | 'Female' | 'Prefer not to say';

interface FontSizes {
  largeTitle: number;
  title: number;
  subtitle: number;
  body: number;
  caption: number;
  small: number;
}

// Font configuration
const TEXT_SIZE_MULTIPLIERS: Record<TextSizeType, number> = {
  Small: 0.875,
  Medium: 1.0,
  Large: 1.125,
};

const BASE_FONT_SIZES: FontSizes = {
  largeTitle: 28,
  title: 22,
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
  small: 1.429,
} as const;

const GENDER_OPTIONS: GenderType[] = ['Male', 'Female', 'Prefer not to say'];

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

const isValidAge = (age: string): boolean => {
  const ageNum = Number(age);
  return !isNaN(ageNum) && ageNum >= MIN_AGE && ageNum <= MAX_AGE;
};

const getGenderTranslationKey = (gender: GenderType): string => {
  const genderMap: Record<GenderType, string> = {
    'Male': 'male',
    'Female': 'female',
    'Prefer not to say': 'prefer_not_to_say',
  };
  return genderMap[gender];
};

export default function EditProfileScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const { textSize } = useTextSize();

  const [name, setName] = useState<string>('');
  const [age, setAge] = useState<string>('');
  const [gender, setGender] = useState<GenderType>('Male');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorVisible, setErrorVisible] = useState<boolean>(false);
  const [successVisible, setSuccessVisible] = useState<boolean>(false);

  // Memoized values
  const fontSizes = useMemo(() => calculateFontSizes(textSize), [textSize]);
  const dynamicStyles = useMemo(() => createDynamicStyles(fontSizes), [fontSizes]);

  // Event handlers
  const handleBack = useCallback(() => {
    if (router.canGoBack && router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }, [router]);

  const handleSuccessClose = useCallback(() => {
    setSuccessVisible(false);
    router.back();
  }, [router]);

  const handleErrorClose = useCallback(() => {
    setErrorVisible(false);
  }, []);

  const validateForm = useCallback((): boolean => {
    if (!name.trim() || !age.trim()) {
      setErrorVisible(true);
      return false;
    }

    if (!isValidAge(age)) {
      setErrorVisible(true);
      return false;
    }

    return true;
  }, [name, age]);

  const updateProfile = async (token: string): Promise<boolean> => {
    const response = await fetch(API_URL, {
      method: 'PATCH',
      headers: {
        'Authorization': `Token ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        full_name: name,
        age: Number(age),
        gender: gender.toLowerCase(),
      }),
    });

    return response.ok;
  };

  const handleSave = useCallback(async () => {
    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const token = await SecureStore.getItemAsync('token');
      
      if (!token) {
        setErrorVisible(true);
        return;
      }

      const success = await updateProfile(token);

      if (success) {
        setSuccessVisible(true);
      } else {
        setErrorVisible(true);
      }
    } catch (error) {
      console.error('Profile update error:', error);
      setErrorVisible(true);
    } finally {
      setLoading(false);
    }
  }, [name, age, gender, validateForm]);

  // Render methods
  const renderHeader = () => (
    <View style={styles.header}>
      <TouchableOpacity
        style={styles.backButton}
        onPress={handleBack}
        accessibilityLabel={t('back_button')}
        accessibilityRole="button"
        activeOpacity={0.7}
      >
        <Ionicons 
          name="chevron-back-outline" 
          size={HEADER_ICON_SIZE} 
          color="#222" 
          style={styles.headerIcon}
        />
      </TouchableOpacity>

      <ThemedText type="title" style={[styles.headerTitle, dynamicStyles.title]}>
        {t('edit_profile')}
      </ThemedText>

      <View style={styles.rightPlaceholder} />
    </View>
  );

  const renderGenderOption = (genderOption: GenderType) => {
    const isSelected = gender === genderOption;
    
    return (
      <TouchableOpacity
        key={genderOption}
        style={styles.genderOption}
        onPress={() => setGender(genderOption)}
        activeOpacity={0.7}
      >
        <View style={[styles.radio, isSelected && styles.radioSelected]}>
          {isSelected && <View style={styles.radioDot} />}
        </View>
        <ThemedText style={[styles.genderLabel, dynamicStyles.caption]}>
          {t(getGenderTranslationKey(genderOption))}
        </ThemedText>
      </TouchableOpacity>
    );
  };

  const renderForm = () => (
    <View style={styles.form}>
      <ThemedText style={[styles.label, dynamicStyles.subtitle]}>
        {t('name')}
      </ThemedText>
      <TextInput
        style={[styles.input, dynamicStyles.body]}
        placeholder={t('name')}
        placeholderTextColor="#b3aefc"
        value={name}
        onChangeText={setName}
        autoCapitalize="words"
        autoCorrect={false}
      />

      <ThemedText style={[styles.label, styles.labelSpacing, dynamicStyles.subtitle]}>
        {t('age')}
      </ThemedText>
      <TextInput
        style={[styles.input, dynamicStyles.body]}
        placeholder={t('age')}
        placeholderTextColor="#b3aefc"
        value={age}
        onChangeText={setAge}
        keyboardType="numeric"
        maxLength={3}
      />

      <ThemedText style={[styles.label, styles.labelSpacing, dynamicStyles.subtitle]}>
        {t('gender')}
      </ThemedText>
      <View style={styles.genderRow}>
        {GENDER_OPTIONS.map(renderGenderOption)}
      </View>

      <TouchableOpacity 
        style={styles.saveButton} 
        onPress={handleSave} 
        disabled={loading}
        activeOpacity={0.8}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <ThemedText style={[styles.saveButtonText, dynamicStyles.subtitle]}>
            {t('save')}
          </ThemedText>
        )}
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      {renderHeader()}
      {renderForm()}

      <ErrorAlertBox visible={errorVisible} onClose={handleErrorClose} />
      <SuccessAlertBox visible={successVisible} onClose={handleSuccessClose} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 62,
    paddingHorizontal: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerIcon: {
    marginTop: 2,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontWeight: '700',
    color: '#111',
    paddingVertical: 8,
    paddingTop: 10,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  rightPlaceholder: {
    width: 44,
  },
  form: {
    padding: 20,
  },
  label: {
    fontWeight: '600',
    color: '#111',
    marginBottom: 8,
  },
  labelSpacing: {
    marginTop: 24,
  },
  input: {
    borderWidth: 1.5,
    borderColor: '#a99af7',
    borderRadius: 10,
    padding: 14,
    color: '#222',
    backgroundColor: '#fff',
  },
  genderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 32,
  },
  genderOption: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 28,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#6c63ff',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  radioSelected: {
    borderColor: '#6c63ff',
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#6c63ff',
  },
  genderLabel: {
    color: '#222',
  },
  saveButton: {
    backgroundColor: '#6c63ff',
    borderRadius: 10,
    paddingVertical: 18,
    alignItems: 'center',
    marginTop: 16,
  },
  saveButtonText: {
    color: '#fff',
    fontWeight: '700',
    includeFontPadding: false,
    textAlignVertical: 'center',
    paddingTop: 4,
  },
});