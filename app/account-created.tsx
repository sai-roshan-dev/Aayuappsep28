import { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { useAuthRedirect } from '@/hooks/useAuthCheck';
import { useLanguage } from '@/context/LanguageContext';

const REDIRECT_DELAY_MS = 2000;

const ICON_CONFIG = {
  name: 'checkmark' as const,
  size: 48,
  color: '#fff',
};

const COLORS = {
  background: '#fff',
  primary: '#007BFF',
  text: {
    primary: '#000',
    secondary: '#666',
  },
} as const;

const ICON_WRAPPER_SIZE = 80;

type SuccessIconProps = {
  size?: number;
};

const SuccessIcon = ({ size = ICON_WRAPPER_SIZE }: SuccessIconProps) => (
  <View style={[styles.iconWrapper, { width: size, height: size, borderRadius: size / 2 }]}>
    <Ionicons name={ICON_CONFIG.name} size={ICON_CONFIG.size} color={ICON_CONFIG.color} />
  </View>
);

export default function AccountCreatedScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  
  useAuthRedirect();

  useEffect(() => {
    const redirectTimer = setTimeout(() => {
      router.replace('/');
    }, REDIRECT_DELAY_MS);

    return () => clearTimeout(redirectTimer);
  }, [router]);

  return (
    <View style={styles.container}>
      <SuccessIcon />
      <Text style={styles.title}>{t('account_created_title')}</Text>
      <Text style={styles.subtitle}>{t('account_created_subtitle')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    paddingHorizontal: 20,
  },
  iconWrapper: {
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.text.primary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.text.secondary,
  },
});