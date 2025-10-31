import { useEffect, useCallback } from 'react';
import { Platform, SafeAreaView, StyleSheet } from 'react-native';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';
import { useColorScheme } from '@/hooks/useColorScheme';
import { useAuth } from '@/context/AuthContext';
import { logger } from '@/utils/logger';

// ============================================================================
// Types
// ============================================================================

type ColorScheme = 'light' | 'dark';
type StackScreenName = string;

interface StackScreenConfig {
  name: StackScreenName;
  options?: {
    headerShown?: boolean;
  };
}

// ============================================================================
// Constants
// ============================================================================

const FONTS = {
  SPACE_MONO: require('../assets/fonts/SpaceMono-Regular.ttf'),
} as const;

const COLORS = {
  SAFE_AREA_BACKGROUND: '#fff',
  STATUS_BAR_BACKGROUND: '#000000',
} as const;

const ROUTES = {
  SPLASH_SCREEN: '/splash-screen',
} as const;

const STATUS_BAR_CONFIG = {
  STYLE: 'light' as const,
  BACKGROUND_COLOR: COLORS.STATUS_BAR_BACKGROUND,
} as const;

const STACK_SCREENS: readonly StackScreenConfig[] = [
  { name: '+not-found' },
  { name: 'splash-screen', options: { headerShown: false } },
  { name: 'font-size-onboarding', options: { headerShown: false } },
  { name: 'language-onboarding', options: { headerShown: false } },
  { name: 'register', options: { headerShown: false } },
  { name: 'otp', options: { headerShown: false } },
  { name: 'login', options: { headerShown: false } },
  { name: 'onboarding-container', options: { headerShown: false } },
  { name: 'account-created', options: { headerShown: false } },
  { name: 'welcome', options: { headerShown: false } },
  { name: '(app)', options: { headerShown: false } },
] as const;

const DEFAULT_COLOR_SCHEME: ColorScheme = 'light';

// Prevent splash screen from auto-hiding
SplashScreen.preventAutoHideAsync();

// ============================================================================
// Helper Functions
// ============================================================================

const getThemeForColorScheme = (colorScheme: ColorScheme | null | undefined) => {
  return colorScheme === 'dark' ? DarkTheme : DefaultTheme;
};

// ============================================================================
// Component
// ============================================================================

export default function RootLayoutNav() {
  const colorScheme = useColorScheme();
  const router = useRouter();
  const { isAuthenticated } = useAuth();

  const [loaded] = useFonts({
    SpaceMono: FONTS.SPACE_MONO,
  });

  const prepareApp = useCallback(async () => {
    if (!loaded) return;

    try {
      // Prevent splash screen from hiding during preparation
      await SplashScreen.preventAutoHideAsync();

      // Navigate to splash screen for all users
      router.replace(ROUTES.SPLASH_SCREEN as any);

      // Hide splash screen after navigation
      await SplashScreen.hideAsync();
    } catch (error) {
      logger.error('Error preparing app:', error);
      // Hide splash screen even if there's an error
      await SplashScreen.hideAsync();
    }
  }, [loaded, router]);

  useEffect(() => {
    prepareApp();
  }, [prepareApp]);

  // Development logging
  useEffect(() => {
    if (__DEV__) {
      logger.debug('Platform:', Platform.OS);
      logger.debug('Authenticated:', isAuthenticated);
    }
  }, [isAuthenticated]);

  // Don't render anything until fonts are loaded
  if (!loaded) {
    return null;
  }

  const theme = getThemeForColorScheme(colorScheme);

  return (
    <ThemeProvider value={theme}>
      <SafeAreaView style={styles.safeArea}>
        <Stack>
          {STACK_SCREENS.map((screen) => (
            <Stack.Screen
              key={screen.name}
              name={screen.name}
              options={screen.options}
            />
          ))}
        </Stack>
      </SafeAreaView>
      <StatusBar
        style={STATUS_BAR_CONFIG.STYLE}
        backgroundColor={STATUS_BAR_CONFIG.BACKGROUND_COLOR}
      />
    </ThemeProvider>
  );
}

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.SAFE_AREA_BACKGROUND,
  },
});