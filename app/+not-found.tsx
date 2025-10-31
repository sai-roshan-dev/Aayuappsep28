import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { Link, Stack } from 'expo-router';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useLanguage } from '@/context/LanguageContext';
import { useTextSize } from '@/context/TextSettingsContext';

type TextSize = 'Small' | 'Medium' | 'Large';

type FontSize = {
  fontSize: number;
  lineHeight: number;
};

type FontSizes = {
  largeTitle: FontSize;
  title: FontSize;
  subtitle: FontSize;
  body: FontSize;
  caption: FontSize;
  small: FontSize;
};

const TEXT_SIZE_MULTIPLIERS: Record<TextSize, number> = {
  Small: 0.875,
  Medium: 1.0,
  Large: 1.125,
};

const BASE_FONT_SIZES = {
  largeTitle: 28,
  title: 24,
  subtitle: 18,
  body: 16,
  caption: 14,
  small: 12,
} as const;

const LINE_HEIGHT_RATIOS = {
  largeTitle: 1.25,
  title: 1.33,
  subtitle: 1.33,
  body: 1.375,
  caption: 1.25,
  small: 1.25,
} as const;

const calculateFontSize = (baseSize: number, multiplier: number, lineHeightRatio: number): FontSize => ({
  fontSize: Math.round(baseSize * multiplier),
  lineHeight: Math.round(baseSize * multiplier * lineHeightRatio),
});

const generateFontSizes = (textSize: TextSize): FontSizes => {
  const multiplier = TEXT_SIZE_MULTIPLIERS[textSize];

  return {
    largeTitle: calculateFontSize(BASE_FONT_SIZES.largeTitle, multiplier, LINE_HEIGHT_RATIOS.largeTitle),
    title: calculateFontSize(BASE_FONT_SIZES.title, multiplier, LINE_HEIGHT_RATIOS.title),
    subtitle: calculateFontSize(BASE_FONT_SIZES.subtitle, multiplier, LINE_HEIGHT_RATIOS.subtitle),
    body: calculateFontSize(BASE_FONT_SIZES.body, multiplier, LINE_HEIGHT_RATIOS.body),
    caption: calculateFontSize(BASE_FONT_SIZES.caption, multiplier, LINE_HEIGHT_RATIOS.caption),
    small: calculateFontSize(BASE_FONT_SIZES.small, multiplier, LINE_HEIGHT_RATIOS.small),
  };
};

export default function NotFoundScreen() {
  const { t } = useLanguage();
  const { textSize } = useTextSize();

  const fontSizes = useMemo(() => generateFontSizes(textSize as TextSize), [textSize]);

  const dynamicStyles = useMemo(
    () =>
      StyleSheet.create({
        titleText: fontSizes.title,
        linkText: fontSizes.body,
      }),
    [fontSizes]
  );

  return (
    <>
      <Stack.Screen options={{ title: t('oops') }} />
      <ThemedView style={styles.container}>
        <ThemedText type="title" style={dynamicStyles.titleText}>
          {t('screen_not_exist')}
        </ThemedText>
        <Link href="/" style={styles.link}>
          <ThemedText type="link" style={dynamicStyles.linkText}>
            {t('go_to_home')}
          </ThemedText>
        </Link>
      </ThemedView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  link: {
    marginTop: 15,
    paddingVertical: 15,
  },
});