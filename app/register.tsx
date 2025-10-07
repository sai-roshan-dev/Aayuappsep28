import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  ActivityIndicator,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Keyboard,
  SafeAreaView,
  TextInputProps,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthMutation } from '../hooks/useAuthMutation';
import { Controller, useForm } from 'react-hook-form';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '@/context/LanguageContext';
import { useTextSize } from '@/context/TextSettingsContext';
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

// 🔧 PHONE INPUT FONT SIZE CONFIGURATION
// Placeholder: Fixed 12px for all text sizes (so long text fits)
// Input Value: Dynamic based on user's text size preference (for readability)
const PLACEHOLDER_FONT_SIZE = 12; // 🎯 Adjust this value if placeholder needs to be smaller/larger

// Input font sizes based on text size setting (uses fontSizes.body as base: 16px)
const getInputFontSize = (textSize: 'Small' | 'Medium' | 'Large') => {
  // Small: 14px, Medium: 16px, Large: 18px
  // 🎯 To adjust: change the base value (16) or multipliers below
  const baseSize = 16; // Base font size for Medium text setting
  const multipliers = { Small: 0.875, Medium: 1.0, Large: 1.125 };
  return Math.round(baseSize * multipliers[textSize]);
};

type FormData = {
  fullname: string;
  age: string;
  gender: string;
  phoneNumber: string;
};

const defaultValues: FormData = {
  fullname: '',
  age: '',
  gender: '',
  phoneNumber: '',
};

