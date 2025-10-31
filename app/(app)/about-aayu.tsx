import React, { useEffect, useRef, useMemo } from 'react';
import { View, StyleSheet, TouchableOpacity, Animated, Linking, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemedText } from '@/components/ThemedText';
import { useLanguage } from '@/context/LanguageContext';
import { useTextSize } from '@/context/TextSettingsContext';

// Constants
const FADE_DURATION = 1000;
const HEADER_ICON_SIZE = 28;
const FEATURE_ICON_SIZE = 24;
const GRADIENT_COLORS = ['#f0f4f8', '#ffffff'] as const;
const PRIMARY_COLOR = '#1976D2';

// Types
type TextSizeType = 'Small' | 'Medium' | 'Large';
type IconName = 'chatbubble-outline' | 'alarm-outline' | 'newspaper-outline' | 'heart-outline';

interface Feature {
  icon: IconName;
  text: string;
}

interface FontSizes {
  largeTitle: number;
  title: number;
  subtitle: number;
  body: number;
  caption: number;
  small: number;
}

// Font size configuration
const TEXT_SIZE_MULTIPLIERS: Record<TextSizeType, number> = {
  Small: 0.875,
  Medium: 1.0,
  Large: 1.125,
};

const BASE_FONT_SIZES: FontSizes = {
  largeTitle: 28,
  title: 22,
  subtitle: 18,
  body: 16,
  caption: 14,
  small: 12,
};

const LINE_HEIGHT_RATIOS = {
  largeTitle: 1.25,
  title: 1.33,
  subtitle: 1.33,
  body: 1.375,
  caption: 1.29,
  small: 1.33,
} as const;

// Utility functions
const calculateFontSizes = (textSize: TextSizeType): FontSizes => {
  const multiplier = TEXT_SIZE_MULTIPLIERS[textSize];
  
  return Object.entries(BASE_FONT_SIZES).reduce((acc, [key, value]) => ({
    ...acc,
    [key]: Math.round(value * multiplier),
  }), {} as FontSizes);
};

const createDynamicStyles = (fontSizes: FontSizes) => 
  StyleSheet.create({
    largeTitle: {
      fontSize: fontSizes.largeTitle,
      lineHeight: Math.round(fontSizes.largeTitle * LINE_HEIGHT_RATIOS.largeTitle),
    },
    title: {
      fontSize: fontSizes.title,
      lineHeight: Math.round(fontSizes.title * LINE_HEIGHT_RATIOS.title),
    },
    subtitle: {
      fontSize: fontSizes.subtitle,
      lineHeight: Math.round(fontSizes.subtitle * LINE_HEIGHT_RATIOS.subtitle),
    },
    body: {
      fontSize: fontSizes.body,
      lineHeight: Math.round(fontSizes.body * LINE_HEIGHT_RATIOS.body),
    },
    caption: {
      fontSize: fontSizes.caption,
      lineHeight: Math.round(fontSizes.caption * LINE_HEIGHT_RATIOS.caption),
    },
    small: {
      fontSize: fontSizes.small,
      lineHeight: Math.round(fontSizes.small * LINE_HEIGHT_RATIOS.small),
    },
  });

