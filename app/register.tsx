import React, { useState, useEffect, useMemo, useCallback } from 'react';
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
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthMutation } from '../hooks/useAuthMutation';
import { Controller, useForm } from 'react-hook-form';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '@/context/LanguageContext';
import { useTextSize } from '@/context/TextSettingsContext';
import CustomCountryPicker from '@/components/CustomCountryPicker';
import Animated from 'react-native-reanimated';

type Country = { 
  cca2: string; 
  callingCode: string; 
  flag: string;
};

type FormData = {
  fullname: string;
  age: string;
  gender: string;
  phoneNumber: string;
};

type PhoneLengthConfig = {
  min: number;
  max: number;
};

type FieldConfig = {
  key: keyof FormData;
  prompt: string;
  placeholder?: string;
  keyboardType?: TextInputProps['keyboardType'];
  required?: boolean;
  type?: 'select';
  options?: string[];
  buttonText?: string;
  optional?: boolean;
};

type FontSizes = {
  largeTitle: { fontSize: number; lineHeight: number };
  title: { fontSize: number; lineHeight: number };
  subtitle: { fontSize: number; lineHeight: number };
  body: { fontSize: number; lineHeight: number };
  caption: { fontSize: number; lineHeight: number };
  small: { fontSize: number; lineHeight: number };
};

const PHONE_LENGTHS: Record<string, PhoneLengthConfig> = {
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
} as const;

const DEFAULT_PHONE_LENGTH: PhoneLengthConfig = { min: 10, max: 15 };

const DEFAULT_COUNTRY: Country = { 
  cca2: 'IN', 
  callingCode: '+91', 
  flag: '🇮🇳' 
};

const DEFAULT_FORM_VALUES: FormData = {
  fullname: '',
  age: '',
  gender: '',
  phoneNumber: '',
};

const FONT_SIZE_MULTIPLIERS = {
  Small: 0.875,
  Medium: 1.0,
  Large: 1.125,
} as const;

const BASE_FONT_SIZES = {
  largeTitle: 28,
  title: 26,
  subtitle: 18,
  body: 16,
  caption: 14,
  small: 12,
  input: 16,
} as const;

const LINE_HEIGHT_MULTIPLIERS = {
  largeTitle: 1.25,
  title: 1.33,
  subtitle: 1.33,
  body: 1.375,
  caption: 1.25,
  small: 1.25,
} as const;

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const DYNAMIC_PICKER_PADDING = SCREEN_HEIGHT * 0.40;

const calculateFontSizes = (textSize: 'Small' | 'Medium' | 'Large'): FontSizes => {
  const multiplier = FONT_SIZE_MULTIPLIERS[textSize];
  
  return {
    largeTitle: {
      fontSize: Math.round(BASE_FONT_SIZES.largeTitle * multiplier),
      lineHeight: Math.round(BASE_FONT_SIZES.largeTitle * multiplier * LINE_HEIGHT_MULTIPLIERS.largeTitle),
    },
    title: {
      fontSize: Math.round(BASE_FONT_SIZES.title * multiplier),
      lineHeight: Math.round(BASE_FONT_SIZES.title * multiplier * LINE_HEIGHT_MULTIPLIERS.title),
    },
    subtitle: {
      fontSize: Math.round(BASE_FONT_SIZES.subtitle * multiplier),
      lineHeight: Math.round(BASE_FONT_SIZES.subtitle * multiplier * LINE_HEIGHT_MULTIPLIERS.subtitle),
    },
    body: {
      fontSize: Math.round(BASE_FONT_SIZES.body * multiplier),
      lineHeight: Math.round(BASE_FONT_SIZES.body * multiplier * LINE_HEIGHT_MULTIPLIERS.body),
    },
    caption: {
      fontSize: Math.round(BASE_FONT_SIZES.caption * multiplier),
      lineHeight: Math.round(BASE_FONT_SIZES.caption * multiplier * LINE_HEIGHT_MULTIPLIERS.caption),
    },
    small: {
      fontSize: Math.round(BASE_FONT_SIZES.small * multiplier),
      lineHeight: Math.round(BASE_FONT_SIZES.small * multiplier * LINE_HEIGHT_MULTIPLIERS.small),
    },
  };
};

const getInputFontSize = (textSize: 'Small' | 'Medium' | 'Large'): number => {
  return Math.round(BASE_FONT_SIZES.input * FONT_SIZE_MULTIPLIERS[textSize]);
};

