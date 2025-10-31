import React, { useMemo, useCallback } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, Linking, Alert } from 'react-native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ThemedText } from '@/components/ThemedText';
import { useLanguage } from '@/context/LanguageContext';
import { useTextSize } from '@/context/TextSettingsContext';
import { logger } from '@/utils/logger';

// Constants
const HEADER_ICON_SIZE = 28;
const HELP_ICON_SIZE = 24;
const CHEVRON_SIZE = 20;
const SUPPORT_ICON_SIZE = 20;
const PRIMARY_COLOR = '#1976D2';
const EMAIL_ADDRESS = 'mailto:contact@swarnaayu.com';

// Types
type TextSizeType = 'Small' | 'Medium' | 'Large';
type IconName = 'play-circle-outline' | 'mic-outline' | 'settings-outline' | 'help-circle-outline';

interface HelpItem {
  title: string;
  description: string;
  icon: IconName;
}

interface FontSizes {
  largeTitle: number;
  title: number;
  subtitle: number;
  body: number;
  caption: number;
  small: number;
}

// Font configuration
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

export default function HelpCenterScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const { textSize } = useTextSize();

  // Memoized values
  const fontSizes = useMemo(() => calculateFontSizes(textSize), [textSize]);
  const dynamicStyles = useMemo(() => createDynamicStyles(fontSizes), [fontSizes]);

  const helpItems: HelpItem[] = useMemo(() => [
    {
      title: t('getting_started_title'),
      description: t('getting_started_desc'),
      icon: 'play-circle-outline',
    },
    {
      title: t('voice_commands_title'),
      description: t('voice_commands_desc'),
      icon: 'mic-outline',
    },
    {
      title: t('settings_preferences_title'),
      description: t('settings_preferences_desc'),
      icon: 'settings-outline',
    },
    {
      title: t('troubleshooting_title'),
      description: t('troubleshooting_desc'),
      icon: 'help-circle-outline',
    },
  ], [t]);

  // Event handlers
  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  const handleEmailLink = useCallback(async () => {
    try {
      const canOpen = await Linking.canOpenURL(EMAIL_ADDRESS);
      
      if (canOpen) {
        await Linking.openURL(EMAIL_ADDRESS);
      } else {
        Alert.alert(t('error'), t('cannot_open_email'));
      }
    } catch (error) {
      logger.error('Email link error:', error);
      Alert.alert(t('error'), t('cannot_open_email'));
    }
  }, [t]);

  const handleHelpItemPress = useCallback((item: HelpItem) => {
    // Placeholder for navigation to detailed help screens
    logger.debug('Help item pressed:', item.title);
  }, []);

  // Render methods
  const renderHeader = () => (
    <View style={styles.header}>
      <TouchableOpacity 
        onPress={handleBack}
        accessibilityLabel={t('go_back')}
        accessibilityRole="button"
        activeOpacity={0.7}
      >
        <Ionicons 
          name="chevron-back-outline" 
          size={HEADER_ICON_SIZE} 
          color="#222" 
          style={styles.headerIcon}
        />
      </TouchableOpacity>

      <ThemedText type="title" style={[styles.headerTitle, dynamicStyles.title]}>
        {t('help_center_title')}
      </ThemedText>

      <View style={styles.headerSpacer} />
    </View>
  );

  const renderHelpItem = (item: HelpItem, index: number) => (
    <TouchableOpacity 
      key={index} 
      style={styles.helpItem}
      onPress={() => handleHelpItemPress(item)}
      activeOpacity={0.7}
    >
      <View style={styles.helpItemIcon}>
        <Ionicons name={item.icon} size={HELP_ICON_SIZE} color={PRIMARY_COLOR} />
      </View>
      
      <View style={styles.helpItemContent}>
        <ThemedText style={[styles.helpItemTitle, dynamicStyles.body]}>
          {item.title}
        </ThemedText>
        <ThemedText style={[styles.helpItemDescription, dynamicStyles.caption]}>
          {item.description}
        </ThemedText>
      </View>
      
      <Ionicons name="chevron-forward" size={CHEVRON_SIZE} color="#999" />
    </TouchableOpacity>
  );

  const renderContactSection = () => (
    <View style={styles.contactSection}>
      <ThemedText style={[styles.contactTitle, dynamicStyles.subtitle]}>
        {t('need_more_help')}
      </ThemedText>
      
      <ThemedText style={[styles.contactText, dynamicStyles.caption]}>
        {t('contact_section_text')}
      </ThemedText>
      
      <TouchableOpacity 
        style={styles.contactButton} 
        onPress={handleEmailLink}
        activeOpacity={0.8}
      >
        <MaterialIcons name="support-agent" size={SUPPORT_ICON_SIZE} color="#fff" />
        <ThemedText style={[styles.contactButtonText, dynamicStyles.body]}>
          {t('contact_button')}
        </ThemedText>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      {renderHeader()}

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <ThemedText style={[styles.welcomeText, dynamicStyles.body]}>
          {t('help_center_welcome')}
        </ThemedText>

        <View style={styles.helpItemsContainer}>
          {helpItems.map(renderHelpItem)}
        </View>

        {renderContactSection()}
      </ScrollView>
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
    height: 62,
    paddingHorizontal: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerIcon: {
    marginTop: 5,
  },
  headerTitle: {
    flex: 1,
    fontWeight: '700',
    color: '#111',
    textAlign: 'center',
    paddingTop: 5,
  },
  headerSpacer: {
    width: HEADER_ICON_SIZE,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  welcomeText: {
    color: '#666',
    marginBottom: 30,
    textAlign: 'center',
  },
  helpItemsContainer: {
    marginBottom: 40,
  },
  helpItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  helpItemIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#e3f2fd',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  helpItemContent: {
    flex: 1,
  },
  helpItemTitle: {
    fontWeight: '600',
    color: '#222',
    marginBottom: 4,
  },
  helpItemDescription: {
    color: '#666',
  },
  contactSection: {
    backgroundColor: '#f8f9fa',
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 20,
  },
  contactTitle: {
    fontWeight: '600',
    color: '#222',
    marginBottom: 8,
  },
  contactText: {
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: PRIMARY_COLOR,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  contactButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
});