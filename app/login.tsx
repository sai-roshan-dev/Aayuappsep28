import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  BackHandler,
  Platform,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Keyboard,
  Alert,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { Ionicons } from '@expo/vector-icons';
import * as SecureStore from 'expo-secure-store';
import Animated from 'react-native-reanimated';

import { useBackExit } from '@/hooks/useBackClick';
import { useAuthMutation } from '@/hooks/useAuthMutation';
import { useLanguage } from '@/context/LanguageContext';
import { useTextSize } from '@/context/TextSettingsContext';
import { ThemedText } from '@/components/ThemedText';
import CustomCountryPicker from '@/components/CustomCountryPicker';

type Country = {
  cca2: string;
  callingCode: string;
  flag: string;
};

type PhoneLength = {
  min: number;
  max: number;
};

type TextSizeType = 'Small' | 'Medium' | 'Large';

type LoginFormData = {
  phoneNumber: string;
};

const PHONE_LENGTHS: Record<string, PhoneLength> = {
  IN: { min: 10, max: 10 },
  US: { min: 10, max: 10 },
  CA: { min: 10, max: 10 },
  GB: { min: 10, max: 10 },
  AU: { min: 9, max: 9 },
  BR: { min: 10, max: 11 },
  DE: { min: 10, max: 11 },
  FR: { min: 9, max: 9 },
  IT: { min: 9, max: 10 },
  MX: { min: 10, max: 10 },
  JP: { min: 10, max: 10 },
  RU: { min: 10, max: 10 },
  ZA: { min: 9, max: 9 },
  TR: { min: 10, max: 10 },
  AR: { min: 10, max: 10 },
  EG: { min: 10, max: 10 },
  ID: { min: 9, max: 12 },
};

const DEFAULT_PHONE_LENGTH: PhoneLength = { min: 10, max: 15 };

const DEFAULT_COUNTRY: Country = {
  cca2: 'IN',
  callingCode: '+91',
  flag: '🇮🇳',
};

const COLORS = {
  primary: '#6c63ff',
  primaryLight: 'rgba(108, 99, 255, 0.1)',
  border: '#a99af7',
  background: '#fff',
  text: {
    primary: '#111',
    secondary: '#222',
    white: '#fff',
    black: 'black',
  },
  error: 'red',
  errorLink: '#e53935',
  placeholder: 'rgba(179, 174, 252, 0.4)',
  overlay: 'rgba(0, 0, 0, 0.2)',
} as const;

const TEXT_SIZE_MULTIPLIERS: Record<TextSizeType, number> = {
  Small: 0.875,
  Medium: 1.0,
  Large: 1.125,
};

const BASE_FONT_SIZES = {
  largeTitle: 28,
  title: 24,
  subtitle: 18,
  body: 16,
  caption: 14,
  small: 12,
} as const;

const LINE_HEIGHT_RATIOS = {
  largeTitle: 1.25,
  title: 1.33,
  subtitle: 1.33,
  body: 1.375,
  caption: 1.25,
  small: 1.45,
} as const;

const SECURE_STORE_KEYS = {
  loginType: 'loginType',
  fullPhone: 'fullPhone',
} as const;

//const COUNTRY_PICKER_PADDING_TOP = 260;
const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const DYNAMIC_PICKER_PADDING = SCREEN_HEIGHT * 0.32;

type FontSizeCalculation = {
  fontSize: number;
  lineHeight: number;
};

type FontSizes = {
  largeTitle: FontSizeCalculation;
  title: FontSizeCalculation;
  subtitle: FontSizeCalculation;
  body: FontSizeCalculation;
  caption: FontSizeCalculation;
  small: FontSizeCalculation;
};

const calculateFontSize = (
  baseSize: number,
  multiplier: number,
  lineHeightRatio: number
): FontSizeCalculation => ({
  fontSize: Math.round(baseSize * multiplier),
  lineHeight: Math.round(baseSize * multiplier * lineHeightRatio),
});

