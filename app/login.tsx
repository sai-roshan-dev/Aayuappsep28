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
import CountryPicker, { Country } from 'react-native-country-picker-modal';

export default function LoginScreen() {
  const router = useRouter();
  const { mutate, isPending } = useAuthMutation('login');
  const { control, handleSubmit, formState: { errors } } = useForm();
  const { t } = useLanguage();
  const { textSize } = useTextSize();

  const [accountNotFound, setAccountNotFound] = useState(false);
  const [country, setCountry] = useState<Country | null>(null);
  const [countryCode, setCountryCode] = useState('+91'); // Default to +91 (India)
  const [cca2, setCca2] = useState<Country['cca2']>('IN'); // Default to India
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
      small: { fontSize: Math.round(12 * multiplier), lineHeight: Math.round(12 * multiplier * 1.25) },
    };
  }, [textSize]);

  useBackExit();

  const handleBackPress = () => {
    BackHandler.exitApp();
  };

  const handleLogin = (data: any) => {
    const { phoneNumber } = data;
    const fullPhone = `${countryCode}${phoneNumber}`;
    
    SecureStore.setItemAsync('loginType', 'login');
    SecureStore.setItemAsync('fullPhone', fullPhone); // Save for fallback
    setAccountNotFound(false);
    mutate({ phoneNumber: fullPhone }, { // Send fullPhone instead of data
      onSuccess: (response) => {
        router.push({ pathname: '/otp', params: { phoneNumber: String(fullPhone) } });
      },
      onError: (error: any) => {
        // Check for account not found in multiple possible formats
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
    subtitleText: fontSizes.subtitle,
    labelText: fontSizes.body,
    countryCodeText: fontSizes.body,
    phoneInput: { ...fontSizes.body, color: '#222', backgroundColor: '#fff' },
    errorText: { ...fontSizes.caption, color: 'red', marginTop:-10 },
    buttonText: { ...fontSizes.subtitle, color: '#fff', fontWeight: '700', borderTopWidth: 5, borderTopColor: '#6c63ff' },
    bottomText: { ...fontSizes.caption, textAlign: 'center', marginTop: 1, color: '#222',lineHeight:24 },
    linkText: { color: '#6c63ff', fontWeight: '700', textDecorationLine: 'underline',lineHeight:24 },
    accountNotFoundText: { ...fontSizes.caption, color: 'red', textAlign: 'left', marginBottom: 2, marginTop: -10 ,lineHeight:24},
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
          <ThemedText type="subtitle" style={[styles.subtitle, dynamicStyles.subtitleText]}>{t('login_subtitle')}</ThemedText>
        </View>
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
                minLength: { value: 10, message: t('phone_digits') },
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
                        {country ? `+${country.callingCode[0]}` : countryCode}
                      </ThemedText>
                      <Ionicons name="chevron-down" size={16} color="#6c63ff" style={{ marginLeft: 2 }} />
                    </TouchableOpacity>
                    <CountryPicker
                      withFilter
                      withFlag
                      withCallingCode
                      withCountryNameButton={false}
                      withEmoji
                      onSelect={(country) => {
                        setCountryCode('+' + country.callingCode[0]);
                        setCca2(country.cca2);
                        setCountry(country);
                        setShowPicker(false);
                      }}
                      visible={showPicker}
                      onClose={() => setShowPicker(false)}
                      countryCode={cca2}
                      theme={{
                        onBackgroundTextColor: '#222',
                        backgroundColor: '#fff',
                        primaryColor: '#6c63ff',
                      }}
                    />
                    <TextInput
                      style={[styles.phoneInput, dynamicStyles.phoneInput,(textSize === 'Medium' || textSize === 'Large') && { fontSize: 14 } ]}
                      placeholder={t('enter_phone')}
                      placeholderTextColor="#b3aefc"
                      keyboardType="phone-pad"
                      maxLength={15}
                      onChangeText={text => {
                        setAccountNotFound(false);
                        onChange(text);
                      }}
                      value={value}
                    />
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
    paddingBottom: 100,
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
    color: '#e6e6fa',
    textAlign: 'center',
    marginBottom: 0,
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
    height: hp('6%'),
  },
  countryCodeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRightWidth: 1,
    borderRightColor: '#a99af7',
    backgroundColor: 'transparent',
  },
  countryCodeText: {
    color: '#6c63ff',
    fontWeight: '700',
    marginRight: 5,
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
    paddingVertical: 18,
    borderRadius: 6,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 8,
  },
});