import React, { useMemo, useCallback } from 'react';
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
import * as SecureStore from 'expo-secure-store';
import { logger } from '@/utils/logger';

import { useLanguage } from '@/context/LanguageContext';
import { useTextSize } from '@/context/TextSettingsContext';

const { width } = Dimensions.get('window');

type LanguageType = 'English' | 'Hindi';
type TextSizeType = 'Small' | 'Medium' | 'Large';

const LANGUAGES: ReadonlyArray<{ label: string; value: LanguageType }> = [
  { label: 'english', value: 'English' },
  { label: 'hindi', value: 'Hindi' },
] as const;

const COLORS = {
  background: '#fff',
  text: {
    primary: '#111',
    secondary: '#222',
  },
  primary: '#564CF3',
  white: '#fff',
} as const;

const TEXT_SIZE_MULTIPLIERS: Record<TextSizeType, number> = {
  Small: 0.875,
  Medium: 1.0,
  Large: 1.125,
};

const BASE_FONT_SIZES = {
  title: 26,
  subtitle: 18,
  body: 16,
} as const;

const SECURE_STORE_KEY = 'pending_language_selection';

const SPACING = {
  backButton: { top: 24, left: 24 },
  container: { horizontal: 24, top: 160 },
  radioGroup: { bottom: 48, top: 0, left: 30 },
  button: { bottom: 48, horizontal: 24, vertical: 20 },
  radioOption: { bottom: 20 },
  question: { bottom: 48 },
} as const;

const SIZES = {
  backIcon: 28,
  radioCircle: { size: 28, radius: 14 },
  radioDot: { size: 10, radius: 7 },
  button: { borderRadius: 6 },
} as const;

type FontSizeCalculation = {
  title: number;
  subtitle: number;
  body: number;
};

const calculateFontSizes = (textSize: TextSizeType): FontSizeCalculation => {
  const multiplier = TEXT_SIZE_MULTIPLIERS[textSize];
  return {
    title: Math.round(BASE_FONT_SIZES.title * multiplier),
    subtitle: Math.round(BASE_FONT_SIZES.subtitle * multiplier),
    body: Math.round(BASE_FONT_SIZES.body * multiplier),
  };
};

type RadioOptionProps = {
  label: string;
  value: LanguageType;
  isSelected: boolean;
  onSelect: (value: LanguageType) => void;
  dynamicStyles: ReturnType<typeof createDynamicStyles>;
};

const RadioOption = ({ label, value, isSelected, onSelect, dynamicStyles }: RadioOptionProps) => (
  <TouchableOpacity
    style={styles.radioOption}
    onPress={() => onSelect(value)}
    activeOpacity={0.7}
  >
    <View style={[styles.radioCircle, isSelected && styles.radioCircleSelected]}>
      {isSelected && <View style={styles.radioDot} />}
    </View>
    <Text style={[dynamicStyles.radioLabel, isSelected && dynamicStyles.radioLabelSelected]}>
      {label}
    </Text>
  </TouchableOpacity>
);

const createDynamicStyles = (fontSizes: FontSizeCalculation) =>
  StyleSheet.create({
    question: {
      fontSize: fontSizes.title,
      fontWeight: '600',
      color: COLORS.text.primary,
      textAlign: 'center',
      marginBottom: SPACING.question.bottom,
      lineHeight: Math.round(fontSizes.title * 1.5),
    },
    radioLabel: {
      fontSize: fontSizes.subtitle,
      color: COLORS.text.secondary,
      fontWeight: '400',
    },
    radioLabelSelected: {
      color: COLORS.primary,
      fontWeight: '700',
    },
    buttonText: {
      color: COLORS.white,
      fontSize: fontSizes.body,
      fontWeight: '700',
    },
  });

export default function LanguageOnboarding() {
  const { language, setLanguage, t } = useLanguage();
  const router = useRouter();
  const { textSize } = useTextSize();

  const handleLanguageSelection = useCallback(
    async (selectedLanguage: LanguageType) => {
      // Update UI immediately for a responsive feel
      if (setLanguage) {
        setLanguage(selectedLanguage);
      }

      // Store the choice in a temporary key for post-login sync
      try {
        await SecureStore.setItemAsync(SECURE_STORE_KEY, selectedLanguage);
        logger.debug(
          `ONBOARDING: Stored '${selectedLanguage}' in temporary key for post-login sync.`
        );
      } catch (error) {
        logger.error('ONBOARDING: Failed to store pending language selection.', error);
      }
    },
    [setLanguage]
  );

  const handleBack = useCallback(() => {
    router.replace('/font-size-onboarding' as any);
  }, [router]);

  const handleProceed = useCallback(() => {
    router.replace('/onboarding-container' as any);
  }, [router]);

  const fontSizes = useMemo(
    () => calculateFontSizes(textSize as TextSizeType),
    [textSize]
  );

  const dynamicStyles = useMemo(() => createDynamicStyles(fontSizes), [fontSizes]);

  const languageOptions = useMemo(
    () =>
      LANGUAGES.map((lang) => ({
        ...lang,
        label: t(lang.label),
      })),
    [t]
  );

  const isProceedDisabled = !language;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      <TouchableOpacity
        style={styles.backButton}
        onPress={handleBack}
        activeOpacity={0.7}
      >
        <Ionicons
          name="chevron-back-outline"
          size={SIZES.backIcon}
          color={COLORS.text.secondary}
        />
      </TouchableOpacity>

      <Text style={dynamicStyles.question}>{t('language_preference_question')}</Text>

      <View style={styles.radioGroup}>
        {languageOptions.map((lang) => (
          <RadioOption
            key={lang.value}
            label={lang.label}
            value={lang.value}
            isSelected={language === lang.value}
            onSelect={handleLanguageSelection}
            dynamicStyles={dynamicStyles}
          />
        ))}
      </View>

      <TouchableOpacity
        style={[styles.button, isProceedDisabled && styles.buttonDisabled]}
        onPress={handleProceed}
        disabled={isProceedDisabled}
        activeOpacity={0.8}
      >
        <Text style={dynamicStyles.buttonText}>{t('proceed')}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'flex-start',
    alignItems: 'center',
    paddingHorizontal: SPACING.container.horizontal,
    paddingTop: SPACING.container.top,
  },
  backButton: {
    position: 'absolute',
    top: SPACING.backButton.top,
    left: SPACING.backButton.left,
    zIndex: 10,
  },
  radioGroup: {
    width: width * 0.7,
    alignSelf: 'center',
    marginBottom: SPACING.radioGroup.bottom,
    marginLeft: SPACING.radioGroup.left,
    marginTop: SPACING.radioGroup.top,
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.radioOption.bottom,
  },
  radioCircle: {
    height: SIZES.radioCircle.size,
    width: SIZES.radioCircle.size,
    borderRadius: SIZES.radioCircle.radius,
    borderWidth: 2,
    borderColor: COLORS.text.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    marginRight: 16,
  },
  radioCircleSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary,
  },
  radioDot: {
    height: SIZES.radioDot.size,
    width: SIZES.radioDot.size,
    borderRadius: SIZES.radioDot.radius,
    backgroundColor: COLORS.white,
  },
  button: {
    position: 'absolute',
    bottom: SPACING.button.bottom,
    left: SPACING.button.horizontal,
    right: SPACING.button.horizontal,
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.button.vertical,
    borderRadius: SIZES.button.borderRadius,
    alignItems: 'center',
    width: width - SPACING.button.horizontal * 2,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
});