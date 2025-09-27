// app/on-boarding-2.tsx
import React, { useMemo } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useLanguage } from '@/context/LanguageContext';
import { useTextSize } from '@/context/TextSettingsContext';

export default function OnBoarding2() {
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
    skipText: { ...fontSizes.subtitle, color: '#4F46E5', marginLeft: 8 },
    nextText: { ...fontSizes.subtitle, color: '#000', marginRight: 8 },
  });

  return (
    <View style={styles.container}>
      <View style={{ flex: 1 }} />
      <Text style={dynamicStyles.titleText}>{t('onboarding.title_2')}</Text>
      <Text style={dynamicStyles.subtitleText}>{t('onboarding.desc_2')}</Text>
      <Image
        source={require('../assets/images/onboarding2.png')}
        style={styles.image}
        resizeMode="contain"
      />
      <View style={{ flex: 1 }} />
      <View style={styles.bottomRow}>
        <TouchableOpacity onPress={() => router.replace('/login')}>
          <Text style={dynamicStyles.skipText}>{t('onboarding.skip')}</Text>
        </TouchableOpacity>
        <View style={styles.dots}>
          <View style={styles.dot} />
          <View style={[styles.dot, styles.activeDot]} />
          <View style={styles.dot} />
        </View>
        <TouchableOpacity onPress={() => router.replace('/on-boarding-3')}>
          <Text style={dynamicStyles.nextText}>{t('onboarding.next')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', alignItems: 'center', padding: 20, paddingTop: 0 },
  image: { width: 280, height: 190, marginVertical: 16 },
  bottomRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 32,
  },
  dots: { flexDirection: 'row', alignItems: 'center' },
  dot: {
    width: 10, height: 10, borderRadius: 5, backgroundColor: '#E5E7EB', marginHorizontal: 4,
  },
  activeDot: { backgroundColor: '#4F46E5' },
});