export default function AboutAayuScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const { textSize } = useTextSize();
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Memoized values
  const fontSizes = useMemo(() => calculateFontSizes(textSize), [textSize]);
  const dynamicStyles = useMemo(() => createDynamicStyles(fontSizes), [fontSizes]);
  
  const features: Feature[] = useMemo(() => [
    { icon: 'chatbubble-outline', text: t('feature_1') },
    { icon: 'alarm-outline', text: t('feature_2') },
    { icon: 'newspaper-outline', text: t('feature_3') },
    { icon: 'heart-outline', text: t('feature_4') },
  ], [t]);

  const aboutText = useMemo(() => {
    const mainDesc = t('main_description');
    const highlight = t('aayu_highlight');
    return mainDesc.replace('Aayu', highlight);
  }, [t]);

  // Effects
  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: FADE_DURATION,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  // Event handlers
  const handleEmailLink = async () => {
    const emailUrl = 'mailto:contact@swarnaayu.com';
    
    try {
      const canOpen = await Linking.canOpenURL(emailUrl);
      
      if (canOpen) {
        await Linking.openURL(emailUrl);
      } else {
        Alert.alert(t('error'), t('cannot_open_email'));
      }
    } catch (error) {
      console.error('Email link error:', error);
      Alert.alert(t('error'), t('cannot_open_email'));
    }
  };

  const handleSignaturePress = () => {
    Alert.alert(t('aayu_team_alert_title'), t('aayu_team_alert_message'));
  };

  const handleBackPress = () => {
    router.back();
  };

  // Render methods
  const renderHeader = () => (
    <View style={styles.header}>
      <TouchableOpacity 
        onPress={handleBackPress} 
        accessibilityLabel={t('go_back')} 
        accessibilityRole="button"
      >
        <Ionicons 
          name="chevron-back-outline" 
          size={HEADER_ICON_SIZE} 
          color="#222" 
          style={styles.headerIcon}
        />
      </TouchableOpacity>
      
      <ThemedText type="title" style={[styles.headerTitle, dynamicStyles.title]}>
        {t('about_aayu')}
      </ThemedText>
      
      <View style={styles.headerSpacer} />
    </View>
  );

  const renderFeatureItem = (feature: Feature, index: number) => (
    <View key={index} style={styles.featureItem}>
      <Ionicons 
        name={feature.icon} 
        size={FEATURE_ICON_SIZE} 
        color={PRIMARY_COLOR} 
        style={styles.featureIcon} 
      />
      <ThemedText style={[styles.featureText, dynamicStyles.body]}>
        {feature.text}
      </ThemedText>
    </View>
  );

  const renderFeatures = () => (
    <View style={styles.featuresContainer}>
      <ThemedText style={[styles.featuresTitle, dynamicStyles.subtitle]}>
        {t('features_title')}
      </ThemedText>
      {features.map(renderFeatureItem)}
    </View>
  );

  const renderContactButton = () => (
    <TouchableOpacity
      style={styles.contactButton}
      onPress={handleEmailLink}
      accessibilityLabel={t('contact_aayu_team')}
      accessibilityRole="button"
    >
      <ThemedText style={[styles.contactButtonText, dynamicStyles.body]}>
        {t('get_in_touch')}
      </ThemedText>
    </TouchableOpacity>
  );

  const renderSignature = () => (
    <TouchableOpacity 
      onPress={handleSignaturePress} 
      accessibilityLabel={t('aayu_team')}
    >
      <ThemedText style={[styles.signature, dynamicStyles.subtitle]}>
        {t('signature')}
      </ThemedText>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {renderHeader()}

      <LinearGradient colors={GRADIENT_COLORS} style={styles.content}>
        <Animated.View style={[styles.card, { opacity: fadeAnim }]}>
          <ThemedText style={[styles.aayuName, dynamicStyles.subtitle]}>
            {aboutText}
          </ThemedText>

          {renderFeatures()}
          {renderContactButton()}
          {renderSignature()}
        </Animated.View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    paddingBottom: 16,
    paddingHorizontal: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerIcon: {
    marginTop: 5,
  },
  headerTitle: {
    fontWeight: '700',
    color: '#111',
    textAlign: 'center',
    marginTop: 5,
  },
  headerSpacer: {
    width: HEADER_ICON_SIZE,
  },
  content: {
    flex: 1,
    padding: 24,
    paddingTop: 22,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  aayuName: {
    color: '#222',
    textAlign: 'center',
    marginBottom: 24,
  },
  featuresContainer: {
    marginBottom: 24,
  },
  featuresTitle: {
    fontWeight: '600',
    color: '#222',
    marginBottom: 16,
    textAlign: 'center',
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  featureIcon: {
    marginRight: 12,
  },
  featureText: {
    color: '#333',
    flex: 1,
  },
  contactButton: {
    backgroundColor: PRIMARY_COLOR,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 24,
  },
  contactButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  signature: {
    color: '#888',
    fontStyle: 'italic',
    textAlign: 'right',
    marginRight: 10,
    includeFontPadding: true,
    textAlignVertical: 'center',
  },
});