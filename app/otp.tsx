import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Keyboard,
  Image,
  NativeSyntheticEvent,
  TextInputKeyPressEventData,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../context/LanguageContext';
import { useTextSize, TextSizeType } from '../context/TextSettingsContext';
import { logger } from '@/utils/logger';
import { ThemedText } from '../components/ThemedText';
import { useOTPAuthMutation, useAuthMutation } from '../hooks/useAuthMutation';

type ErrorType = 'wrong_otp' | 'invalid_otp' | 'incomplete_otp' | 'empty_otp' | null;

type OTPVerificationPayload = {
  phone_number: string;
  otp_code: string;
};

type SettingsPayload = {
  language?: string;
  font_size?: string;
};

type FontSizes = {
  largeTitle: { fontSize: number };
  title: { fontSize: number };
  subtitle: { fontSize: number };
  body: { fontSize: number };
  error: { fontSize: number };
};

const OTP_LENGTH = 4;
const FOCUS_DELAY = 100;

const FONT_SIZE_MULTIPLIERS = {
  Small: 0.875,
  Medium: 1.0,
  Large: 1.125,
} as const;

const BASE_FONT_SIZES = {
  largeTitle: 28,
  title: 22,
  subtitle: 18,
  body: 16,
  error: 14,
} as const;

const LINE_HEIGHT_MULTIPLIER = 1.3;

const API_URL = 'https://bot.swarnaayu.com/user/settings/';

const SECURE_STORE_KEYS = {
  token: 'token',
  phoneNumber: 'phone_number',
  name: 'name',
  isLoggedIn: 'isLoggedIn',
  pendingLanguage: 'pending_language_selection',
  pendingFontSize: 'pending_font_size',
} as const;

const COLORS = {
  primary: '#6c63ff',
  error: '#F50000',
  text: '#333333',
  textDark: '#222',
  textPrimary: '#000000',
  white: '#ffffff',
  background: '#ffffff',
} as const;

const OTP_INPUT_SIZE = 46;

const ICON_SIZE = {
  width: 80,
  height: 80,
  borderRadius: 40,
} as const;

const calculateFontSizes = (textSize: TextSizeType): FontSizes => {
  const multiplier = FONT_SIZE_MULTIPLIERS[textSize];
  return {
    largeTitle: { fontSize: Math.round(BASE_FONT_SIZES.largeTitle * multiplier) },
    title: { fontSize: Math.round(BASE_FONT_SIZES.title * multiplier) },
    subtitle: { fontSize: Math.round(BASE_FONT_SIZES.subtitle * multiplier) },
    body: { fontSize: Math.round(BASE_FONT_SIZES.body * multiplier) },
    error: { fontSize: Math.round(BASE_FONT_SIZES.error * multiplier) },
  };
};

const isValidOTPDigit = (text: string): boolean => /^\d$/.test(text);

const isValidOTPCode = (code: string): boolean => /^\d{4}$/.test(code);

const mapLanguageToAPIFormat = (language: string): string => {
  return language === 'English' ? 'en' : 'hi';
};

