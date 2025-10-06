import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Keyboard,
  Image,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../context/LanguageContext';
import { useTextSize, TextSizeType } from '../context/TextSettingsContext';
import { ThemedText } from '../components/ThemedText';
import { useOTPAuthMutation, useAuthMutation } from '../hooks/useAuthMutation';

export default function OtpScreen() {
  const [otp, setOtp] = useState<string[]>(['', '', '', '']);
  const inputRefs = useRef<Array<TextInput | null>>([]);
  const { phoneNumber } = useLocalSearchParams();
  const phone = Array.isArray(phoneNumber) ? phoneNumber[0] : phoneNumber;
  const router = useRouter();
  const { mutate, isPending: isVerifying } = useOTPAuthMutation('login');
  const { mutate: resendOtp, isPending: isResending } = useAuthMutation('login');
  const { t, setLanguage } = useLanguage();
  const { textSize, setTextSize } = useTextSize();

  const syncPendingSettingsToAPI = async (token: string) => {
    try {
      console.log('OTP-SYNC: Starting post-login settings sync...');
      
      const [pendingLanguage, pendingFontSize] = await Promise.all([
        SecureStore.getItemAsync('pending_language_selection'),
        SecureStore.getItemAsync('pending_font_size')
      ]);

      console.log(`OTP-SYNC: Found pending language: '${pendingLanguage}'`);
      console.log(`OTP-SYNC: Found pending font size: '${pendingFontSize}'`);

      if ((!pendingLanguage && !pendingFontSize) || !token) {
        console.log('OTP-SYNC: No pending settings found to sync.');
        return;
      }

      const payload: { language?: string; font_size?: string } = {};

      if (pendingLanguage) {
        payload.language = pendingLanguage === 'English' ? 'en' : 'hi';
      }
      if (pendingFontSize) {
        payload.font_size = pendingFontSize.toLowerCase();
      }
      
      console.log('OTP-SYNC: Sending combined payload to API:', payload);

      const response = await fetch('https://bot.swarnaayu.com/user/settings/', {
        method: 'POST',
        headers: { 'Authorization': `Token ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        console.log('OTP-SYNC: Settings successfully synced to API.');

        if (pendingLanguage) {
          await setLanguage(pendingLanguage as 'English' | 'Hindi');
          console.log(`OTP-SYNC: Language context permanently set to '${pendingLanguage}'`);
        }
        if (pendingFontSize) {
          await setTextSize(pendingFontSize as TextSizeType);
          console.log(`OTP-SYNC: Font size context permanently set to '${pendingFontSize}'`);
        }

        const cleanupTasks = [];
        if (pendingLanguage) cleanupTasks.push(SecureStore.deleteItemAsync('pending_language_selection'));
        if (pendingFontSize) cleanupTasks.push(SecureStore.deleteItemAsync('pending_font_size'));
        await Promise.all(cleanupTasks);
        console.log('OTP-SYNC: Cleaned up all pending keys.');

      } else {
        const errorData = await response.text();
        console.error('OTP-SYNC: API sync failed:', errorData);
      }
    } catch (error) {
      console.error('OTP-SYNC: Error during settings sync:', error);
    }
  };

  const handleSubmit = () => {
    if (isVerifying) return;
    const code = otp.join('');
    const data = { phone_number: phone, otp_code: code };

    console.log('OTP Verification Params:', data);

    mutate(data, {
      onSuccess: async (res) => {
        try {
          console.log('OTP verification successful:', res);
          await Promise.all([
            SecureStore.setItemAsync('token', res.access_token),
            SecureStore.setItemAsync('phone_number', res.user.phone_number),
            SecureStore.setItemAsync('name', res.user.full_name),
            SecureStore.setItemAsync('isLoggedIn', 'true'),
          ]);
          
          await syncPendingSettingsToAPI(res.access_token);
          
          router.replace('/(app)');
        } catch (error) {
          console.error('Error in post-login process:', error);
          Alert.alert(t('error'), t('failed_login'));
        }
      },
      onError: (error: any) => {
        console.error('OTP Mutation Error:', error);
        Alert.alert(t('error'), error.response?.data?.message || t('invalid_otp'));
      },
    });
  };

  const fontSizes = useMemo(() => {
    // No fallback needed as the context now guarantees a non-null value
    const multipliers = { Small: 0.875, Medium: 1.0, Large: 1.125 };
    const multiplier = multipliers[textSize];
    return {
      largeTitle: { fontSize: Math.round(28 * multiplier) },
      title: { fontSize: Math.round(24 * multiplier) },
      subtitle: { fontSize: Math.round(18 * multiplier) },
      body: { fontSize: Math.round(16 * multiplier) },
    };
  }, [textSize]);

  const handleChange = (text: string, index: number) => {
    if (/^\d$/.test(text)) {
      const newOtp = [...otp];
      newOtp[index] = text;
      setOtp(newOtp);
      if (index < otp.length - 1) {
        inputRefs.current[index + 1]?.focus();
      } else {
        Keyboard.dismiss();
      }
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace') {
      const newOtp = [...otp];
      if (otp[index]) {
        newOtp[index] = '';
        setOtp(newOtp);
      } else if (index > 0) {
        inputRefs.current[index - 1]?.focus();
      }
    }
  };
  
  const handleResendOtp = () => {
    if (isResending) return;
    resendOtp({ phoneNumber: phone }, {
      onSuccess: () => Alert.alert(t('otp_resent'), t('new_otp_sent')),
      onError: () => Alert.alert(t('error'), t('failed_resend_otp')),
    });
  };

  const dynamicStyles = StyleSheet.create({
    titleText: { ...fontSizes.largeTitle, fontWeight: '700', color: '#6c63ff', marginBottom: 16, textAlign: 'center' ,lineHeight: Math.round(fontSizes.largeTitle.fontSize * 1.3)},
    subtitleText: { ...fontSizes.body, color: '#333333', textAlign: 'center', marginBottom: 40 },
    otpInput: { 
      width: 60, 
      height: 60, 
      borderWidth: 1, 
      borderColor: '#000000', 
      borderRadius: 8, 
      textAlign: 'center', 
      ...fontSizes.title, 
      color: '#000000',
    },
    verifyButtonText: { ...fontSizes.subtitle, color: '#ffffff', fontWeight: '700' },
    resendText: { ...fontSizes.body, textAlign: 'center', color: '#333333' },
    resendLink: { color: '#6c63ff', fontWeight: '600' },
  });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <Ionicons name="chevron-back-outline" size={28} color="#222" />
         </TouchableOpacity>
      </View>
      <View style={styles.content}>
        <Image source={require('../assets/images/otp-icon.png')} style={styles.securityIconImage} />
        <ThemedText type="title" style={dynamicStyles.titleText}>{t('enter_otp')}</ThemedText>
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
        <TouchableOpacity
          style={[styles.verifyButton, (isVerifying || otp.join('').length < 4) && styles.verifyButtonDisabled]}
          disabled={isVerifying || otp.join('').length < 4}
          onPress={handleSubmit}
        >
          {isVerifying ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <ThemedText style={dynamicStyles.verifyButtonText}>{t('verify')}</ThemedText>
          )}
        </TouchableOpacity>
        <View style={styles.resendContainer}>
          <ThemedText style={dynamicStyles.resendText}>
            {t('did_not_receive_otp')}{' '}
            <ThemedText
              style={dynamicStyles.resendLink}
              onPress={handleResendOtp}
            >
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
    backgroundColor: '#ffffff' 
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  backButton: {
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 40,
  },
  securityIconImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginBottom: 32,
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 40,
    width: '100%',
  },
  verifyButton: {
    backgroundColor: '#6c63ff',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 32,
    width: '100%',
    height: 60,
  },
  verifyButtonDisabled: {
    backgroundColor: '#cccccc',
  },
  resendContainer: {
    alignItems: 'center',
  },
});