const isAccountExistsError = (error: any): boolean => {
  return (
    error.response?.data?.exists === true ||
    error.response?.data?.userExists === true ||
    error.response?.status === 409 ||
    (error.response?.data?.phone_number &&
      Array.isArray(error.response.data.phone_number) &&
      error.response.data.phone_number[0]?.toLowerCase().includes('already exists')) ||
    (error.response?.data?.message &&
      error.response.data.message.toLowerCase().includes('already exists')) ||
    (error.response?.data?.message &&
      error.response.data.message.toLowerCase().includes('user exists'))
  );
};

export default function RegisterScreen() {
  const { mutate, isPending } = useAuthMutation('register');
  const { t } = useLanguage();
  const { textSize } = useTextSize();
  const router = useRouter();

  const [step, setStep] = useState(0);
  const [country, setCountry] = useState<Country>(DEFAULT_COUNTRY);
  const [countryCode, setCountryCode] = useState(DEFAULT_COUNTRY.callingCode);
  const [cca2, setCca2] = useState<string>(DEFAULT_COUNTRY.cca2);
  const [showPicker, setShowPicker] = useState(false);
  const [accountExists, setAccountExists] = useState(false);

  const fontSizes = useMemo(() => calculateFontSizes(textSize), [textSize]);

  const FIELDS: FieldConfig[] = useMemo(
    () => [
      {
        key: 'fullname',
        prompt: t('register.prompt_fullname'),
        placeholder: t('register.placeholder_fullname'),
        keyboardType: 'default',
        required: true,
        buttonText: t('next'),
      },
      {
        key: 'age',
        prompt: t('register.prompt_age'),
        placeholder: t('register.placeholder_age'),
        keyboardType: 'numeric',
        required: false,
        optional: true,
        buttonText: t('next'),
      },
      {
        key: 'gender',
        prompt: t('register.prompt_gender'),
        type: 'select',
        options: [t('male'), t('female'), t('prefer_not_to_say')],
        required: true,
        buttonText: t('next'),
      },
      {
        key: 'phoneNumber',
        prompt: t('register.prompt_phone'),
        placeholder: t('register.placeholder_phone'),
        keyboardType: 'phone-pad',
        required: true,
        buttonText: t('register_button'),
      },
    ],
    [t]
  );

  const {
    control,
    handleSubmit,
    trigger,
    formState: { errors },
    clearErrors,
  } = useForm<FormData>({
    defaultValues: DEFAULT_FORM_VALUES,
    mode: 'onChange',
  });

  const currentPhoneLength = useMemo(
    () => PHONE_LENGTHS[cca2] || DEFAULT_PHONE_LENGTH,
    [cca2]
  );

  const getValidationRules = useCallback(
    (fieldKey: keyof FormData) => {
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
            },
          };

        case 'age':
          return {
            validate: (value: string) => {
              if (!value || value.trim() === '') {
                return true;
              }
              const ageNum = Number(value);
              if (isNaN(ageNum) || ageNum < 1 || ageNum > 120) {
                return t('invalid_age');
              }
              return true;
            },
          };

        case 'gender':
          return {
            required: t('field_required'),
            validate: (value: string) => {
              if (!value || value.trim() === '') {
                return t('field_required');
              }
              return true;
            },
          };

        case 'phoneNumber':
          return {
            required: t('phone_required'),
            validate: (value: string) => {
              if (!value || value.trim() === '') {
                return t('phone_required');
              }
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
          };

        default:
          return {};
      }
    },
    [t, cca2]
  );

  useEffect(() => {
    clearErrors();
    setAccountExists(false);
  }, [step, clearErrors]);

  const onSubmit = useCallback(
    async (formData: FormData) => {
      const fullPhone = `${countryCode}${formData.phoneNumber}`;
      setAccountExists(false);

      const registrationData = { ...formData, phoneNumber: fullPhone };

      mutate(registrationData, {
        onSuccess: () => {
          router.push({ pathname: '/otp', params: { phoneNumber: fullPhone } });
        },
        onError: (error: any) => {
          if (isAccountExistsError(error)) {
            setAccountExists(true);
          }
        },
      });
    },
    [countryCode, mutate, router]
  );

  const handleNext = useCallback(async () => {
    setAccountExists(false);

    const field = FIELDS[step];
    const isValid = await trigger(field.key);

    if (!isValid) {
      return;
    }

    const isLastStep = step === FIELDS.length - 1;
    if (isLastStep) {
      handleSubmit(onSubmit)();
    } else {
      setStep((prev) => Math.min(prev + 1, FIELDS.length - 1));
    }
  }, [step, FIELDS, trigger, handleSubmit, onSubmit]);

  const handleBack = useCallback(() => {
    clearErrors();
    setAccountExists(false);
    if (step === 0) {
      router.back();
    } else {
      setStep((prev) => prev - 1);
    }
  }, [step, clearErrors, router]);

  const handleCountrySelect = useCallback(
    (selectedCountry: Country) => {
      setCountryCode(selectedCountry.callingCode);
      setCca2(selectedCountry.cca2);
      setCountry(selectedCountry);
      trigger('phoneNumber');
    },
    [trigger]
  );

  const handleInputChange = useCallback(
    (onChange: (text: string) => void) => (text: string) => {
      setAccountExists(false);
      onChange(text);
    },
    []
  );

  const handleGenderChange = useCallback(
    (onChange: (value: string) => void, option: string) => {
      onChange(option);
      setAccountExists(false);
    },
    []
  );

  const handleLoginPress = useCallback(() => {
    router.push('/login');
  }, [router]);

  const field = FIELDS[step];
  const currentError = errors[field.key];

  const dynamicStyles = useMemo(
    () =>
      StyleSheet.create({
        promptText: {
          ...fontSizes.title,
          fontWeight: '600',
          color: '#111',
          textAlign: 'center',
          marginBottom: 30,
          marginTop: -120,
        },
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
          alignSelf: 'center',
        },
        countryCodeText: {
          ...fontSizes.subtitle,
          color: 'black',
          fontWeight: '700',
          marginRight: 4,
        },
        phoneInput: {
          flex: 1,
          paddingVertical: 8,
          paddingHorizontal: 0,
          fontSize: getInputFontSize(textSize),
          color: '#222',
          backgroundColor: '#fff',
        },
        radioLabel: {
          ...fontSizes.subtitle,
          color: '#222',
          fontWeight: '400',
        },
        radioLabelSelected: {
          color: '#564CF3',
          fontWeight: '700',
        },
        buttonText: {
          ...fontSizes.subtitle,
          color: '#fff',
          fontWeight: '700',
        },
        errorText: {
          ...fontSizes.caption,
          color: 'red',
          marginTop: -10,
          lineHeight: 22,
          textAlign: 'left',
          width: 320,
          alignSelf: 'center',
          paddingLeft: 10,
        },
        accountExistsText: {
          ...fontSizes.caption,
          color: 'red',
          textAlign: 'left',
          marginBottom: 2,
          marginTop: -10,
          lineHeight: 24,
          width: 320,
          alignSelf: 'center',
          paddingLeft: 10,
        },
        loginLink: {
          color: '#e53935',
          fontWeight: 'bold',
          textDecorationLine: 'underline',
          lineHeight: 24,
        },
        optionalText: {
          ...fontSizes.body,
          color: '#6c63ff',
          marginBottom: 8,
          width: 320,
          alignSelf: 'center',
          textAlign: 'left',
          paddingLeft: 5,
        },
      }),
    [fontSizes, currentError, textSize]
  );

  const renderGenderSelect = useCallback(
    (onChange: (value: string) => void, value: string) => (
      <View style={styles.radioGroup}>
        {field.options?.map((option: string) => (
          <TouchableOpacity
            key={option}
            style={styles.radioOption}
            onPress={() => handleGenderChange(onChange, option)}
          >
            <View style={[styles.radioCircle, value === option && styles.radioCircleSelected]}>
              {value === option && <View style={styles.radioDot} />}
            </View>
            <Text style={[dynamicStyles.radioLabel, value === option && dynamicStyles.radioLabelSelected]}>
              {option}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    ),
    [field.options, dynamicStyles, handleGenderChange]
  );

  const renderPhoneInput = useCallback(
    (onChange: (text: string) => void, value: string) => (
      <View style={[styles.phoneContainer, currentError && styles.inputError]}>
        <TouchableOpacity style={styles.countryCodeBox} onPress={() => setShowPicker(true)}>
          <Text style={dynamicStyles.countryCodeText}>{country.callingCode}</Text>
          <Ionicons name="chevron-down" size={20} color="black" style={styles.chevronIcon} />
        </TouchableOpacity>

        <View style={styles.inputWrapper}>
          <Text style={styles.flagEmoji}>{country.flag}</Text>
          <TextInput
            style={dynamicStyles.phoneInput}
            placeholder={field.placeholder}
            placeholderTextColor="rgba(179, 174, 252, 0.4)"
            keyboardType={field.keyboardType}
            maxLength={currentPhoneLength.max}
            onChangeText={handleInputChange(onChange)}
            value={value}
          />
        </View>
      </View>
    ),
    [
      currentError,
      country,
      dynamicStyles,
      field.placeholder,
      field.keyboardType,
      currentPhoneLength.max,
      handleInputChange,
    ]
  );

  const renderTextInput = useCallback(
    (onChange: (text: string) => void, value: string) => (
      <>
        {field.optional && <Text style={dynamicStyles.optionalText}>{t('optional')}</Text>}
        <TextInput
          style={dynamicStyles.inputText}
          placeholder={field.placeholder}
          placeholderTextColor="rgba(179, 174, 252, 0.4)"
          keyboardType={field.keyboardType}
          onChangeText={handleInputChange(onChange)}
          value={value}
        />
      </>
    ),
    [field.optional, field.placeholder, field.keyboardType, dynamicStyles, t, handleInputChange]
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <KeyboardAvoidingView
          style={styles.container}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
        >
          <View style={styles.progressContainer} />

          <TouchableOpacity style={styles.backButton} onPress={handleBack}>
            <Ionicons name="chevron-back" size={30} color="#000" />
          </TouchableOpacity>

          {showPicker && <View style={styles.backgroundOverlay} />}

          <View style={styles.centeredContent}>
            <Text style={dynamicStyles.promptText}>{field.prompt}</Text>

            {field.type === 'select' ? (
              <Controller
                control={control}
                name={field.key as 'gender'}
                rules={getValidationRules(field.key)}
                render={({ field: { onChange, value } }) => renderGenderSelect(onChange, value)}
              />
            ) : field.key === 'phoneNumber' ? (
              <Controller
                control={control}
                name="phoneNumber"
                rules={getValidationRules('phoneNumber')}
                render={({ field: { onChange, value } }) => renderPhoneInput(onChange, value)}
              />
            ) : (
              <Controller
                control={control}
                name={field.key as 'fullname' | 'age'}
                rules={getValidationRules(field.key)}
                render={({ field: { onChange, value } }) => renderTextInput(onChange, value)}
              />
            )}

            {currentError?.message && (
              <Text style={dynamicStyles.errorText}>{currentError.message}</Text>
            )}

            {accountExists && (
              <Text style={dynamicStyles.accountExistsText}>
                {t('account_already_exists')}. {t('continue_to')}{' '}
                <Text
                  style={[dynamicStyles.accountExistsText, dynamicStyles.loginLink]}
                  onPress={handleLoginPress}
                >
                  {t('login')}
                </Text>
                .
              </Text>
            )}
          </View>

          <View style={styles.bottomButtonContainer}>
            <Animated.View>
              <TouchableOpacity
                style={[styles.button, isPending && styles.buttonDisabled]}
                onPress={handleNext}
                disabled={isPending}
              >
                {isPending ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={dynamicStyles.buttonText}>{field.buttonText}</Text>
                )}
              </TouchableOpacity>
            </Animated.View>
          </View>

          <CustomCountryPicker
            visible={showPicker}
            onClose={() => setShowPicker(false)}
            onSelect={handleCountrySelect}
            selectedCountry={countryCode}
            paddingTop={DYNAMIC_PICKER_PADDING}
          />
        </KeyboardAvoidingView>
      </TouchableWithoutFeedback>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: '#fff',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 40,
    marginBottom: 16,
  },
  backButton: {
    position: 'absolute',
    left: 24,
    top: 30,
    zIndex: 2,
  },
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
    paddingHorizontal: 12,
    height: '100%',
    backgroundColor: 'rgba(108, 99, 255, 0.1)',
  },
  chevronIcon: {
    marginLeft: -4,
    marginTop: 2,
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
  radioGroup: {
    width: 320,
    alignSelf: 'center',
    marginBottom: 24,
    marginLeft: 80,
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
  },
  radioCircle: {
    height: 24,
    width: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#222',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    marginRight: 12,
  },
  radioCircleSelected: {
    borderColor: '#564CF3',
    backgroundColor: '#564CF3',
  },
  radioDot: {
    height: 10,
    width: 10,
    borderRadius: 5,
    backgroundColor: '#fff',
  },
  bottomButtonContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 32,
    paddingHorizontal: 24,
  },
  button: {
    backgroundColor: '#564CF3',
    paddingVertical: 20,
    borderRadius: 6,
    alignItems: 'center',
    width: '100%',
    shadowColor: '#564CF3',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  centeredContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 100,
  },
});