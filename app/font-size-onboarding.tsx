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

import { useTextSize } from '@/context/TextSettingsContext';
import { logger } from '@/utils/logger';
import { useLanguage } from '@/context/LanguageContext';

const { width } = Dimensions.get('window');

const FONT_SIZES = ['Small', 'Medium', 'Large'] as const;
type TextSizeType = (typeof FONT_SIZES)[number];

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
  largeTitle: 26,
  subtitle: 18,
} as const;

const RADIO_LABEL_SIZES: Record<TextSizeType, number> = {
  Small: 16,
  Medium: 22,
  Large: 28,
};

const SECURE_STORE_KEY = 'pending_font_size';

const SPACING = {
  backButton: { top: 24, left: 24 },
  container: { horizontal: 24, top: 160 },
  radioGroup: { bottom: 48, top: 0, left: 30 },
  button: { bottom: 48, horizontal: 24, vertical: 20 },
  radioOption: { bottom: 20 },
} as const;

const SIZES = {
  backIcon: 28,
  radioCircle: { size: 28, radius: 14 },
  radioDot: { size: 10, radius: 7 },
  button: { borderRadius: 6 },
} as const;

type FontSizeCalculation = {
  largeTitle: number;
  subtitle: number;
};

const calculateFontSizes = (textSize: TextSizeType): FontSizeCalculation => {
  const multiplier = TEXT_SIZE_MULTIPLIERS[textSize];
  return {
    largeTitle: Math.round(BASE_FONT_SIZES.largeTitle * multiplier),
    subtitle: Math.round(BASE_FONT_SIZES.subtitle * multiplier),
  };
};

type RadioOptionProps = {
  size: TextSizeType;
  isSelected: boolean;
  onSelect: (size: TextSizeType) => void;
  label: string;
};

const RadioOption = ({ size, isSelected, onSelect, label }: RadioOptionProps) => {
  const labelFontSize = RADIO_LABEL_SIZES[size];

  return (
    <TouchableOpacity
      style={styles.radioOption}
      onPress={() => onSelect(size)}
      activeOpacity={0.7}
    >
      <View style={[styles.radioCircle, isSelected && styles.radioCircleSelected]}>
        {isSelected && <View style={styles.radioDot} />}
      </View>
      <Text
        style={[
          styles.radioLabel,
          isSelected && styles.radioLabelSelected,
          { fontSize: labelFontSize },
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
};

export default function FontSizeOnboarding() {
  const { textSize, setTextSize } = useTextSize();
  const router = useRouter();
  const { t } = useLanguage();

  const handleFontSizeSelection = useCallback(
    async (size: TextSizeType) => {
      // Update the UI immediately for a responsive feel
      setTextSize(size);

      // Store the choice in a temporary key for the OTP screen to use later
      try {
        await SecureStore.setItemAsync(SECURE_STORE_KEY, size);
        logger.debug(`ONBOARDING: Stored font size '${size}' in temporary key for post-login sync.`);
      } catch (error) {
        logger.error('ONBOARDING: Failed to store pending font size.', error);
      }
    },
    [setTextSize]
  );

  const handleBack = useCallback(() => {
    router.replace('/splash-screen' as any);
  }, [router]);

  const handleNext = useCallback(() => {
    router.replace('/language-onboarding' as any);
  }, [router]);

  const fontSizes = useMemo(() => calculateFontSizes(textSize), [textSize]);

  const dynamicStyles = useMemo(
    () =>
      StyleSheet.create({
        question: {
          fontSize: fontSizes.largeTitle,
          lineHeight: Math.round(fontSizes.largeTitle * 1.5),
        },
        buttonText: {
          fontSize: fontSizes.subtitle,
          lineHeight: Math.round(fontSizes.subtitle * 1.375),
        },
      }),
    [fontSizes]
  );

  const isNextDisabled = !textSize;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
      
      <TouchableOpacity
        style={styles.backButton}
        onPress={handleBack}
        activeOpacity={0.7}
      >
        <Ionicons name="chevron-back-outline" size={SIZES.backIcon} color={COLORS.text.secondary} />
      </TouchableOpacity>

      <Text style={[styles.question, dynamicStyles.question]}>
        {t('font_size_question')}
      </Text>

      <View style={styles.radioGroup}>
        {FONT_SIZES.map((size) => (
          <RadioOption
            key={size}
            size={size}
            isSelected={textSize === size}
            onSelect={handleFontSizeSelection}
            label={t(size.toLowerCase())}
          />
        ))}
      </View>

      <TouchableOpacity
        style={[styles.button, isNextDisabled && styles.buttonDisabled]}
        onPress={handleNext}
        disabled={isNextDisabled}
        activeOpacity={0.8}
      >
        <Text style={[styles.buttonText, dynamicStyles.buttonText]}>
          {t('next')}
        </Text>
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
  question: {
    fontWeight: '600',
    color: COLORS.text.primary,
    textAlign: 'center',
    paddingTop: 0,
    marginBottom: SPACING.radioGroup.bottom,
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
  radioLabel: {
    color: COLORS.text.secondary,
    fontWeight: '400',
  },
  radioLabelSelected: {
    color: COLORS.primary,
    fontWeight: '700',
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
  buttonText: {
    color: COLORS.white,
    fontWeight: '700',
  },
});