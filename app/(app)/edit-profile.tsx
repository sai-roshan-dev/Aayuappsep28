import React, { useState, useMemo } from 'react';
import { View, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useLanguage } from '@/context/LanguageContext';
import { useTextSize } from '@/context/TextSettingsContext';
import { ThemedText } from '@/components/ThemedText';
import ErrorAlertBox from '@/components/ErrorAlertBox';
import SuccessAlertBox from '@/components/editsuccesbox'; // Add this import
import * as SecureStore from 'expo-secure-store';

export default function EditProfileScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const { textSize } = useTextSize();
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Prefer not to say'>('Male');
  const [loading, setLoading] = useState(false);
  const [errorVisible, setErrorVisible] = useState(false);
  const [successVisible, setSuccessVisible] = useState(false); // Add this state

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
      lineHeight: Math.round(fontSizes.small * 1.429),
    },
  }), [fontSizes]);

  const handleSave = async () => {
    // Validation: Check if any field is empty - show the error alert
    if (!name.trim() || !age.trim()) {
      setErrorVisible(true);
      return;
    }

    // Validation: Check if age is valid
    const ageNum = Number(age);
    if (isNaN(ageNum) || ageNum <= 0 || ageNum > 150) {
      setErrorVisible(true);
      return;
    }

    setLoading(true);
    try {
      const token = await SecureStore.getItemAsync('token');
      if (!token) {
        setErrorVisible(true);
        setLoading(false);
        return;
      }

      const response = await fetch('https://bot.swarnaayu.com/user/update_profile/', {
        method: 'PATCH',
        headers: {
          'Authorization': `Token ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          full_name: name,
          age: ageNum,
          gender: gender.toLowerCase(),
        }),
      });

      if (response.ok) {
        // Show success alert instead of using showAlert hook
        setSuccessVisible(true);
      } else {
        const errorData = await response.json().catch(() => ({}));
        setErrorVisible(true);
      }
    } catch (err) {
      setErrorVisible(true);
    } finally {
      setLoading(false);
    }
  };

  // Handle success alert close - navigate back
  const handleSuccessClose = () => {
    setSuccessVisible(false);
    router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      {/* Fixed Header with proper navbar structure */}
      <View style={styles.header}>
        {/* Left: Back Button */}
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => {
            if (router.canGoBack && router.canGoBack()) {
              router.back();
            } else {
              router.replace('/');
            }
          }}
          accessibilityLabel={t('back_button')}
          accessibilityRole="button"
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back-outline" size={28} color="#222" style={{marginTop:2}}/>
        </TouchableOpacity>

        {/* Center: Title */}
        <ThemedText type="title" style={[styles.headerTitle, dynamicStyles.title]}>
          {t('edit_profile')}
        </ThemedText>

        {/* Right: Placeholder */}
        <View style={styles.rightPlaceholder} />
      </View>

      {/* Form */}
      <View style={styles.form}>
        <ThemedText style={[styles.label, dynamicStyles.subtitle]}>{t('name')}</ThemedText>
        <TextInput
          style={[styles.input, dynamicStyles.body]}
          placeholder={t('name')}
          placeholderTextColor="#b3aefc"
          value={name}
          onChangeText={setName}
        />

        <ThemedText style={[styles.label, { marginTop: 24 }, dynamicStyles.subtitle]}>{t('age')}</ThemedText>
        <TextInput
          style={[styles.input, dynamicStyles.body]}
          placeholder={t('age')}
          placeholderTextColor="#b3aefc"
          value={age}
          onChangeText={setAge}
          keyboardType="numeric"
        />

        <ThemedText style={[styles.label, { marginTop: 24 }, dynamicStyles.subtitle]}>{t('gender')}</ThemedText>
        <View style={styles.genderRow}>
          {['Male', 'Female', 'Prefer not to say'].map((g) => (
            <TouchableOpacity
              key={g}
              style={styles.genderOption}
              onPress={() => setGender(g as 'Male' | 'Female' | 'Prefer not to say')}
            >
              <View style={[styles.radio, gender === g && styles.radioSelected]}>
                {gender === g && <View style={styles.radioDot} />}
              </View>
              <ThemedText style={[styles.genderLabel, dynamicStyles.caption]}>
                {g === 'Male' ? t('male') :
                 g === 'Female' ? t('female') :
                 t('prefer_not_to_say')}
              </ThemedText>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.saveButton} onPress={handleSave} disabled={loading}>
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <ThemedText style={[styles.saveButtonText, dynamicStyles.subtitle]}>{t('save')}</ThemedText>
          )}
        </TouchableOpacity>
      </View>

      {/* Error Alert Box */}
      <ErrorAlertBox
        visible={errorVisible}
        onClose={() => setErrorVisible(false)}
      />

      {/* Success Alert Box */}
      <SuccessAlertBox
        visible={successVisible}
        onClose={handleSuccessClose}
      />
    </View>
  );
}

const styles = StyleSheet.create({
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
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontWeight: '700',
    color: '#111',
    paddingVertical: 8,
    paddingTop: 5,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  rightPlaceholder: {
    width: 44,
  },
  form: {
    padding: 20,
  },
  label: {
    fontWeight: '600',
    color: '#111',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1.5,
    borderColor: '#a99af7',
    borderRadius: 10,
    padding: 14,
    color: '#222',
    backgroundColor: '#fff',
  },
  genderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 32,
  },
  genderOption: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 28,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#6c63ff',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  radioSelected: {
    borderColor: '#6c63ff',
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#6c63ff',
  },
  genderLabel: {
    color: '#222',
  },
  saveButton: {
    backgroundColor: '#6c63ff',
    borderRadius: 10,
    paddingVertical: 18,
    alignItems: 'center',
    marginTop: 16,
  },
  saveButtonText: {
    color: '#fff',
    fontWeight: '700',
    includeFontPadding: false, 
    textAlignVertical: 'center', 
    paddingTop: 4,          
  },
});