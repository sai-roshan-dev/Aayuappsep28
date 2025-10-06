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
      largeTitle: {
        fontSize: Math.round(28 * multiplier),
        lineHeight: Math.round(28 * multiplier * 1.25),
      },
      title: {
        fontSize: Math.round(24 * multiplier),
        lineHeight: Math.round(24 * multiplier * 1.33),
      },
      subtitle: {
        fontSize: Math.round(18 * multiplier),
        lineHeight: Math.round(18 * multiplier * 1.33),
      },
      body: {
        fontSize: Math.round(16 * multiplier),
        lineHeight: Math.round(16 * multiplier * 1.375),
      },
      caption: {
        fontSize: Math.round(14 * multiplier),
        lineHeight: Math.round(14 * multiplier * 1.25),
      },
      small: {
        fontSize: Math.round(12 * multiplier),
        lineHeight: Math.round(12 * multiplier * 1.25),
      },
    };
  }, [textSize]);

  // Dynamic image dimensions based on text size
  const imageDimensions = useMemo(() => {
    const multipliers = { Small: 0.875, Medium: 1.0, Large: 1.125 };
    const multiplier = multipliers[textSize];
    return {
      width: Math.round(280 * multiplier),
      height: Math.round(190 * multiplier),
    };
  }, [textSize]);

  const dynamicStyles = StyleSheet.create({
    titleText: {
      ...fontSizes.title,
      fontWeight: 'bold',
      textAlign: 'center',
      marginBottom: 8,
    },
    subtitleText: {
      ...fontSizes.body,
      color: '#222',
      textAlign: 'center',
    },
    buttonText: {
      ...fontSizes.subtitle,
  color: '#fff',
  fontWeight: '600',
  textAlign: 'center',
    },
    image: {
      width: imageDimensions.width,
      height: imageDimensions.height,
    },
  });

  return (
    <View style={styles.container}>
      {/* Top Text Section */}
      <View style={styles.textContainer}>
        <Text style={[dynamicStyles.titleText, { marginBottom: 14 }]}>
          {t('onboarding.title_3')}
        </Text>
        <Text style={dynamicStyles.subtitleText}>{t('onboarding.desc_3')}</Text>
      </View>

      {/* Image Section */}
      <View style={styles.imageContainer}>
        <Image
          source={require('../assets/images/onboarding3.png')}
          style={dynamicStyles.image}
          resizeMode="contain"
        />
      </View>

      {/* Bottom Section */}
      <View style={styles.bottomContainer}>
        <View style={styles.dotsContainer}>
          <View style={styles.dot} />
          <View style={styles.dot} />
          <View style={[styles.dot, styles.activeDot]} />
        </View>
        
        <TouchableOpacity 
          style={styles.button} 
          onPress={() => router.replace('/login')}
        >
          <Text style={dynamicStyles.buttonText}>
            {t('onboarding.get_started')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
    paddingTop: 50,
    justifyContent: 'space-between',
  },
  textContainer: {
    alignItems: 'center',
    marginTop: 40,
  },
  imageContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bottomContainer: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 24,
  },
  dotsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 25,//fix 25 value 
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
  justifyContent: 'center', // centers text vertically
  marginTop: 8,
  marginBottom: 8,
},
});