import React, { useState, useMemo } from 'react';
import { View, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, BackHandler, Platform, KeyboardAvoidingView, TouchableWithoutFeedback, Keyboard } from 'react-native';
import { useRouter } from 'expo-router';
import { widthPercentageToDP as wp, heightPercentageToDP as hp } from 'react-native-responsive-screen';
import * as SecureStore from 'expo-secure-store';
import { useBackExit } from '@/hooks/useBackClick';
import { useAuthMutation } from '@/hooks/useAuthMutation';
import { Controller, useForm } from 'react-hook-form';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '@/context/LanguageContext';
import { useTextSize } from '@/context/TextSettingsContext';
import { ThemedText } from '@/components/ThemedText';
import CustomCountryPicker from '@/components/CustomCountryPicker';

// Simple Country type definition
type Country = { cca2: string; callingCode: string; flag: string };

// Phone length configuration by country code
const PHONE_LENGTHS: Record<string, { min: number; max: number }> = {
  'IN': { min: 10, max: 10 },  // India
  'US': { min: 10, max: 10 },  // USA
  'CA': { min: 10, max: 10 },  // Canada
  'GB': { min: 10, max: 10 },  // UK
  'AU': { min: 9, max: 9 },    // Australia
  'BR': { min: 10, max: 11 },  // Brazil
  'DE': { min: 10, max: 11 },  // Germany
  'FR': { min: 9, max: 9 },    // France
  'IT': { min: 9, max: 10 },   // Italy
  'MX': { min: 10, max: 10 },  // Mexico
  'JP': { min: 10, max: 10 },  // Japan
  'RU': { min: 10, max: 10 },  // Russia
  'ZA': { min: 9, max: 9 },    // South Africa
  'TR': { min: 10, max: 10 },  // Turkey
  'AR': { min: 10, max: 10 },  // Argentina
  'EG': { min: 10, max: 10 },  // Egypt
  'ID': { min: 9, max: 12 },   // Indonesia
};

