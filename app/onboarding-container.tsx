// 🚀 PRODUCTION-READY VERSION - Simple Text Change Approach
// File: app/onboarding-container.tsx

import React, { useState, useMemo, useRef, useCallback } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import SwiperFlatList from 'react-native-swiper-flatlist';
import { useLanguage } from '@/context/LanguageContext';
import { useTextSize } from '@/context/TextSettingsContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const screenOptions = {
  headerShown: false,
};

export default function OnboardingContainer() {
  const [currentPage, setCurrentPage] = useState(0);
  const router = useRouter();
  const { t } = useLanguage();
  const { textSize } = useTextSize();
  const swiperRef = useRef<SwiperFlatList>(null);

  // Memoized screens data
  const screens = useMemo(() => [
    {
      key: '1',
      title: t('onboarding.title_1'),
      description: t('onboarding.desc_1'),
      image: require('../assets/images/onboarding1.png'),
    },
    {
      key: '2',
      title: t('onboarding.title_2'),
      description: t('onboarding.desc_2'),
      image: require('../assets/images/onboarding2.png'),
    },
    {
      key: '3',
      title: t('onboarding.title_3'),
      description: t('onboarding.desc_3'),
      image: require('../assets/images/onboarding3.png'),
    },
  ], [t]);

  // Performance optimization for FlatList
  const getItemLayout = useCallback((_: any, index: number) => ({
    length: SCREEN_WIDTH,
    offset: SCREEN_WIDTH * index,
    index,
  }), []);

  // Page change handler
  const onIndexChanged = useCallback(({ index }: { index: number }) => {
    setCurrentPage(index);
  }, []);

  // Next / Get Started button handler (same button, different action)
  const handleNext = useCallback(() => {
    if (currentPage < screens.length - 1) {
      // Not on last page - go to next
      swiperRef.current?.scrollToIndex({ 
        index: currentPage + 1,
        animated: true
      });
    } else {
      // On last page - navigate to login
      router.replace('/login');
    }
  }, [currentPage, screens.length, router]);

  // Skip button handler
  const handleSkip = useCallback(() => {
    router.replace('/login');
  }, [router]);

  // Determine if we're on the last page
  const isLastPage = currentPage === screens.length - 1;

  // --- Dynamic styles ---
  const fontSizes = useMemo(() => {
    const multipliers = { Small: 0.875, Medium: 1.0, Large: 1.125 };
    const multiplier = multipliers[textSize] || 1.0;
    return {
      title: { fontSize: Math.round(24 * multiplier), lineHeight: Math.round(24 * multiplier * 1.33) },
      subtitle: { fontSize: Math.round(16 * multiplier), lineHeight: Math.round(18 * multiplier * 1.33) },
      body: { fontSize: Math.round(16 * multiplier), lineHeight: Math.round(16 * multiplier * 1.375) },
    };
  }, [textSize]);

  const imageDimensions = useMemo(() => {
    const multipliers = { Small: 0.875, Medium: 1.0, Large: 1.125 };
    const multiplier = multipliers[textSize] || 1.0;
    return {
      width: Math.round(280 * multiplier),
      height: Math.round(190 * multiplier),
    };
  }, [textSize]);

  const dynamicStyles = useMemo(() => StyleSheet.create({
    titleText: { ...fontSizes.title, fontWeight: 'bold', textAlign: 'center', marginBottom: 14 },
    subtitleText: { ...fontSizes.body, color: '#222', textAlign: 'center' },
    skipText: { ...fontSizes.subtitle, color: '#4F46E5', marginLeft: 8 },
    nextText: { ...fontSizes.subtitle, color: '#000', marginRight: 8 },
    buttonText: { ...fontSizes.subtitle, color: '#fff', fontWeight: '600', textAlign: 'center' },
    image: { width: imageDimensions.width, height: imageDimensions.height },
  }), [fontSizes, imageDimensions]);
  
  // --- Render Functions ---

  // Pagination dots
  const renderDots = useCallback(() => (
    <View style={styles.dots}>
      {screens.map((_, index) => (
        <View 
          key={index} 
          style={[
            styles.dot, 
            currentPage === index && styles.activeDot
          ]} 
        />
      ))}
    </View>
  ), [currentPage, screens.length]);

  // Individual slide render
  const renderItem = useCallback(({ item }: { item: typeof screens[0] }) => (
    <View style={styles.slideContainer}>
      {/* Top Text Section */}
      <View style={styles.textContainer}>
        <Text style={dynamicStyles.titleText}>{item.title}</Text>
        <Text style={dynamicStyles.subtitleText}>{item.description}</Text>
      </View>

      {/* Image Section */}
      <View style={styles.imageContainer}>
        <Image 
          source={item.image} 
          style={dynamicStyles.image} 
          resizeMode="contain"
        />
      </View>
    </View>
  ), [dynamicStyles]);

  return (
    <View style={styles.container}>
      {/* Main Swiper */}
      <SwiperFlatList
        ref={swiperRef}
        data={screens}
        renderItem={renderItem}
        onChangeIndex={onIndexChanged}
        showPagination={false}
        getItemLayout={getItemLayout}
      />
      
      {/* 🔽 Single Bottom Layout - Text changes based on page */}
      {!isLastPage ? (
        // Pages 1 & 2: Skip, Dots, Next
        <View style={styles.bottomRow}>
          <TouchableOpacity 
            onPress={handleSkip}
            activeOpacity={0.7}
          >
            <Text style={dynamicStyles.skipText}>{t('onboarding.skip')}</Text>
          </TouchableOpacity>
          
          {renderDots()}
          
          <TouchableOpacity 
            onPress={handleNext}
            activeOpacity={0.7}
          >
            <Text style={dynamicStyles.nextText}>{t('onboarding.next')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        // Page 3: Dots, Get Started Button
        <View style={styles.bottomContainer}>
          {renderDots()}
          <TouchableOpacity 
            style={styles.button} 
            onPress={handleNext}
            activeOpacity={0.8}
          >
            <Text style={dynamicStyles.buttonText}>{t('onboarding.get_started')}</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

// Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  slideContainer: {
    flex: 1,
    width: SCREEN_WIDTH,
    backgroundColor: '#fff',
    padding: 20,
    justifyContent: 'space-between',
  },
  textContainer: {
    alignItems: 'center',
    marginTop: 90,
  },
  imageContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bottomRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 50,
  },
  bottomContainer: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 40,
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 4,
  },
  activeDot: {
    backgroundColor: '#4F46E5',
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  button: {
    width: '100%',
    height: 56,
    backgroundColor: '#4F46E5',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 33,
    marginBottom: 8,
  },
});