export default function RegisterScreen() {
  const { mutate, isPending } = useAuthMutation('register');
  const { t } = useLanguage();
  const { textSize } = useTextSize();
  const router = useRouter();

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

  const FIELDS: Array<{
    key: keyof FormData;
    prompt: string;
    placeholder?: string;
    keyboardType?: TextInputProps['keyboardType'];
    required?: boolean;
    type?: 'select';
    options?: string[];
    buttonText?: string;
  }> = [
    { key: 'fullname', prompt: t('register.prompt_fullname'), placeholder: t('register.placeholder_fullname'), keyboardType: 'default', required: true, buttonText: t('next') },
    { key: 'age', prompt: t('register.prompt_age'), placeholder: t('register.placeholder_age'), keyboardType: 'numeric', required: true, buttonText: t('next') },
    { key: 'gender', prompt: t('register.prompt_gender'), type: 'select', options: [t('male'), t('female'), t('prefer_not_to_say')], required: true, buttonText: t('next') },
    { key: 'phoneNumber', prompt: t('register.prompt_phone'), placeholder: t('register.placeholder_phone'), keyboardType: 'phone-pad', required: true, buttonText: t('register_button') },
  ];

  const { control, handleSubmit, setValue, trigger, formState: { errors }, clearErrors } = useForm<FormData>({ 
    defaultValues,
    mode: 'onChange' // Enable real-time validation
  });

  const [step, setStep] = useState(0);
  const [country, setCountry] = useState<Country | null>({ cca2: 'IN', callingCode: '+91', flag: '🇮🇳' });
  const [countryCode, setCountryCode] = useState('+91');
  const [cca2, setCca2] = useState<string>('IN');
  const [showPicker, setShowPicker] = useState(false);
  const [accountExists, setAccountExists] = useState(false);

  // Get dynamic max length for current country
  const currentPhoneLength = PHONE_LENGTHS[cca2] || { min: 10, max: 15 };

  // Clear only errors when step changes, NOT form values (FIX: Bug #4)
  useEffect(() => {
    clearErrors();
    setAccountExists(false);
  }, [step, clearErrors]);

  // Get validation rules for each field (FIX: Bug #5 - Use react-hook-form for ALL fields)
  const getValidationRules = (fieldKey: keyof FormData) => {
    switch (fieldKey) {
      case 'fullname':
        return {
          required: t('field_required'),
          validate: (value: string) => {
            if (!value || value.trim() === '') {
              return t('field_required');
            }
            const nameRegex = /^[A-Za-z\s]+$/;
            if (!nameRegex.test(value)) {
              return t('invalid_name');
            }
            return true;
          }
        };
      
      case 'age':
        return {
          required: t('field_required'),
          validate: (value: string) => {
            if (!value || value.trim() === '') {
              return t('field_required');
            }
            const ageNum = Number(value);
            if (isNaN(ageNum) || ageNum < 1 || ageNum > 120) {
              return t('invalid_age');
            }
            return true;
          }
        };
      
      case 'gender':
        return {
          required: t('field_required'), // FIX: Bug #6 - Add validation for gender
          validate: (value: string) => {
            if (!value || value.trim() === '') {
              return t('field_required');
            }
            return true;
          }
        };
      
      case 'phoneNumber':
        return {
          required: t('phone_required'),
          validate: (value: string) => {
            if (!value || value.trim() === '') {
              return t('phone_required');
            }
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
        };
      
      default:
        return {};
    }
  };

  const onSubmit = async (formData: FormData) => {
    const fullPhone = `${countryCode}${formData.phoneNumber}`;
    setAccountExists(false);

    const registrationData = { ...formData, phoneNumber: fullPhone };

    mutate(registrationData, {
      onSuccess: () => {
        router.push({ pathname: '/otp', params: { phoneNumber: fullPhone } });
      },
      onError: (error: any) => {
        // FIX: Bug #1 - Correct API error detection
        const isAccountExists = 
          error.response?.data?.exists === true ||
          error.response?.data?.userExists === true ||
          error.response?.status === 409 ||
          // Check for phone_number array field (actual API format)
          (error.response?.data?.phone_number && 
           Array.isArray(error.response.data.phone_number) &&
           error.response.data.phone_number[0]?.toLowerCase().includes('already exists')) ||
          // Check for message field
          (error.response?.data?.message && 
           error.response.data.message.toLowerCase().includes('already exists')) ||
          (error.response?.data?.message && 
           error.response.data.message.toLowerCase().includes('user exists'));

        if (isAccountExists) {
          setAccountExists(true);
        }
        // FIX: Bug #2 - Don't show generic error, let accountExists handle it or show nothing
      },
    });
  };

  const handleNext = async () => {
    setAccountExists(false); // Clear account exists error on any action
    
    const field = FIELDS[step];
    const isValid = await trigger(field.key); // Validate current field

    if (!isValid) {
      return; // Stop if validation fails
    }

    const isLastStep = step === FIELDS.length - 1;
    if (isLastStep) {
      handleSubmit(onSubmit)(); // Submit form
    } else {
      setStep((prev) => Math.min(prev + 1, FIELDS.length - 1));
    }
  };

  const handleBack = () => {
    clearErrors();
    setAccountExists(false);
    if (step === 0) router.back();
    else setStep((prev) => prev - 1);
  };

  const field = FIELDS[step];
  const currentError = errors[field.key];

  const dynamicStyles = StyleSheet.create({
    promptText: { ...fontSizes.title, fontWeight: '600', color: '#111', textAlign: 'center', marginBottom: 50, marginTop: -80 },
    inputText: { 
      borderWidth: 1, 
      borderColor: currentError ? 'red' : '#6c63ff', 
      borderRadius: 12, 
      paddingVertical: 14, 
      paddingHorizontal: 18, 
      ...fontSizes.subtitle, 
      color: '#222', 
      marginBottom: 24, 
      backgroundColor: '#fff', 
      width: 320, 
      alignSelf: 'center' 
    },
    countryCodeText: { ...fontSizes.subtitle, color: 'black', fontWeight: '700', marginRight: 5 },
    phoneInput: { 
      flex: 1, 
      paddingVertical: 8, 
      paddingHorizontal: 0, 
      fontSize: getInputFontSize(textSize), // 🎯 Dynamic: 14px/16px/18px based on text size
      color: '#222', 
      backgroundColor: '#fff'
    },
    radioLabel: { ...fontSizes.subtitle, color: '#222', fontWeight: '400' },
    radioLabelSelected: { color: '#564CF3', fontWeight: '700' },
    buttonText: { ...fontSizes.subtitle, color: '#fff', fontWeight: '700' },
    errorText: { ...fontSizes.caption, color: 'red', marginTop: -10, lineHeight: 22, textAlign: 'left', width: 320, alignSelf: 'center' ,paddingLeft:10},
    accountExistsText: { ...fontSizes.caption, color: 'red', textAlign: 'left', marginBottom: 2, marginTop: -10, lineHeight: 24 ,paddingLeft:10},
    loginLink: { color: '#e53935', fontWeight: 'bold', textDecorationLine: 'underline', lineHeight: 24 },
  });

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <KeyboardAvoidingView
          style={styles.container}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
        >
          <View style={styles.progressContainer}>
            {FIELDS.map((_, idx) => (
              <View key={idx} style={[styles.progressDot, idx <= step ? styles.progressDotActive : null]} />
            ))}
          </View>

          <TouchableOpacity style={styles.backButton} onPress={handleBack}>
            <Ionicons name="chevron-back" size={30} color="#000" />
          </TouchableOpacity>

          {/* Background Overlay - Shows when country picker is open */}
          {showPicker && (
            <View style={styles.backgroundOverlay} />
          )}

          <View style={styles.centeredContent}>
            <Text style={dynamicStyles.promptText}>{field.prompt}</Text>

            {field.type === 'select' ? (
              <Controller
                control={control}
                name={field.key as 'gender'}
                rules={getValidationRules(field.key)}
                render={({ field: { onChange, value } }) => (
                  <View style={styles.radioGroup}>
                    {field.options?.map((option: string) => (
                      <TouchableOpacity
                        key={option}
                        style={styles.radioOption}
                        onPress={() => {
                          onChange(option);
                          setAccountExists(false);
                        }}
                      >
                        <View style={[styles.radioCircle, value === option && styles.radioCircleSelected]}>
                          {value === option && <View style={styles.radioDot} />}
                        </View>
                        <Text style={[dynamicStyles.radioLabel, value === option && dynamicStyles.radioLabelSelected]}>{option}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              />
            ) : field.key === 'phoneNumber' ? (
              <>
                <View style={[styles.phoneContainer, currentError && styles.inputError]}>
                  <TouchableOpacity
                    style={styles.countryCodeBox}
                    onPress={() => setShowPicker(true)}
                  >
                    <Text style={dynamicStyles.countryCodeText}>
                      {country ? country.callingCode : countryCode}
                    </Text>
                    <Ionicons name="chevron-down" size={16} color="black" style={{ marginLeft: 2 }} />
                  </TouchableOpacity>
                  
                  <View style={styles.inputWrapper}>
                    <Text style={styles.flagEmoji}>{country?.flag || '🇮🇳'}</Text>
                    <Controller
                      control={control}
                      name="phoneNumber"
                      rules={getValidationRules('phoneNumber')}
                      render={({ field: { onChange, value } }) => (
                        <TextInput
                          style={dynamicStyles.phoneInput}
                          placeholder={field.placeholder}
                          placeholderTextColor="#b3aefc"
                          keyboardType={field.keyboardType}
                          maxLength={currentPhoneLength.max}
                          onChangeText={(text) => {
                            setAccountExists(false);
                            onChange(text);
                          }}
                          value={value}
                        />
                      )}
                    />
                  </View>
                </View>
              </>
            ) : (
              <Controller
                control={control}
                name={field.key as 'fullname' | 'age'}
                rules={getValidationRules(field.key)}
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    style={dynamicStyles.inputText}
                    placeholder={field.placeholder}
                    placeholderTextColor="#b3aefc"
                    keyboardType={field.keyboardType}
                    onChangeText={(text) => {
                      setAccountExists(false);
                      onChange(text);
                    }}
                    value={value}
                  />
                )}
              />
            )}

            {/* FIX: Bug #2 - Single unified error display */}
            {currentError?.message && (
              <Text style={dynamicStyles.errorText}>{currentError.message}</Text>
            )}
            
            {accountExists && (
              <Text style={dynamicStyles.accountExistsText}>
                {t('account_already_exists')}. {t('continue_to')}{' '}
                <Text style={[dynamicStyles.accountExistsText, dynamicStyles.loginLink]} onPress={() => router.push('/login')}>
                  {t('login')}
                </Text>
                .
              </Text>
            )}
          </View>

          <View style={styles.bottomButtonContainer}>
            <TouchableOpacity
              style={[styles.button, isPending && styles.buttonDisabled]}
              onPress={handleNext}
              disabled={isPending}
            >
              {isPending ? <ActivityIndicator color="#fff" /> : <Text style={dynamicStyles.buttonText}>{field.buttonText}</Text>}
            </TouchableOpacity>
          </View>

          {/* Custom Country Picker Modal */}
          <CustomCountryPicker
            visible={showPicker}
            onClose={() => setShowPicker(false)}
            onSelect={(country) => {
              setCountryCode(country.callingCode);
              setCca2(country.cca2);
              setCountry(country);
              // FIX: Bug #3 - Revalidate phone number when country changes
              trigger('phoneNumber');
            }}
            selectedCountry={countryCode}
            paddingTop={350}
          />
        </KeyboardAvoidingView>
      </TouchableWithoutFeedback>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', justifyContent: 'center', paddingHorizontal: 24 },
  progressContainer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 40, marginBottom: 16 },
  progressDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#e0e0e0', marginHorizontal: 4 },
  progressDotActive: { backgroundColor: '#6c63ff' },
  backButton: { position: 'absolute', left: 24, top: 30, zIndex: 2 },
  backgroundOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    zIndex: 1,
  },
  phoneContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#6c63ff',
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 24,
    backgroundColor: '#fff',
    height: 56,
    width: 320,
    alignSelf: 'center',
  },
  inputError: {
    borderColor: 'red',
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
  inputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  flagEmoji: {
    fontSize: 24,
    marginRight: 8,
    marginTop: 0,
  },
  radioGroup: { width: 320, alignSelf: 'center', marginBottom: 24, marginLeft: 80 },
  radioOption: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  radioCircle: { 
    height: 24, 
    width: 24, 
    borderRadius: 12, 
    borderWidth: 2, 
    borderColor: '#222', 
    alignItems: 'center', 
    justifyContent: 'center', 
    backgroundColor: '#fff', 
    marginRight: 12 
  },
  radioCircleSelected: { 
    borderColor: '#564CF3',
    backgroundColor: '#564CF3'
  },
  radioDot: { 
    height: 10, 
    width: 10, 
    borderRadius: 5, 
    backgroundColor: '#fff'
  },
  bottomButtonContainer: { position: 'absolute', left: 0, right: 0, bottom: 32, paddingHorizontal: 24 },
  button: { backgroundColor: '#564CF3', paddingVertical: 20, borderRadius: 6, alignItems: 'center', width: '100%', shadowColor: '#564CF3', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 8 },
  buttonDisabled: { opacity: 0.7 },
  centeredContent: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24, paddingBottom: 100 },
});