export default function LoginScreen() {
  const router = useRouter();
  const { mutate, isPending } = useAuthMutation('login');
  const { control, handleSubmit, formState: { errors } } = useForm();
  const { t } = useLanguage();
  const { textSize } = useTextSize();

  const [accountNotFound, setAccountNotFound] = useState(false);
  const [country, setCountry] = useState<Country | null>({ cca2: 'IN', callingCode: '+91', flag: '🇮🇳' });
  const [countryCode, setCountryCode] = useState('+91');
  const [cca2, setCca2] = useState<string>('IN');
  const [showPicker, setShowPicker] = useState(false);

  const fontSizes = useMemo(() => {
    const multipliers = { Small: 0.875, Medium: 1.0, Large: 1.125 };
    const multiplier = multipliers[textSize];
    return {
      largeTitle: { fontSize: Math.round(28 * multiplier), lineHeight: Math.round(28 * multiplier * 1.25) },
      title: { fontSize: Math.round(24 * multiplier), lineHeight: Math.round(24 * multiplier * 1.33) },
      subtitle: { fontSize: Math.round(18 * multiplier), lineHeight: Math.round(18 * multiplier * 1.33) },
      body: { fontSize: Math.round(16 * multiplier), lineHeight: Math.round(16 * multiplier * 1.375) },
      caption: { fontSize: Math.round(14 * multiplier), lineHeight: Math.round(14 * multiplier * 1.25) },
      small: { fontSize: Math.round(12 * multiplier), lineHeight: Math.round(12 * multiplier * 1.45) },
    };
  }, [textSize]);

  // Get dynamic max length for current country
  const currentPhoneLength = PHONE_LENGTHS[cca2] || { min: 10, max: 15 };

  // 🔧 PHONE INPUT FONT SIZE CONFIGURATION
  // Placeholder: Fixed 12px for all text sizes (so long text fits)
  // Input Value: Dynamic based on user's text size preference (for readability)
  const PLACEHOLDER_FONT_SIZE = 12; // 🎯 Adjust this value if placeholder needs to be smaller/larger
  
  // Input font sizes based on text size setting (uses fontSizes.body as base: 16px)
  const getInputFontSize = () => {
    // Small: 14px, Medium: 16px, Large: 18px
    // 🎯 To adjust: change the base value (16) or multipliers below
    const baseSize = 16; // Base font size for Medium text setting
    const multipliers = { Small: 0.875, Medium: 1.0, Large: 1.125 };
    return Math.round(baseSize * multipliers[textSize]);
  };

  useBackExit();

  const handleBackPress = () => {
    BackHandler.exitApp();
  };

  const handleLogin = (data: any) => {
    const { phoneNumber } = data;
    const fullPhone = `${countryCode}${phoneNumber}`;
    
    SecureStore.setItemAsync('loginType', 'login');
    SecureStore.setItemAsync('fullPhone', fullPhone);
    setAccountNotFound(false);
    mutate({ phoneNumber: fullPhone }, {
      onSuccess: (response) => {
        router.push({ pathname: '/otp', params: { phoneNumber: String(fullPhone) } });
      },
      onError: (error: any) => {
        const isAccountNotFound = 
          error.response?.data?.exists === false ||
          error.response?.status === 404 ||
          error.response?.status === 400 ||
          error.response?.data?.success === false ||
          error.response?.data?.found === false ||
          error.response?.data?.userExists === false ||
          (error.response?.data?.message && 
           error.response.data.message.toLowerCase().includes('not found')) ||
          (error.response?.data?.message && 
           error.response.data.message.toLowerCase().includes('does not exist'));

        if (isAccountNotFound) {
          setAccountNotFound(true);
        } else {
          Alert.alert(t('login_alert'), t('something_went_wrong'), [
            { text: t('ok'), style: 'cancel' },
          ]);
        }
      }
    });
  };

  const dynamicStyles = StyleSheet.create({
    titleText: fontSizes.title,
    subtitleText: {...fontSizes.subtitle,fontWeight: '400'},
    labelText: {...fontSizes.body,fontWeight: '400'},
    countryCodeText: fontSizes.body,
    phoneInput: { 
      fontSize: getInputFontSize(), // 🎯 Dynamic: 14px/16px/18px based on text size
      color: '#222', 
      backgroundColor: '#fff'
    },
    errorText: { ...fontSizes.caption, color: 'red', marginTop:-10 ,lineHeight:22,marginLeft:5},
    buttonText: { ...fontSizes.subtitle, color: '#fff', fontWeight: '700', borderTopWidth: 5, borderTopColor: '#6c63ff' ,},
    bottomText: { ...fontSizes.caption, textAlign: 'center', marginTop: 1, color: '#222',lineHeight:24 },
    linkText: { color: '#6c63ff', fontWeight: '700', textDecorationLine: 'underline',lineHeight:24 },
    accountNotFoundText: { ...fontSizes.caption, color: 'red', textAlign: 'left', marginBottom: 2, marginTop: -10 ,lineHeight:24,marginLeft:5},
    registerLink: { color: '#e53935', fontWeight: 'bold', textDecorationLine: 'underline' ,lineHeight:24},
  });

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <View style={{ flex: 1, backgroundColor: '#6c63ff' }}>
        {/* Top Purple Header */}
        <View style={styles.topSection}>
          {Platform.OS === 'android' && (
            <TouchableOpacity style={styles.backButton} onPress={handleBackPress}>
              <Ionicons name="chevron-back" size={30} color="#FFFFFF" />
            </TouchableOpacity>
          )}
          <ThemedText type="title" style={[styles.title, dynamicStyles.titleText]}>{t('welcome')}</ThemedText>
          <ThemedText type="subtitle" style={[styles.subtitle, dynamicStyles.subtitleText]}>
            {t('login_subtitle_part1')}
            <ThemedText style={styles.highlightedText}>{t('login_subtitle_highlight')}</ThemedText>
            {t('login_subtitle_part2')}
          </ThemedText>
        </View>

        {/* Header Overlay - 20% opacity on full screen when country picker opens */}
        {showPicker && (
          <View style={styles.headerOverlay} />
        )}

        {/* White Card */}
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
        >
          <View style={styles.card}>
            <Controller
              control={control}
              name="phoneNumber"
              rules={{
                required: t('phone_required'),
                validate: (value) => {
                  const phoneLength = PHONE_LENGTHS[cca2] || { min: 10, max: 15 };
                  const length = value?.length || 0;
                  
                  if (length < phoneLength.min) {
                    return t('phone_digits');
                  }
                  if (length > phoneLength.max) {
                    return t('phone_max_digits');
                  }
                  return true;
                }
              }}
              render={({ field: { onChange, value }, fieldState: { error } }) => (
                <>
                  <ThemedText style={[styles.label, dynamicStyles.labelText]}>{t('whatsapp_number')}</ThemedText>
                  <View style={[styles.phoneContainer, error && styles.inputError]}>
                    <TouchableOpacity
                      style={styles.countryCodeBox}
                      onPress={() => setShowPicker(true)}
                    >
                      <ThemedText style={[styles.countryCodeText, dynamicStyles.countryCodeText]}>
                        {country ? country.callingCode : countryCode}
                      </ThemedText>
                      <Ionicons name="chevron-down" size={16} color="black" style={{ marginLeft: 2 }} />
                    </TouchableOpacity>
                    
                    <View style={styles.inputWrapper}>
                      <ThemedText style={styles.flagEmoji}>{country?.flag || '🇮🇳'}</ThemedText>
                      <TextInput
                        style={[
                          styles.phoneInput, 
                          dynamicStyles.phoneInput,
                           // 🎯 Fixed 12px for placeholder
                        ]}
                        placeholder={t('enter_phone')}
                        placeholderTextColor="#b3aefc"
                        keyboardType="phone-pad"
                        maxLength={currentPhoneLength.max}
                        onChangeText={text => {
                          setAccountNotFound(false);
                          onChange(text);
                        }}
                        value={value}
                      />
                    </View>
                  </View>
                  {error?.message && <ThemedText style={dynamicStyles.errorText}>{error.message}</ThemedText>}
                </>
              )}
            />
            {errors.phoneNumber ? (
              <ThemedText style={{ color: 'red', textAlign: 'center', marginBottom: 0 }}></ThemedText>
            ) : accountNotFound ? (
              <ThemedText style={dynamicStyles.accountNotFoundText}>
                {t('account_not_found')}{' '}
                <ThemedText
                  style={[dynamicStyles.accountNotFoundText, dynamicStyles.registerLink]}
                  onPress={() => router.push('/register')}
                >
                  {t('Register')}
                </ThemedText>
                .
              </ThemedText>
            ) : null}
            <TouchableOpacity
              style={styles.button}
              onPress={handleSubmit(handleLogin)}
              disabled={isPending}
            >
              {isPending ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <ThemedText style={dynamicStyles.buttonText}>{t('login')}</ThemedText>
              )}
            </TouchableOpacity>
            <ThemedText style={dynamicStyles.bottomText}>
              {t('dont_have_account')}{' '}
              <ThemedText
                style={[dynamicStyles.bottomText, dynamicStyles.linkText]}
                onPress={() => router.push('/register')}
              >
                {t('Register')}
              </ThemedText>
            </ThemedText>
          </View>
        </KeyboardAvoidingView>

        {/* Custom Country Picker Modal */}
        <CustomCountryPicker
          visible={showPicker}
          onClose={() => setShowPicker(false)}
          onSelect={(country) => {
            setCountryCode(country.callingCode);
            setCca2(country.cca2);
            setCountry(country);
          }}
          selectedCountry={countryCode}
          paddingTop={280}
        />
      </View>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  topSection: {
    backgroundColor: '#6c63ff',
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    paddingTop: 48,
    paddingBottom: 50,
    alignItems: 'center',
    position: 'relative',
  },
  backButton: {
    position: 'absolute',
    left: 24,
    top: 24,
    zIndex: 2,
  },
  title: {
    fontWeight: '700',
    color: '#fff',
    borderTopWidth: 10,
    borderTopColor: '#6c63ff',
    marginTop: 50,
    marginBottom: 15,
    textAlign: 'center',
  },
  subtitle: {
    fontWeight: '500',
    color: 'white',
    textAlign: 'center',
    marginBottom: 0,
  },
  highlightedText: {
    fontWeight: '800',
    color: '#FFFFFF',
  },
  headerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    zIndex: 1,
  },
  card: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    marginHorizontal: 0,
    marginTop: 0,
    padding: 24,
    paddingTop: 60,
    paddingBottom: 500,
    shadowColor: '#000',
  },
  label: {
    fontWeight: '700',
    color: '#111',
    marginBottom: 10,
    marginLeft: 2,
  },
  phoneContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#a99af7',
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 18,
    backgroundColor: '#fff',
    height: 60,
  },
  countryCodeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingLeft: 16,
    marginRight: 0,
    paddingRight: 5,
    paddingVertical: 0,
    height: '100%',
    backgroundColor: 'rgba(108, 99, 255, 0.1)',
  },
  countryCodeText: {
    color: 'black',
    fontWeight: '700',
    marginRight: 5,
  },
  inputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  flagEmoji: {
    fontSize: 24,
    marginRight: 8,
    marginTop: 5,
    lineHeight: 24,
  },
  phoneInput: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 0,
    backgroundColor: '#fff',
  },
  inputError: {
    borderColor: 'red',
  },
  button: {
    backgroundColor: '#6c63ff',
    paddingVertical: 16,
    borderRadius: 6,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 8,
    height: 60,
  },
});