const generateFontSizes = (textSize: TextSizeType): FontSizes => {
  const multiplier = TEXT_SIZE_MULTIPLIERS[textSize];

  return {
    largeTitle: calculateFontSize(BASE_FONT_SIZES.largeTitle, multiplier, LINE_HEIGHT_RATIOS.largeTitle),
    title: calculateFontSize(BASE_FONT_SIZES.title, multiplier, LINE_HEIGHT_RATIOS.title),
    subtitle: calculateFontSize(BASE_FONT_SIZES.subtitle, multiplier, LINE_HEIGHT_RATIOS.subtitle),
    body: calculateFontSize(BASE_FONT_SIZES.body, multiplier, LINE_HEIGHT_RATIOS.body),
    caption: calculateFontSize(BASE_FONT_SIZES.caption, multiplier, LINE_HEIGHT_RATIOS.caption),
    small: calculateFontSize(BASE_FONT_SIZES.small, multiplier, LINE_HEIGHT_RATIOS.small),
  };
};

const isAccountNotFoundError = (error: any): boolean => {
  const response = error?.response;
  const data = response?.data;
  const message = data?.message?.toLowerCase() || '';

  return (
    data?.exists === false ||
    data?.success === false ||
    data?.found === false ||
    data?.userExists === false ||
    response?.status === 404 ||
    response?.status === 400 ||
    message.includes('not found') ||
    message.includes('does not exist')
  );
};

