import React, { useEffect, useRef, useMemo } from 'react';
import { View, StyleSheet, TouchableOpacity, Animated, Linking, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ThemedText } from '@/components/ThemedText';
import { useLanguage } from '@/context/LanguageContext';
import { useTextSize } from '@/context/TextSettingsContext';
import { LinearGradient } from 'expo-linear-gradient';

export default function AboutAayuScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const { textSize } = useTextSize();
  const fadeAnim = useRef(new Animated.Value(0)).current;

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

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 1000,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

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

  const handleSignaturePress = () => {
    Alert.alert(t('aayu_team_alert_title'), t('aayu_team_alert_message'));
  };

  const features = [
    { icon: 'chatbubble-outline', text: t('feature_1') },
    { icon: 'alarm-outline', text: t('feature_2') },
    { icon: 'newspaper-outline', text: t('feature_3') },
    { icon: 'heart-outline', text: t('feature_4') },
  ];
  
  const getAboutText = () => {
    const mainDesc = t('main_description');
    const highlight = t('aayu_highlight');
    // Replace the placeholder "Aayu" with the translated highlight
    return mainDesc.replace('Aayu', highlight);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} accessibilityLabel={t('go_back')} accessibilityRole="button">
<Ionicons name="chevron-back-outline" size={28} color="#222" style={{marginTop:5}}/>
        </TouchableOpacity>
        <ThemedText type="title" style={[styles.headerTitle, dynamicStyles.title]}>{t('about_aayu')}</ThemedText>
        <View style={{ width: 28 }} />
      </View>

      {/* Content */}
      <LinearGradient
        colors={['#f0f4f8', '#ffffff']}
        style={styles.content}
      >
        <Animated.View style={[styles.card, { opacity: fadeAnim }]}>
          <ThemedText style={[styles.aayuName, dynamicStyles.subtitle]}>
            {getAboutText()}
          </ThemedText>

          <View style={styles.featuresContainer}>
            <ThemedText style={[styles.featuresTitle, dynamicStyles.subtitle]}>{t('features_title')}</ThemedText>
            {features.map((feature, index) => (
              <View key={index} style={styles.featureItem}>
                <Ionicons name={feature.icon as any} size={24} color="#1976D2" style={styles.featureIcon} />
                <ThemedText style={[styles.featureText, dynamicStyles.body]}>{feature.text}</ThemedText>
              </View>
            ))}
          </View>

          <TouchableOpacity
            style={styles.contactButton}
            onPress={handleEmailLink}
            accessibilityLabel={t('contact_aayu_team')}
            accessibilityRole="button"
          >
            <ThemedText style={[styles.contactButtonText, dynamicStyles.body]}>{t('get_in_touch')}</ThemedText>
          </TouchableOpacity>

          <TouchableOpacity onPress={handleSignaturePress} accessibilityLabel={t('aayu_team')}>
            <ThemedText style={[styles.signature, dynamicStyles.subtitle]}>
              {t('signature')}
            </ThemedText>
          </TouchableOpacity>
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
    marginTop:5,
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
  logoContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  aayuName: {
    color: '#222',
    textAlign: 'center',
    marginBottom: 24,
  },
  aayuHighlight: {
    color: '#1976D2',
    fontWeight: 'bold',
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
  },
  contactButton: {
    backgroundColor: '#1976D2',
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
    marginRight:10,
    includeFontPadding: true,
    textAlignVertical: 'center',
  },
});