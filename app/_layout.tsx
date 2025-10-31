import 'react-native-gesture-handler'; // Must be the first import
import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import RootLayoutNav from '@/components/RootLayoutNav';
import { AuthContextProvider } from '@/context/AuthContext';
import { LanguageProvider } from '@/context/LanguageContext';
import { TextSizeProvider } from '@/context/TextSettingsContext';

const QUERY_CLIENT_CONFIG = {
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 1000 * 60 * 5, // 5 minutes
    },
  },
};

type ProviderProps = {
  children: React.ReactNode;
};

const AppProviders = ({ children }: ProviderProps) => {
  const queryClient = useMemo(() => new QueryClient(QUERY_CLIENT_CONFIG), []);

  return (
    <GestureHandlerRootView style={styles.gestureHandler}>
      <QueryClientProvider client={queryClient}>
        <AuthContextProvider>
          <LanguageProvider>
            <TextSizeProvider>
              {children}
            </TextSizeProvider>
          </LanguageProvider>
        </AuthContextProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
};

export default function RootLayout() {
  return (
    <AppProviders>
      <SafeAreaView style={styles.container}>
        <RootLayoutNav />
      </SafeAreaView>
    </AppProviders>
  );
}

const styles = StyleSheet.create({
  gestureHandler: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
});