export default function LoginScreen() {
  const router = useRouter();
  const { mutate, isPending } = useAuthMutation('login');
  const { control, handleSubmit, formState: { errors } } = useForm<LoginFormData>();
  const { t } = useLanguage();
  const { textSize } = useTextSize();

  const [accountNotFound, setAccountNotFound] = useState(false);
  const [country, setCountry] = useState<Country | null>(DEFAULT_COUNTRY);
  const [countryCode, setCountryCode] = useState(DEFAULT_COUNTRY.callingCode);
  const [cca2, setCca2] = useState(DEFAULT_COUNTRY.cca2);
  const [showPicker, setShowPicker] = useState(false);

  useBackExit();

  const fontSizes = useMemo(() => generateFontSizes(textSize as TextSizeType), [textSize]);

  const currentPhoneLength = useMemo(
    () => PHONE_LENGTHS[cca2] || DEFAULT_PHONE_LENGTH,
    [cca2]
  );

  const getInputFontSize = useCallback(() => {
    return Math.round(BASE_FONT_SIZES.body * TEXT_SIZE_MULTIPLIERS[textSize as TextSizeType]);
  }, [textSize]);

  const handleBackPress = useCallback(() => {
    BackHandler.exitApp();
  }, []);

  const handleCountrySelect = useCallback((selectedCountry: Country) => {
    setCountryCode(selectedCountry.callingCode);
    setCca2(selectedCountry.cca2);
    setCountry(selectedCountry);
  }, []);

  const handleLoginSuccess = useCallback(
    (fullPhone: string) => {
      router.push({
        pathname: '/otp',
        params: { phoneNumber: fullPhone },
      });
    },
    [router]
  );

  const handleLoginError = useCallback(
    (error: any) => {
      if (isAccountNotFoundError(error)) {
        setAccountNotFound(true);
      } else {
        Alert.alert(t('login_alert'), t('something_went_wrong'), [
          { text: t('ok'), style: 'cancel' },
        ]);
      }
    },
    [t]
  );

  const handleLogin = useCallback(
    (data: LoginFormData) => {
      const fullPhone = `${countryCode}${data.phoneNumber}`;

      SecureStore.setItemAsync(SECURE_STORE_KEYS.loginType, 'login');
      SecureStore.setItemAsync(SECURE_STORE_KEYS.fullPhone, fullPhone);
      setAccountNotFound(false);

      mutate(
        { phoneNumber: fullPhone },
        {
          onSuccess: () => handleLoginSuccess(fullPhone),
          onError: handleLoginError,
        }
      );
    },
    [countryCode, mutate, handleLoginSuccess, handleLoginError]
  );

  const validatePhoneNumber = useCallback(
    (value: string) => {
      const phoneLength = PHONE_LENGTHS[cca2] || DEFAULT_PHONE_LENGTH;
      const length = value?.length || 0;

      if (length < phoneLength.min) {
        return t('phone_digits');
      }
      if (length > phoneLength.max) {
        return t('phone_max_digits');
      }
      return true;
    },
    [cca2, t]
  );

  const navigateToRegister = useCallback(() => {
    router.push({ pathname: '/register', params: { animate: 'true' } });
  }, [router]);

  const dynamicStyles = useMemo(
    () =>
      StyleSheet.create({
        titleText: fontSizes.title,
        subtitleText: { ...fontSizes.subtitle, fontWeight: '400' },
        labelText: { ...fontSizes.body, fontWeight: '500' },
        countryCodeText: fontSizes.body,
        phoneInput: {
          fontSize: getInputFontSize(),
          color: COLORS.text.secondary,
          backgroundColor: COLORS.background,
        },
        errorText: {
          ...fontSizes.caption,
          color: COLORS.error,
          marginTop: -10,
          lineHeight: 22,
          marginLeft: 5,
        },
        buttonText: {
          ...fontSizes.subtitle,
          color: COLORS.text.white,
          fontWeight: '700',
          marginTop: 8,
          lineHeight: Math.round(fontSizes.subtitle.fontSize * 1.3),
        },
        bottomText: {
          ...fontSizes.caption,
          textAlign: 'center',
          marginTop: 1,
          color: COLORS.text.secondary,
          lineHeight: 24,
        },
        linkText: {
          color: COLORS.primary,
          fontWeight: '700',
          textDecorationLine: 'underline',
          lineHeight: 24,
        },
        accountNotFoundText: {
          ...fontSizes.caption,
          color: COLORS.error,
          textAlign: 'left',
          marginBottom: 20,
          marginTop: -10,
          lineHeight: 24,
          marginLeft: 5,
        },
        registerLink: {
          color: COLORS.errorLink,
          fontWeight: 'bold',
          textDecorationLine: 'underline',
          lineHeight: 24,
        },
      }),
    [fontSizes, getInputFontSize]
  );

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <View style={{ flex: 1, backgroundColor: COLORS.primary }}>
        {/* Top Purple Header */}
        <View style={styles.topSection}>
          {Platform.OS === 'android' && (
            <TouchableOpacity style={styles.backButton} onPress={handleBackPress}>
              <Ionicons name="chevron-back" size={30} color={COLORS.text.white} />
            </TouchableOpacity>
          )}
          <ThemedText type="title" style={[styles.title, dynamicStyles.titleText]}>
            {t('welcome')}
          </ThemedText>
          <ThemedText type="subtitle" style={[styles.subtitle, dynamicStyles.subtitleText]}>
            {t('login_subtitle_part1')}
            <ThemedText style={styles.highlightedText}>
              {t('login_subtitle_highlight')}
            </ThemedText>
            {t('login_subtitle_part2')}
          </ThemedText>
        </View>

        {/* Header Overlay */}
        {showPicker && <View style={styles.headerOverlay} />}

        {/* White Card */}
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={0}
        >
          <View style={styles.card}>
            <Controller
              control={control}
              name="phoneNumber"
              rules={{
                required: t('phone_required'),
                validate: validatePhoneNumber,
              }}
              render={({ field: { onChange, value }, fieldState: { error } }) => (
                <>
                  <ThemedText style={[styles.label, dynamicStyles.labelText]}>
                    {t('whatsapp_number')}
                  </ThemedText>
                  <View style={[styles.phoneContainer, error && styles.inputError]}>
                    <TouchableOpacity
                      style={styles.countryCodeBox}
                      onPress={() => setShowPicker(true)}
                    >
                      <ThemedText style={[styles.countryCodeText, dynamicStyles.countryCodeText]}>
                        {country ? country.callingCode : countryCode}
                      </ThemedText>
                      <Ionicons
                        name="chevron-down"
                        size={20}
                        color={COLORS.text.black}
                        style={{ marginLeft: -4, marginTop: 2 }}
                      />
                    </TouchableOpacity>

                    <View style={styles.inputWrapper}>
                      <ThemedText style={styles.flagEmoji}>
                        {country?.flag || DEFAULT_COUNTRY.flag}
                      </ThemedText>
                      <TextInput
                        style={[styles.phoneInput, dynamicStyles.phoneInput]}
                        placeholder={t('enter_phone')}
                        placeholderTextColor={COLORS.placeholder}
                        keyboardType="phone-pad"
                        maxLength={currentPhoneLength.max}
                        onChangeText={(text) => {
                          setAccountNotFound(false);
                          onChange(text);
                        }}
                        value={value}
                      />
                    </View>
                  </View>
                  {error?.message && (
                    <ThemedText style={dynamicStyles.errorText}>{error.message}</ThemedText>
                  )}
                </>
              )}
            />

            {errors.phoneNumber ? (
              <ThemedText style={{ color: COLORS.error, textAlign: 'center', marginBottom: 0 }}>
              </ThemedText>
            ) : accountNotFound ? (
              <ThemedText style={dynamicStyles.accountNotFoundText}>
                {t('account_not_found')}{' '}
                <ThemedText
                  style={[dynamicStyles.accountNotFoundText, dynamicStyles.registerLink]}
                  onPress={navigateToRegister}
                >
                  {t('Register')}
                </ThemedText>
                .
              </ThemedText>
            ) : null}

            {/* Animated Login Button */}
            <Animated.View>
              <TouchableOpacity
                style={styles.button}
                onPress={handleSubmit(handleLogin)}
                disabled={isPending}
              >
                {isPending ? (
                  <ActivityIndicator color={COLORS.text.white} style={{ marginTop: 8 }} />
                ) : (
                  <ThemedText style={dynamicStyles.buttonText}>{t('login')}</ThemedText>
                )}
              </TouchableOpacity>
            </Animated.View>

            <ThemedText style={dynamicStyles.bottomText}>
              {t('dont_have_account')}{' '}
              <ThemedText
                style={[dynamicStyles.bottomText, dynamicStyles.linkText]}
                onPress={navigateToRegister}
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
          onSelect={handleCountrySelect}
          selectedCountry={countryCode}
          paddingTop={DYNAMIC_PICKER_PADDING}
        />
      </View>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  topSection: {
    backgroundColor: COLORS.primary,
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
    color: COLORS.text.white,
    borderTopWidth: 10,
    borderTopColor: COLORS.primary,
    marginTop: 50,
    marginBottom: 15,
    textAlign: 'center',
  },
  subtitle: {
    fontWeight: '500',
    color: COLORS.text.white,
    textAlign: 'center',
    marginBottom: 0,
  },
  highlightedText: {
    fontWeight: '800',
    color: COLORS.text.white,
  },
  headerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.overlay,
    zIndex: 1,
  },
  card: {
    backgroundColor: COLORS.background,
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
    color: COLORS.text.primary,
    marginBottom: 10,
    marginLeft: 2,
  },
  phoneContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 18,
    backgroundColor: COLORS.background,
    height: 60,
  },
  countryCodeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    marginRight: 0,
    paddingVertical: 0,
    height: '100%',
    backgroundColor: COLORS.primaryLight,
  },
  countryCodeText: {
    color: COLORS.text.black,
    fontWeight: '700',
    marginRight: 4,
  },
  inputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  flagEmoji: {
    fontSize: 20,
    marginRight: 8,
    marginTop: 2,
    lineHeight: 24,
  },
  phoneInput: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 0,
    backgroundColor: COLORS.background,
  },
  inputError: {
    borderColor: COLORS.error,
  },
  button: {
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    borderRadius: 6,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 8,
    height: 60,
  },
});