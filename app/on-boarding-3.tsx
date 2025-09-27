// app/on-boarding-3.tsx
import React, { useMemo } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useLanguage } from '@/context/LanguageContext';
import { useTextSize } from '@/context/TextSettingsContext';

export const screenOptions = {
  headerShown: false,
};

export default function OnBoarding3() {
  const router = useRouter();
  const { t } = useLanguage();
  const { textSize } = useTextSize();

  const fontSizes = useMemo(() => {
    const multipliers = { Small: 0.875, Medium: 1.0, Large: 1.125 };
    const multiplier = multipliers[textSize];
    return {
      largeTitle: { fontSize: Math.round(28 * multiplier), lineHeight: Math.round(28 * multiplier * 1.25) },
      title: { fontSize: Math.round(24 * multiplier), lineHeight: Math.round(24 * multiplier * 1.33) },
      subtitle: { fontSize: Math.round(18 * multiplier), lineHeight: Math.round(18 * multiplier * 1.33) },
      body: { fontSize: Math.round(16 * multiplier), lineHeight: Math.round(16 * multiplier * 1.375) },
      caption: { fontSize: Math.round(14 * multiplier), lineHeight: Math.round(14 * multiplier * 1.25) },
      small: { fontSize: Math.round(12 * multiplier), lineHeight: Math.round(12 * multiplier * 1.25) },
    };
  }, [textSize]);

  const dynamicStyles = StyleSheet.create({
    titleText: { ...fontSizes.title, fontWeight: 'bold', textAlign: 'center', marginTop: 10 },
    subtitleText: { ...fontSizes.body, color: '#222', textAlign: 'center', marginVertical: 30 },
    buttonText: { ...fontSizes.subtitle, color: '#fff', fontWeight: '600' },
    skipButtonText: { ...fontSizes.body, color: '#4F46E5', fontWeight: '500' },
  });

  return (
    <View style={styles.container}>
      <View style={{ flex: 1 }} />
      <Text style={dynamicStyles.titleText}>{t('onboarding.title_3')}</Text>
      <Text style={dynamicStyles.subtitleText}>{t('onboarding.desc_3')}</Text>
      <Image
        source={require('../assets/images/onboarding3.png')}
        style={styles.image}
        resizeMode="contain"
      />
      <View style={{ flex: 1 }} />
      <View style={styles.bottomRow}>
        <View style={styles.dots}>
          <View style={styles.dot} />
          <View style={styles.dot} />
          <View style={[styles.dot, styles.activeDot]} />
        </View>
      </View>
      <TouchableOpacity style={styles.button} onPress={() => router.replace('/login')}>
        <Text style={dynamicStyles.buttonText}>{t('onboarding.get_started')}</Text>
      </TouchableOpacity>
      
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', alignItems: 'center', padding: 20, paddingTop: 0 },
  image: { width: 280, height: 190, marginVertical: 8 },
  bottomRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
  },
  dots: { flexDirection: 'row', alignItems: 'center' },
  dot: {
    width: 10, height: 10, borderRadius: 5, backgroundColor: '#E5E7EB', marginHorizontal: 4,
  },
  activeDot: { backgroundColor: '#4F46E5' },
  button: {
    width: '100%',
    backgroundColor: '#4F46E5',
    paddingVertical: 18,
    borderRadius: 6,
    alignItems: 'center',
    marginBottom: 36,
  },
  skipButton: {
    width: '100%',
    backgroundColor: 'transparent',
    paddingVertical: 18,
    borderRadius: 12,
    alignItems: 'center',
  },
});