export default function OtpScreen() {
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [errorType, setErrorType] = useState<ErrorType>(null);
  const inputRefs = useRef<Array<TextInput | null>>([]);
  
  const { phoneNumber } = useLocalSearchParams();
  const phone = Array.isArray(phoneNumber) ? phoneNumber[0] : phoneNumber;
  
  const router = useRouter();
  const { mutate, isPending: isVerifying } = useOTPAuthMutation('login');
  const { mutate: resendOtp, isPending: isResending } = useAuthMutation('login');
  const { t, setLanguage } = useLanguage();
  const { textSize, setTextSize } = useTextSize();

  const fontSizes = useMemo(() => calculateFontSizes(textSize), [textSize]);

  const clearOtpAndFocusFirst = useCallback(() => {
    setOtp(Array(OTP_LENGTH).fill(''));
    setTimeout(() => {
      inputRefs.current[0]?.focus();
    }, FOCUS_DELAY);
  }, []);

  const clearError = useCallback(() => {
    if (errorType) {
      setErrorType(null);
    }
  }, [errorType]);

  const saveUserDataToSecureStore = useCallback(async (userData: any) => {
    await Promise.all([
      SecureStore.setItemAsync(SECURE_STORE_KEYS.token, userData.access_token),
      SecureStore.setItemAsync(SECURE_STORE_KEYS.phoneNumber, userData.user.phone_number),
      SecureStore.setItemAsync(SECURE_STORE_KEYS.name, userData.user.full_name),
      SecureStore.setItemAsync(SECURE_STORE_KEYS.isLoggedIn, 'true'),
    ]);
  }, []);

  const getPendingSettings = useCallback(async () => {
    const [pendingLanguage, pendingFontSize] = await Promise.all([
      SecureStore.getItemAsync(SECURE_STORE_KEYS.pendingLanguage),
      SecureStore.getItemAsync(SECURE_STORE_KEYS.pendingFontSize),
    ]);
    return { pendingLanguage, pendingFontSize };
  }, []);

  const buildSettingsPayload = useCallback(
    (pendingLanguage: string | null, pendingFontSize: string | null): SettingsPayload => {
      const payload: SettingsPayload = {};
      
      if (pendingLanguage) {
        payload.language = mapLanguageToAPIFormat(pendingLanguage);
      }
      if (pendingFontSize) {
        payload.font_size = pendingFontSize.toLowerCase();
      }
      
      return payload;
    },
    []
  );

  const syncSettingsToAPI = useCallback(
    async (token: string, payload: SettingsPayload) => {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          Authorization: `Token ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(errorData);
      }

      return response;
    },
    []
  );

  const updateContextSettings = useCallback(
    async (pendingLanguage: string | null, pendingFontSize: string | null) => {
      if (pendingLanguage) {
          await setLanguage(pendingLanguage as 'English' | 'Hindi');
          logger.debug(`OTP-SYNC: Language context permanently set to '${pendingLanguage}'`);
      }
      if (pendingFontSize) {
  await setTextSize(pendingFontSize as TextSizeType);
  logger.debug(`OTP-SYNC: Font size context permanently set to '${pendingFontSize}'`);
      }
    },
    [setLanguage, setTextSize]
  );

  const cleanupPendingSettings = useCallback(
    async (pendingLanguage: string | null, pendingFontSize: string | null) => {
  const cleanupTasks = [];
      if (pendingLanguage) {
        cleanupTasks.push(SecureStore.deleteItemAsync(SECURE_STORE_KEYS.pendingLanguage));
      }
      if (pendingFontSize) {
        cleanupTasks.push(SecureStore.deleteItemAsync(SECURE_STORE_KEYS.pendingFontSize));
      }
      await Promise.all(cleanupTasks);
  logger.debug('OTP-SYNC: Cleaned up all pending keys.');
    },
    []
  );

  const syncPendingSettingsToAPI = useCallback(
    async (token: string) => {
      try {
  logger.debug('OTP-SYNC: Starting post-login settings sync...');

        const { pendingLanguage, pendingFontSize } = await getPendingSettings();

  logger.debug(`OTP-SYNC: Found pending language: '${pendingLanguage}'`);
  logger.debug(`OTP-SYNC: Found pending font size: '${pendingFontSize}'`);

        if ((!pendingLanguage && !pendingFontSize) || !token) {
          logger.debug('OTP-SYNC: No pending settings found to sync.');
          return;
        }

        const payload = buildSettingsPayload(pendingLanguage, pendingFontSize);
  logger.debug('OTP-SYNC: Sending combined payload to API:', payload);

        await syncSettingsToAPI(token, payload);
  logger.debug('OTP-SYNC: Settings successfully synced to API.');

        await updateContextSettings(pendingLanguage, pendingFontSize);
        await cleanupPendingSettings(pendingLanguage, pendingFontSize);
        } catch (error) {
        logger.error('OTP-SYNC: Error during settings sync:', error);
      }
    },
    [
      getPendingSettings,
      buildSettingsPayload,
      syncSettingsToAPI,
      updateContextSettings,
      cleanupPendingSettings,
    ]
  );

  const validateOTP = useCallback((code: string): ErrorType => {
    if (code.length === 0) {
      return 'empty_otp';
    }
    if (code.length < OTP_LENGTH) {
      return 'incomplete_otp';
    }
    if (!isValidOTPCode(code)) {
      return 'invalid_otp';
    }
    return null;
  }, []);

  const handleSubmit = useCallback(() => {
    if (isVerifying) return;

    const code = otp.join('');
    const validationError = validateOTP(code);

    if (validationError) {
      setErrorType(validationError);
      clearOtpAndFocusFirst();
      return;
    }

    const data: OTPVerificationPayload = {
      phone_number: phone,
      otp_code: code,
    };

  logger.debug('OTP Verification Params:', data);

    mutate(data, {
      onSuccess: async (res) => {
        try {
          logger.debug('OTP verification successful:', res);
          setErrorType(null);

          await saveUserDataToSecureStore(res);
          await syncPendingSettingsToAPI(res.access_token);

          router.replace('/(app)');
        } catch (error) {
          logger.error('Error in post-login process:', error);
          Alert.alert(t('error'), t('failed_login'));
        }
      },
        onError: (error: any) => {
        logger.error('OTP Mutation Error:', error);
        setErrorType('wrong_otp');
        clearOtpAndFocusFirst();
      },
    });
  }, [
    isVerifying,
    otp,
    phone,
    validateOTP,
    clearOtpAndFocusFirst,
    mutate,
    saveUserDataToSecureStore,
    syncPendingSettingsToAPI,
    router,
    t,
  ]);

  const handleChange = useCallback(
    (text: string, index: number) => {
      clearError();

      if (isValidOTPDigit(text)) {
        const newOtp = [...otp];
        newOtp[index] = text;
        setOtp(newOtp);

        if (index < otp.length - 1) {
          inputRefs.current[index + 1]?.focus();
        } else {
          Keyboard.dismiss();
        }
      }
    },
    [otp, clearError]
  );

  const handleKeyPress = useCallback(
    (e: NativeSyntheticEvent<TextInputKeyPressEventData>, index: number) => {
      if (e.nativeEvent.key === 'Backspace') {
        clearError();

        const newOtp = [...otp];
        if (otp[index]) {
          newOtp[index] = '';
          setOtp(newOtp);
        } else if (index > 0) {
          inputRefs.current[index - 1]?.focus();
        }
      }
    },
    [otp, clearError]
  );

  const handleResendOtp = useCallback(() => {
    if (isResending) return;

    setErrorType(null);
    setOtp(Array(OTP_LENGTH).fill(''));

    resendOtp(
      { phoneNumber: phone },
      {
        onSuccess: () => {
          inputRefs.current[0]?.focus();
        },
        onError: () => {
          logger.error('Failed to resend OTP');
        },
      }
    );
  }, [isResending, phone, resendOtp]);

  const handleBackPress = useCallback(() => {
    router.back();
  }, [router]);

  const dynamicStyles = useMemo(
    () =>
      StyleSheet.create({
        titleText: {
          ...fontSizes.largeTitle,
          fontWeight: '600',
          color: COLORS.primary,
          marginBottom: 4,
          textAlign: 'center',
          lineHeight: Math.round(fontSizes.largeTitle.fontSize * LINE_HEIGHT_MULTIPLIER),
        },
        subtitleText: {
          ...fontSizes.body,
          color: COLORS.text,
          textAlign: 'center',
          marginBottom: 32,
          fontWeight: '400',
        },
        otpInput: {
          width: OTP_INPUT_SIZE,
          height: OTP_INPUT_SIZE,
          borderWidth: 1,
          borderColor: errorType ? COLORS.error : COLORS.textPrimary,
          borderRadius: 8,
          textAlign: 'center',
          paddingTop: 0,
          paddingBottom: 0,
          paddingLeft: 0,
          paddingRight: 0,
          textAlignVertical: 'center',
          ...fontSizes.title,
          color: COLORS.textPrimary,
        },
        errorText: {
          ...fontSizes.error,
          color: COLORS.error,
          textAlign: 'center',
          fontWeight: '400',
          paddingTop: 10,
        },
        verifyButtonText: {
          ...fontSizes.subtitle,
          color: COLORS.white,
          fontWeight: '700',
        },
        resendText: {
          ...fontSizes.body,
          textAlign: 'center',
          color: COLORS.text,
          fontWeight: '300',
        },
        resendLink: {
          color: COLORS.primary,
          fontWeight: '500',
        },
      }),
    [fontSizes, errorType]
  );

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={handleBackPress}>
        <Ionicons name="chevron-back-outline" size={28} color={COLORS.textDark} />
      </TouchableOpacity>

      <View style={styles.content}>
        <Image source={require('../assets/images/otp-icon.png')} style={styles.securityIconImage} />
        <ThemedText type="title" style={dynamicStyles.titleText}>
          {t('enter_otp')}
        </ThemedText>
        <ThemedText type="subtitle" style={dynamicStyles.subtitleText}>
          {t('verification_code_sent')} {phone}
        </ThemedText>

        <View style={styles.otpContainer}>
          {otp.map((digit, index) => (
            <TextInput
              key={index}
              ref={(ref) => (inputRefs.current[index] = ref)}
              style={dynamicStyles.otpInput}
              keyboardType="numeric"
              maxLength={1}
              value={digit}
              onChangeText={(text) => handleChange(text, index)}
              onKeyPress={(e) => handleKeyPress(e, index)}
              autoFocus={index === 0}
            />
          ))}
        </View>

        {errorType && (
          <View style={styles.errorContainer}>
            <ThemedText style={dynamicStyles.errorText}>{t(errorType)}</ThemedText>
          </View>
        )}

        <TouchableOpacity
          style={styles.verifyButton}
          onPress={handleSubmit}
          disabled={isVerifying}
        >
          {isVerifying ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <ThemedText style={dynamicStyles.verifyButtonText}>{t('verify')}</ThemedText>
          )}
        </TouchableOpacity>

        <View style={styles.resendContainer}>
          <ThemedText style={dynamicStyles.resendText}>
            {t('did_not_receive_otp')}{' '}
            <ThemedText style={dynamicStyles.resendLink} onPress={handleResendOtp}>
              {isResending ? t('resending') : t('resend_otp')}
            </ThemedText>
          </ThemedText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  backButton: {
    width: 24,
    height: 24,
    left: 24,
    top: 24,
    paddingTop: -40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 130,
  },
  securityIconImage: {
    width: ICON_SIZE.width,
    height: ICON_SIZE.height,
    borderRadius: ICON_SIZE.borderRadius,
    marginBottom: 15,
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: 30,
  },
  errorContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    marginTop: -25,
    marginBottom: 30,
  },
  verifyButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 32,
    width: '100%',
    height: 60,
  },
  resendContainer: {
    alignItems: 'center',
    marginTop: -15,
  },
});