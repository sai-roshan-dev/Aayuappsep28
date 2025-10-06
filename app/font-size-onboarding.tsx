import React, { useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTextSize } from '@/context/TextSettingsContext';
import { useLanguage } from '@/context/LanguageContext';
import * as SecureStore from 'expo-secure-store';

const { width } = Dimensions.get('window');

const FONT_SIZES = ['Small', 'Medium', 'Large'] as const;
type TextSizeType = typeof FONT_SIZES[number];

export default function FontSizeOnboarding() {
  const { textSize, setTextSize } = useTextSize();
  const router = useRouter();
  const { t } = useLanguage();

  const handleFontSizeSelection = async (size: TextSizeType) => {
    // 1. Update the UI immediately for a responsive feel
    setTextSize(size);

    // 2. Store the choice in a temporary key for the OTP screen to use later
    try {
      await SecureStore.setItemAsync('pending_font_size', size);
      console.log(`ONBOARDING: Stored font size '${size}' in temporary key for post-login sync.`);
    } catch (error) {
      console.error('ONBOARDING: Failed to store pending font size.', error);
    }
  };

  const fontSizes = useMemo(() => {
    const multipliers = {
      Small: 0.875,
      Medium: 1.0,
      Large: 1.125,
    };
    const multiplier = multipliers[textSize];
    const baseSizes = {
      largeTitle: 24,
      subtitle: 18,
    };
    return {
      largeTitle: Math.round(baseSizes.largeTitle * multiplier),
      subtitle: Math.round(baseSizes.subtitle * multiplier),
    };
  }, [textSize]);

  const dynamicStyles = useMemo(() => StyleSheet.create({
    question: {
      fontSize: fontSizes.largeTitle,
      lineHeight: Math.round(fontSizes.largeTitle * 1.5),
    },
    buttonText: {
      fontSize: fontSizes.subtitle,
      lineHeight: Math.round(fontSizes.subtitle * 1.375),
    },
  }), [fontSizes]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <TouchableOpacity style={styles.backButton} onPress={() => router.replace('/splash-screen' as any)}>
     <Ionicons name="chevron-back-outline" size={28} color="#222" />
      </TouchableOpacity>
      <Text style={[styles.question, dynamicStyles.question]}>{t('font_size_question')}</Text>
      <View style={styles.radioGroup}>
        {FONT_SIZES.map((size) => {
          let labelFontSize = 18;
          if (size === 'Small') labelFontSize = 16;
          if (size === 'Medium') labelFontSize = 22;
          if (size === 'Large') labelFontSize = 28;
          return (
            <TouchableOpacity
              key={size}
              style={styles.radioOption}
              onPress={() => handleFontSizeSelection(size)}
            >
              <View style={[styles.radioCircle, textSize === size && styles.radioCircleSelected]}>
                {textSize === size && <View style={styles.radioDot} />}
              </View>
              <Text style={[styles.radioLabel, textSize === size && styles.radioLabelSelected, { fontSize: labelFontSize }]}>{t(size.toLowerCase())}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <TouchableOpacity
        style={[styles.button, !textSize && styles.buttonDisabled]}
        onPress={() => router.replace('/language-onboarding' as any)}
        disabled={!textSize}
      >
        <Text style={[styles.buttonText, dynamicStyles.buttonText]}>{t('next')}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
  flex: 1,
  backgroundColor: '#fff',
  justifyContent: 'flex-start',  // Change from 'center' to 'flex-start'
  alignItems: 'center',
  paddingHorizontal: 24,
  paddingTop: 120,  // Add top padding to position content below back button
},
  backButton: {
    position: 'absolute',
    top: 24,
    left: 24,
    zIndex: 10,
  },
  
question: {
  fontWeight: '600',
  color: '#111',
  textAlign: 'center',
  marginBottom: 48,
},
  radioGroup: {
    width: width * 0.7,
    alignSelf: 'center',
    marginBottom: 48,
    marginLeft: 30,
    marginTop: 40,
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 28,
  },
  radioCircle: {
    height: 28,
    width: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#222',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    marginRight: 16,
  },
  radioCircleSelected: {
  borderColor: '#564CF3',
  backgroundColor: '#564CF3',  // Add this line - fills the circle with purple
},
  radioDot: {
  height: 10,
  width: 10,
  borderRadius: 7,
  backgroundColor: '#fff',  // Change from '#564CF3' to '#fff' - makes dot white
},
  radioLabel: {
    color: '#222',
    fontWeight: '400',
  },
  radioLabelSelected: {
    color: '#564CF3',
    fontWeight: '700',
  },
  button: {
    position: 'absolute',
    bottom: 48,
    left: 24,
    right: 24,
    backgroundColor: '#564CF3',
    paddingVertical: 20,
    borderRadius: 6,
    alignItems: 'center',
    width: width - 48,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '700',
  },
});

