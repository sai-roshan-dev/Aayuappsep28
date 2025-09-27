import React, { useMemo } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, Linking, Alert } from 'react-native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ThemedText } from '@/components/ThemedText';
import { useLanguage } from '@/context/LanguageContext';
import { useTextSize } from '@/context/TextSettingsContext';

export default function HelpCenterScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const { textSize } = useTextSize();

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

  const helpItems = [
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
  ];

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
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
<Ionicons name="chevron-back-outline" size={28} color="#222" style={{marginTop:5}}/>
        </TouchableOpacity>
        <ThemedText type="title" style={[styles.headerTitle, dynamicStyles.title]}>{t('help_center_title')}</ThemedText>
        <View style={{ width: 28 }} />
      </View>

      {/* Content */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <ThemedText style={[styles.welcomeText, dynamicStyles.body]}>
          {t('help_center_welcome')}
        </ThemedText>

        <View style={styles.helpItemsContainer}>
          {helpItems.map((item, index) => (
            <TouchableOpacity key={index} style={styles.helpItem}>
              <View style={styles.helpItemIcon}>
                <Ionicons name={item.icon as any} size={24} color="#1976D2" />
              </View>
              <View style={styles.helpItemContent}>
                <ThemedText style={[styles.helpItemTitle, dynamicStyles.body]}>{item.title}</ThemedText>
                <ThemedText style={[styles.helpItemDescription, dynamicStyles.caption]}>{item.description}</ThemedText>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#999" />
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.contactSection}>
          <ThemedText style={[styles.contactTitle, dynamicStyles.subtitle]}>{t('need_more_help')}</ThemedText>
          <ThemedText style={[styles.contactText, dynamicStyles.caption]}>
            {t('contact_section_text')}
          </ThemedText>
          <TouchableOpacity style={styles.contactButton} onPress={handleEmailLink}>
            <MaterialIcons name="support-agent" size={20} color="#fff" />
            <ThemedText style={[styles.contactButtonText, dynamicStyles.body]}>{t('contact_button')}</ThemedText>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#fff' 
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 0,
    paddingBottom: 16,
    paddingHorizontal: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerTitle: {
    fontWeight: '700',
    color: '#111',
    textAlign: 'center',
    paddingTop: 5,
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
    backgroundColor: '#1976D2',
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