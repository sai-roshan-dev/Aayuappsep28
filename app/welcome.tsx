import React, { useEffect, useCallback } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '@/context/LanguageContext';
import { useAuthRedirect } from '@/hooks/useAuthCheck';

const REDIRECT_DELAY = 2000;

const ICON_SIZE = 36;
const ICON_WRAPPER_SIZE = 80;
const ICON_WRAPPER_RADIUS = 40;

const COLORS = {
  background: '#fff',
  iconBackground: '#007bff',
  iconColor: '#fff',
  title: '#000',
  subtitle: '#6c757d',
} as const;

const FONT_SIZES = {
  title: 22,
  subtitle: 16,
} as const;

export default function WelcomeScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  
  useAuthRedirect();

  const navigateToHome = useCallback(() => {
    router.replace('/');
  }, [router]);

  useEffect(() => {
    const timer = setTimeout(navigateToHome, REDIRECT_DELAY);
    return () => clearTimeout(timer);
  }, [navigateToHome]);

  return (
    <View style={styles.container}>
      <View style={styles.iconWrapper}>
        <Ionicons name="checkmark" size={ICON_SIZE} color={COLORS.iconColor} />
      </View>
      <Text style={styles.title}>{t('welcome')}</Text>
      <Text style={styles.subtitle}>{t('login_success')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  iconWrapper: {
    width: ICON_WRAPPER_SIZE,
    height: ICON_WRAPPER_SIZE,
    borderRadius: ICON_WRAPPER_RADIUS,
    backgroundColor: COLORS.iconBackground,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: FONT_SIZES.title,
    fontWeight: '600',
    color: COLORS.title,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: FONT_SIZES.subtitle,
    color: COLORS.subtitle,
  },
});