import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { logger } from '@/utils/logger';
import * as SecureStore from 'expo-secure-store';
import LottieView from 'lottie-react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const NAVIGATION_DELAY = 500;
const LOTTIE_ANIMATION = require('../assets/lottie/Aayu.json');

const ONBOARDING_STORAGE_KEY = 'onboardingComplete';

export default function SplashScreen() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const animationRef = useRef<LottieView>(null);
  const [animationFinished, setAnimationFinished] = useState(false);

  const navigateToNextScreen = useCallback(async () => {
    try {
  const onboarding = await SecureStore.getItemAsync(ONBOARDING_STORAGE_KEY);
  logger.debug('isAuthenticated:', isAuthenticated, 'onboarding:', onboarding);
      
      if (isAuthenticated) {
        router.replace('/(app)');
      } else if (onboarding === 'true') {
        router.replace('/login');
      } else {
        router.replace('/font-size-onboarding');
      }
    } catch (error) {
      logger.error('Error navigating to next screen:', error);
      router.replace('/font-size-onboarding');
    }
  }, [isAuthenticated, router]);

  useEffect(() => {
    if (animationFinished) {
      const timer = setTimeout(() => {
        logger.debug('Navigating to next screen');
        navigateToNextScreen();
      }, NAVIGATION_DELAY);
      return () => clearTimeout(timer);
    }
  }, [animationFinished, navigateToNextScreen]);

  const handleAnimationFinish = useCallback(() => {
    logger.debug('Animation finished');
    setAnimationFinished(true);
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />

      <LottieView
        ref={animationRef}
        source={LOTTIE_ANIMATION}
        style={styles.lottieAnimation}
        autoPlay
        loop={false}
        resizeMode="cover"
        onAnimationFinish={handleAnimationFinish}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  lottieAnimation: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    backgroundColor: '#fff',
  },
});