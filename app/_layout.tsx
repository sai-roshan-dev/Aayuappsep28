import 'react-native-gesture-handler'; // Must be the first import
import { AuthContextProvider } from '@/context/AuthContext';
import RootLayoutNav from '@/components/RootLayoutNav';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native';
import { TextSizeProvider } from '@/context/TextSettingsContext';
import { LanguageProvider } from '@/context/LanguageContext';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

export default function RootLayout() {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <AuthContextProvider>
        <LanguageProvider>
          <TextSizeProvider>
            <SafeAreaView style={styles.container}>
              <RootLayoutNav />
            </SafeAreaView>
          </TextSizeProvider>
        </LanguageProvider>
        </AuthContextProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff', // Optional default background
  },
});