import React, { useState, useMemo, useCallback } from 'react';
import { View, TouchableOpacity, StyleSheet, Linking, ScrollView, ActivityIndicator, Alert, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { ThemedText } from '@/components/ThemedText';
import { useLanguage } from '@/context/LanguageContext';
import { useTextSize } from '@/context/TextSettingsContext';
import { logger } from '@/utils/logger';
import DeleteAccountModal from '@/components/DeleteAccountModalV2';

// Constants
const API_URL = 'https://bot.swarnaayu.com/user/settings/';
const EMAIL_ADDRESS = 'mailto:contact@swarnaayu.com';
const HEADER_ICON_SIZE = 28;
const DELETE_ICON_SIZE = 24;

// Types
type TextSizeType = 'Small' | 'Medium' | 'Large';

interface FontSizes {
  largeTitle: number;
  title: number;
  subtitle: number;
  body: number;
  caption: number;
  small: number;
}

interface BulletPoint {
  label?: string;
  text: string;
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
  caption: 1.3,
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

export default function MyPrivacyScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const { textSize } = useTextSize();

  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);

  // Memoized values
  const fontSizes = useMemo(() => calculateFontSizes(textSize), [textSize]);
  const dynamicStyles = useMemo(() => createDynamicStyles(fontSizes), [fontSizes]);

  const infoCollectedItems: BulletPoint[] = useMemo(() => [
    { label: t('personal_info'), text: t('personal_info_desc') },
    { label: t('usage_data'), text: t('usage_data_desc') },
    { label: t('third_party_data'), text: t('third_party_data_desc') },
  ], [t]);

  const infoUsageItems: string[] = useMemo(() => [
    t('provide_personalize_app'),
    t('help_reminders_conversations'),
    t('support_secure_experience'),
    t('analyze_usage_patterns'),
  ], [t]);

  const dataSharingItems: string[] = useMemo(() => [
    t('no_sell_data'),
    t('share_with_trusted'),
    t('encryption_security'),
  ], [t]);

  const rightsChoicesItems: string[] = useMemo(() => [
    t('access_update_delete'),
    t('opt_out_data'),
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

  const handleDeleteAccount = useCallback(async () => {
    if (isDeleting) return;

    try {
      const authToken = await SecureStore.getItemAsync('token');
      
      if (!authToken) {
        Alert.alert(
          t('error'),
          t('no_auth_token'),
          [{ text: t('ok'), onPress: () => router.push('/login') }]
        );
        return;
      }

      setShowDeleteModal(true);
    } catch (error) {
        logger.error('SecureStore error:', error);
      Alert.alert(t('error'), t('secure_store_error'));
    }
  }, [isDeleting, t, router]);

  const confirmDeleteAccount = useCallback(async () => {
    setShowDeleteModal(false);
    setIsDeleting(true);

    try {
      const authToken = await SecureStore.getItemAsync('token');
      
      if (!authToken) {
        setIsDeleting(false);
        return;
      }

      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Token ${authToken}`,
        },
        body: JSON.stringify({ confirm: true }),
      });
    if (response.ok) {
          await SecureStore.deleteItemAsync('token');
  try {
    const data = await response.json();
    if (data?.message) {
      logger.debug('Server message:', data.message);
    }
  } catch (error) {
    logger.error('JSON parse error:', error);
  }

  router.replace('/login');
}
  else {
        let errorMsg = t('delete_account_failed');
        try {
          const errorData = await response.json();
          if (errorData?.message) {
            errorMsg = errorData.message;
          }
        } catch (error) {
          logger.error('JSON parse error:', error);
        }

        Alert.alert(t('error'), errorMsg);
      }
    } catch (error) {
      logger.error('Delete account error:', error);
      Alert.alert(t('error'), t('network_error'));
    } finally {
      setIsDeleting(false);
    }
  }, [t, router]);

  const handleCancelDelete = useCallback(() => {
    setShowDeleteModal(false);
  }, []);

  // Render methods
  const renderHeader = () => (
    <View style={styles.header}>
      <TouchableOpacity
        style={styles.backButton}
        onPress={handleBack}
        accessibilityLabel={t('back_button')}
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
        {t('my_privacy')}
      </ThemedText>

      <View style={styles.rightPlaceholder} />
    </View>
  );

  const renderBulletWithLabel = (item: BulletPoint, index: number) => (
    <ThemedText key={index} style={[styles.bulletItem, dynamicStyles.body]}>
      {'\u2022'} <ThemedText style={styles.boldText}>{item.label}:</ThemedText> {item.text}
    </ThemedText>
  );

  const renderSimpleBullet = (text: string, index: number) => (
    <ThemedText key={index} style={[styles.bulletItem, dynamicStyles.body]}>
      {'\u2022'} {text}
    </ThemedText>
  );

  const renderSection = (title: string, content: React.ReactNode) => (
    <>
      <ThemedText type="subtitle" style={[styles.sectionTitle, dynamicStyles.subtitle]}>
        {title}
      </ThemedText>
      {content}
    </>
  );

  const renderDeleteButton = () => (
    <TouchableOpacity
      style={[styles.deleteButton, isDeleting && styles.deleteButtonDisabled]}
      onPress={handleDeleteAccount}
      disabled={isDeleting}
      accessibilityLabel={t('delete_account')}
      accessibilityRole="button"
      activeOpacity={0.7}
    >
      {isDeleting ? (
        <ActivityIndicator size="small" color="#e53935" />
      ) : (
        <View style={styles.deleteIconContainer}>
          <Image
            source={require('../../assets/images/trashicon.png')}
            style={styles.deleteIcon}
          />
        </View>
      )}
      <ThemedText style={[styles.deleteButtonText, dynamicStyles.subtitle]}>
        {t('delete_account')}
      </ThemedText>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {renderHeader()}

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.contentContainer}>
        <ThemedText style={[styles.paragraph, dynamicStyles.body]}>
          {t('welcome_intro')}
        </ThemedText>

        {renderSection(
          t('info_we_collect'),
          <View style={styles.bulletList}>
            {infoCollectedItems.map(renderBulletWithLabel)}
          </View>
        )}

        {renderSection(
          t('how_we_use_info'),
          <View style={styles.bulletList}>
            {infoUsageItems.map(renderSimpleBullet)}
          </View>
        )}

        {renderSection(
          t('data_sharing_protection'),
          <View style={styles.bulletList}>
            {dataSharingItems.map(renderSimpleBullet)}
          </View>
        )}

        {renderSection(
          t('rights_choices'),
          <View style={styles.bulletList}>
            {rightsChoicesItems.map(renderSimpleBullet)}
          </View>
        )}

        {renderSection(
          t('changes_policy'),
          <ThemedText style={[styles.paragraph, dynamicStyles.body]}>
            {t('policy_update_note')}
          </ThemedText>
        )}

        {renderSection(
          t('contact_us'),
          <ThemedText style={[styles.paragraph, dynamicStyles.body]}>
            {t('policy_questions')}{' '}
            <ThemedText
              style={styles.link}
              onPress={handleEmailLink}
              accessibilityLabel={t('contact_email')}
              accessibilityRole="link"
            >
              contact@swarnaayu.com
            </ThemedText>
          </ThemedText>
        )}

        <ThemedText style={[styles.lastUpdated, dynamicStyles.caption]}>
          {t('last_updated')}
        </ThemedText>

        {renderDeleteButton()}
      </ScrollView>

      <DeleteAccountModal
        visible={showDeleteModal}
        onCancel={handleCancelDelete}
        onConfirm={confirmDeleteAccount}
      />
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
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerIcon: {
    marginTop: 2,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontWeight: '700',
    color: '#111',
    paddingVertical: 8,
    paddingTop: 10,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  rightPlaceholder: {
    width: 44,
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  sectionTitle: {
    fontWeight: '700',
    color: '#111',
    marginTop: 20,
    marginBottom: 12,
  },
  bulletList: {
    marginLeft: 8,
    marginBottom: 12,
  },
  bulletItem: {
    color: '#222',
    marginBottom: 8,
    marginLeft: 8,
    textAlign: 'left',
  },
  boldText: {
    fontWeight: '600',
    color: '#000',
  },
  paragraph: {
    color: '#222',
    marginBottom: 12,
    marginLeft: 2,
  },
  link: {
    color: '#6c63ff',
    textDecorationLine: 'underline',
  },
  lastUpdated: {
    color: '#666',
    marginTop: 25,
    marginBottom: -15,
    textAlign: 'center',
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#e53935',
    borderRadius: 12,
    paddingVertical: 16,
    justifyContent: 'center',
    marginTop: 32,
  },
  deleteButtonDisabled: {
    opacity: 0.6,
  },
  deleteIconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  deleteIcon: {
    width: DELETE_ICON_SIZE,
    height: DELETE_ICON_SIZE,
    tintColor: '#F50000',
  },
  deleteButtonText: {
    color: '#e53935',
    fontWeight: '700',
    marginLeft: 10,
    marginTop: 2,
  },
});