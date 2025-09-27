import React, { useState, useMemo } from 'react';
import { View, TouchableOpacity, StyleSheet, Linking, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useLanguage } from '@/context/LanguageContext';
import { useTextSize } from '@/context/TextSettingsContext';
import { ThemedText } from '@/components/ThemedText';
import * as SecureStore from 'expo-secure-store';

export default function MyPrivacyScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const { textSize } = useTextSize();
  const [isDeleting, setIsDeleting] = useState(false);

  // Dynamic font calculation system
  const fontSizes = useMemo(() => {
    const multipliers = {
      Small: 0.875,
      Medium: 1.0,
      Large: 1.125,
    };
    
    const multiplier = multipliers[textSize];
    
    const baseSizes = {
      largeTitle: 28,
      title: 24,
      subtitle: 18,
      body: 16,
      caption: 14,
      small: 12,
    };
    
    return {
      largeTitle: Math.round(baseSizes.largeTitle * multiplier),
      title: Math.round(baseSizes.title * multiplier),
      subtitle: Math.round(baseSizes.subtitle * multiplier),
      body: Math.round(baseSizes.body * multiplier),
      caption: Math.round(baseSizes.caption * multiplier),
      small: Math.round(baseSizes.small * multiplier),
    };
  }, [textSize]);

  // Dynamic styles with line heights
  const dynamicStyles = useMemo(() => StyleSheet.create({
    largeTitle: {
      fontSize: fontSizes.largeTitle,
      lineHeight: Math.round(fontSizes.largeTitle * 1.25),
    },
    title: {
      fontSize: fontSizes.title,
      lineHeight: Math.round(fontSizes.title * 1.33),
    },
    subtitle: {
      fontSize: fontSizes.subtitle,
      lineHeight: Math.round(fontSizes.subtitle * 1.33),
    },
    body: {
      fontSize: fontSizes.body,
      lineHeight: Math.round(fontSizes.body * 1.375),
    },
    caption: {
      fontSize: fontSizes.caption,
      lineHeight: Math.round(fontSizes.caption * 1.29),
    },
    small: {
      fontSize: fontSizes.small,
      lineHeight: Math.round(fontSizes.small * 1.33),
    },
  }), [fontSizes]);

  const handleDeleteAccount = async () => {
    if (isDeleting) return;

    let authToken;
    try {
      authToken = await SecureStore.getItemAsync('token');
      if (!authToken) {
        Alert.alert(
          t('error'),
          t('no_auth_token'),
          [{ text: t('ok'), onPress: () => router.push('/login') }],
          { cancelable: false }
        );
        return;
      }
    } catch (error) {
      Alert.alert(t('error'), t('secure_store_error'));
      console.error('SecureStore error:', error);
      return;
    }

    Alert.alert(
      t('confirm_delete_title'),
      t('confirm_delete_message'),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('delete'),
          style: 'destructive',
          onPress: async () => {
            setIsDeleting(true);
            try {
              const response = await fetch('https://bot.swarnaayu.com/user/settings/', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Token ${authToken}`,
                },
                body: JSON.stringify({ confirm: true }),
              });

              if (response.ok) {
                await SecureStore.deleteItemAsync('token');
                let successMsg = t('account_deleted_success');
                try {
                  const data = await response.json();
                  if (data && data.message) successMsg = data.message;
                } catch (e) {}
                Alert.alert(
                  t('success'),
                  successMsg,
                  [{ text: t('ok'), onPress: () => router.replace('/login') }],
                  { cancelable: false }
                );
              } else {
                let errorMsg = t('delete_account_failed');
                try {
                  const errorData = await response.json();
                  if (errorData && errorData.message) errorMsg = errorData.message;
                } catch (e) {}
                Alert.alert(t('error'), errorMsg);
              }
            } catch (error) {
              Alert.alert(t('error'), t('network_error'));
              console.error('Delete account error:', error);
            } finally {
              setIsDeleting(false);
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  const handleEmailLink = async () => {
    const url = 'mailto:contact@swarnaayu.com';
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert(t('error'), t('cannot_open_email'));
      }
    } catch (error) {
      Alert.alert(t('error'), t('cannot_open_email'));
      console.error('Email link error:', error);
    }
  };

  return (
    <View style={styles.container}>
      {/* Fixed Header with proper navbar structure */}
      <View style={styles.header}>
        {/* Left: Back Button */}
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          accessibilityLabel={t('back_button')}
          accessibilityRole="button"
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back-outline" size={28} color="#222" style={{marginTop:2}}/>
        </TouchableOpacity>
        
        {/* Center: Title */}
        <ThemedText type="title" style={[styles.headerTitle, dynamicStyles.title]}>
          {t('my_privacy')}
        </ThemedText>
        
        {/* Right: Placeholder for balance */}
        <View style={styles.rightPlaceholder} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.contentContainer}>
       
        <ThemedText style={[styles.paragraph, dynamicStyles.body]}>{t('welcome_intro')}</ThemedText>

        <ThemedText type="subtitle" style={[styles.sectionTitle, dynamicStyles.subtitle]}>{t('info_we_collect')}</ThemedText>
        <View style={styles.bulletList}>
          <ThemedText style={[styles.bulletItem, dynamicStyles.body]}>
            {'\u2022'} <ThemedText style={styles.boldText}>{t('personal_info')}:</ThemedText> {t('personal_info_desc')}
          </ThemedText>
          <ThemedText style={[styles.bulletItem, dynamicStyles.body]}>
            {'\u2022'} <ThemedText style={styles.boldText}>{t('usage_data')}:</ThemedText> {t('usage_data_desc')}
          </ThemedText>
          <ThemedText style={[styles.bulletItem, dynamicStyles.body]}>
            {'\u2022'} <ThemedText style={styles.boldText}>{t('third_party_data')}:</ThemedText> {t('third_party_data_desc')}
          </ThemedText>
        </View>

        <ThemedText type="subtitle" style={[styles.sectionTitle, dynamicStyles.subtitle]}>{t('how_we_use_info')}</ThemedText>
        <View style={styles.bulletList}>
          <ThemedText style={[styles.bulletItem, dynamicStyles.body]}>{'\u2022'} {t('provide_personalize_app')}</ThemedText>
          <ThemedText style={[styles.bulletItem, dynamicStyles.body]}>{'\u2022'} {t('help_reminders_conversations')}</ThemedText>
          <ThemedText style={[styles.bulletItem, dynamicStyles.body]}>{'\u2022'} {t('support_secure_experience')}</ThemedText>
          <ThemedText style={[styles.bulletItem, dynamicStyles.body]}>{'\u2022'} {t('analyze_usage_patterns')}</ThemedText>
        </View>

        <ThemedText type="subtitle" style={[styles.sectionTitle, dynamicStyles.subtitle]}>{t('data_sharing_protection')}</ThemedText>
        <View style={styles.bulletList}>
          <ThemedText style={[styles.bulletItem, dynamicStyles.body]}>{'\u2022'} {t('no_sell_data')}</ThemedText>
          <ThemedText style={[styles.bulletItem, dynamicStyles.body]}>{'\u2022'} {t('share_with_trusted')}</ThemedText>
          <ThemedText style={[styles.bulletItem, dynamicStyles.body]}>{'\u2022'} {t('encryption_security')}</ThemedText>
        </View>

        <ThemedText type="subtitle" style={[styles.sectionTitle, dynamicStyles.subtitle]}>{t('rights_choices')}</ThemedText>
        <View style={styles.bulletList}>
          <ThemedText style={[styles.bulletItem, dynamicStyles.body]}>{'\u2022'} {t('access_update_delete')}</ThemedText>
          <ThemedText style={[styles.bulletItem, dynamicStyles.body]}>{'\u2022'} {t('opt_out_data')}</ThemedText>
        </View>

        <ThemedText type="subtitle" style={[styles.sectionTitle, dynamicStyles.subtitle]}>{t('changes_policy')}</ThemedText>
        <ThemedText style={[styles.paragraph, dynamicStyles.body]}>{t('policy_update_note')}</ThemedText>

        <ThemedText type="subtitle" style={[styles.sectionTitle, dynamicStyles.subtitle]}>{t('contact_us')}</ThemedText>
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

        <ThemedText style={[styles.lastUpdated, dynamicStyles.caption]}>{t('last_updated')}</ThemedText>

        <TouchableOpacity
          style={[styles.deleteButton, isDeleting && styles.deleteButtonDisabled]}
          onPress={handleDeleteAccount}
          disabled={isDeleting}
          accessibilityLabel={t('delete_account')}
          accessibilityRole="button"
        >
          {isDeleting ? (
            <ActivityIndicator size="small" color="#e53935" />
          ) : (
            <MaterialIcons name="delete" size={24} color="#e53935" />
          )}
          <ThemedText style={[styles.deleteButtonText, dynamicStyles.subtitle]}>{t('delete_account')}</ThemedText>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  // Updated header styles following the solution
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
  // Left: Back button with 44x44 touch target
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Center: Title with flex: 1 and textAlign: 'center'
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontWeight: '700',
    color: '#111',
    paddingVertical: 8, // More padding to ensure no clipping
    paddingTop: 5, // Extra top padding specifically for diacritics
    includeFontPadding: false, // Remove Android default padding
    textAlignVertical: 'center', // Center vertically on Android
  },
  // Right: Placeholder with same width as back button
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
    marginTop: 12,
    marginBottom: 20,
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
  deleteButtonText: {
    color: '#e53935',
    fontWeight: '700',
    marginLeft: 10,
  },
});