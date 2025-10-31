import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { LinearGradient, type LinearGradientPoint } from 'expo-linear-gradient';
import * as Animatable from 'react-native-animatable';
import { type TextSizeType } from '@/context/TextSettingsContext';
import MicGradientIcon from './ui/MicIcon';

// ============================================================================
// Types
// ============================================================================

type VoiceStatus = 'idle' | 'listening' | 'mic-off' | 'connecting' | 'speaking';
type DeviceSize = 'small' | 'medium' | 'large';
type Language = 'English' | 'Hindi' | 'hi' | string;

interface VoiceBubbleProps {
  status: VoiceStatus;
  language?: Language;
  microphonePermission?: boolean;
  textSize?: TextSizeType;
  getFontSize?: () => number;
}

interface DynamicSizes {
  bubbleWrapperSize: number;
  bubbleSize: number;
  bubbleRadius: number;
  wrapperRadius: number;
  contentSize: number;
  pulseRing1: number;
  pulseRing2: number;
  pulseRing3: number;
  fontSize: number;
  micSize: number;
  micRadius: number;
  paddingTop: number;
  marginTop: number;
  shadowRadius: number;
  textShadowRadius: number;
}

interface PulseRingProps {
  sizes: DynamicSizes;
  shouldAnimate: boolean;
}

interface OuterRingProps {
  size: number;
  delay?: number;
}

// ============================================================================
// Constants
// ============================================================================

const COLORS = {
  GRADIENT: ['#4F46E5', '#6C63FF', 'rgba(79,70,229,0.2)'] as const,
  BUBBLE_BACKGROUND: 'rgba(79,70,229,0.2)',
  BUBBLE_SHADOW: '#4F46E5',
  TEXT: '#ffffff',
  TEXT_SHADOW: '#4F46E5AA',
  PULSE_RING: '#d2ebff',
  PULSE_RING_SHADOW: '#000',
  PLACEHOLDER_MIC: '#6C63FF',
} as const;

const TEXT_SIZE_MULTIPLIERS: Record<TextSizeType, number> = {
  Small: 0.875,
  Medium: 1.0,
  Large: 1.125,
} as const;

const DEVICE_SIZE_MULTIPLIERS: Record<DeviceSize, number> = {
  small: 0.9,
  medium: 1.0,
  large: 1.1,
} as const;

const SCREEN_SIZE_BREAKPOINTS = {
  SMALL_MAX: 375,
  LARGE_MIN: 414,
} as const;

const BASE_SIZES = {
  BUBBLE_WRAPPER: 300,
  BUBBLE: 190,
  BUBBLE_RADIUS: 95,
  WRAPPER_RADIUS: 150,
  CONTENT: 190,
  PULSE_RING_1: 110,
  PULSE_RING_2: 140,
  PULSE_RING_3: 170,
  FONT_SIZE: 20,
  MIC: 64,
  MIC_RADIUS: 32,
  PADDING_TOP: 30,
  BASE_MARGIN_TOP: 97,
  SHADOW_RADIUS: 24,
  TEXT_SHADOW_RADIUS: 8,
} as const;

const MARGIN_TOP_CONFIG = {
  MIN_MULTIPLIER: 0.7,
  BASE_MULTIPLIER: 1.3,
  SCALE_FACTOR: 0.3,
} as const;

const ANIMATION_CONFIG = {
  PULSE: {
    DURATION: 2000,
    DELAYS: [0, 400, 800] as const,
    EASING: 'ease-out' as const,
    ITERATION: 'infinite' as const,
    KEYFRAMES: {
      0: {
        opacity: 0.7,
        transform: [{ scale: 1 }, { rotateX: '0deg' }],
      },
      1: {
        opacity: 0,
        transform: [{ scale: 2.0 }, { rotateX: '10deg' }],
      },
    },
  },
  BREATHING: {
    DURATION: 1400,
    EASING: 'ease-in-out' as const,
    ITERATION: 'infinite' as const,
    KEYFRAMES: {
      0: { transform: [{ scale: 1 }] },
      0.25: { transform: [{ scale: 1.15 }] },
      0.5: { transform: [{ scale: 1.3 }] },
      0.75: { transform: [{ scale: 1.15 }] },
      1: { transform: [{ scale: 1 }] },
    },
  },
} as const;

const SHADOW_CONFIG = {
  BUBBLE: {
    OFFSET: { width: 0, height: 4 },
    OPACITY: 0.4,
    ELEVATION: 28,
  },
  TEXT: {
    OFFSET: { width: 0, height: 2 },
  },
  PULSE_RING: {
    OFFSET: { width: 0, height: 1 },
    OPACITY: 0.2,
    RADIUS: 3,
    ELEVATION: 3,
  },
} as const;

const GRADIENT_POINTS: { start: LinearGradientPoint; end: LinearGradientPoint } = {
  start: { x: 0, y: 0.5 },
  end: { x: 1, y: 0.5 },
} as const;

const DEFAULT_VALUES = {
  TEXT_SIZE: 'Medium' as TextSizeType,
  LANGUAGE: 'English',
} as const;

const STATUS_TEXTS = {
  ENGLISH: {
    connecting: 'Connecting...',
    listening: 'Listening..',
    speaking: '',
    idle: 'Tap to Speak',
    'mic-off': 'Mic Off',
  },
  HINDI: {
    connecting: 'कनेक्ट हो रहा है...',
    listening: 'सुन रहा है...',
    speaking: '',
    idle: 'बोलने के लिए टैप करें',
    'mic-off': 'माइक बंद है',
  },
} as const;

const HINDI_LANGUAGE_CODES = ['Hindi', 'hi'];

// ============================================================================
// Helper Functions
// ============================================================================

const getDeviceSize = (screenWidth: number): DeviceSize => {
  if (screenWidth < SCREEN_SIZE_BREAKPOINTS.SMALL_MAX) return 'small';
  if (screenWidth > SCREEN_SIZE_BREAKPOINTS.LARGE_MIN) return 'large';
  return 'medium';
};

const calculateFinalMultiplier = (
  textSize: TextSizeType,
  deviceSize: DeviceSize
): number => {
  const textMultiplier = TEXT_SIZE_MULTIPLIERS[textSize];
  const deviceMultiplier = DEVICE_SIZE_MULTIPLIERS[deviceSize];
  return textMultiplier * deviceMultiplier;
};

const calculateMarginTop = (finalMultiplier: number): number => {
  const calculation =
    BASE_SIZES.BASE_MARGIN_TOP *
    Math.max(
      MARGIN_TOP_CONFIG.MIN_MULTIPLIER,
      MARGIN_TOP_CONFIG.BASE_MULTIPLIER - finalMultiplier * MARGIN_TOP_CONFIG.SCALE_FACTOR
    );
  return Math.round(calculation);
};

const calculateDynamicSizes = (
  textSize: TextSizeType,
  deviceSize: DeviceSize
): DynamicSizes => {
  const finalMultiplier = calculateFinalMultiplier(textSize, deviceSize);

  return {
    bubbleWrapperSize: Math.round(BASE_SIZES.BUBBLE_WRAPPER * finalMultiplier),
    bubbleSize: Math.round(BASE_SIZES.BUBBLE * finalMultiplier),
    bubbleRadius: Math.round(BASE_SIZES.BUBBLE_RADIUS * finalMultiplier),
    wrapperRadius: Math.round(BASE_SIZES.WRAPPER_RADIUS * finalMultiplier),
    contentSize: Math.round(BASE_SIZES.CONTENT * finalMultiplier),
    pulseRing1: Math.round(BASE_SIZES.PULSE_RING_1 * finalMultiplier),
    pulseRing2: Math.round(BASE_SIZES.PULSE_RING_2 * finalMultiplier),
    pulseRing3: Math.round(BASE_SIZES.PULSE_RING_3 * finalMultiplier),
    fontSize: Math.round(BASE_SIZES.FONT_SIZE * finalMultiplier),
    micSize: Math.round(BASE_SIZES.MIC * finalMultiplier),
    micRadius: Math.round(BASE_SIZES.MIC_RADIUS * finalMultiplier),
    paddingTop: Math.round(BASE_SIZES.PADDING_TOP * finalMultiplier),
    marginTop: calculateMarginTop(finalMultiplier),
    shadowRadius: Math.round(BASE_SIZES.SHADOW_RADIUS * finalMultiplier),
    textShadowRadius: Math.round(BASE_SIZES.TEXT_SHADOW_RADIUS * finalMultiplier),
  };
};

const createDynamicStyles = (sizes: DynamicSizes) =>
  StyleSheet.create({
    container: {
      justifyContent: 'center',
      alignItems: 'center',
      position: 'relative',
      paddingTop: sizes.paddingTop,
      marginTop: sizes.marginTop,
    },
    bubbleWrapper: {
      width: sizes.bubbleWrapperSize,
      height: sizes.bubbleWrapperSize,
      borderRadius: sizes.wrapperRadius,
      justifyContent: 'center',
      alignItems: 'center',
      position: 'absolute',
    },
    bubble: {
      width: sizes.bubbleSize,
      height: sizes.bubbleSize,
      borderRadius: sizes.bubbleRadius,
      shadowColor: COLORS.BUBBLE_SHADOW,
      shadowOffset: SHADOW_CONFIG.BUBBLE.OFFSET,
      shadowOpacity: SHADOW_CONFIG.BUBBLE.OPACITY,
      shadowRadius: sizes.shadowRadius,
      elevation: SHADOW_CONFIG.BUBBLE.ELEVATION,
      backgroundColor: COLORS.BUBBLE_BACKGROUND,
    },
    content: {
      justifyContent: 'center',
      alignItems: 'center',
      width: sizes.contentSize,
      height: sizes.contentSize,
    },
    text: {
      fontSize: sizes.fontSize,
      fontWeight: '600',
      color: COLORS.TEXT,
      textShadowColor: COLORS.TEXT_SHADOW,
      textShadowOffset: SHADOW_CONFIG.TEXT.OFFSET,
      textShadowRadius: sizes.textShadowRadius,
      textAlign: 'center',
    },
    micIconWrapper: {
      justifyContent: 'center',
      alignItems: 'center',
    },
    placeholderMic: {
      width: sizes.micSize,
      height: sizes.micSize,
      borderRadius: sizes.micRadius,
      backgroundColor: COLORS.PLACEHOLDER_MIC,
    },
  });

const isHindiLanguage = (language: Language): boolean => {
  return HINDI_LANGUAGE_CODES.includes(language);
};

const getStatusText = (status: VoiceStatus, language: Language): string => {
  const texts = isHindiLanguage(language) ? STATUS_TEXTS.HINDI : STATUS_TEXTS.ENGLISH;
  return texts[status] || '';
};

// ============================================================================
// Components
// ============================================================================

const OuterRing: React.FC<OuterRingProps> = ({ size, delay = 0 }) => (
  <Animatable.View
    animation={ANIMATION_CONFIG.PULSE.KEYFRAMES}
    iterationCount={ANIMATION_CONFIG.PULSE.ITERATION}
    duration={ANIMATION_CONFIG.PULSE.DURATION}
    delay={delay}
    easing={ANIMATION_CONFIG.PULSE.EASING}
    style={[
      styles.pulseRing,
      {
        width: size,
        height: size,
        borderRadius: size / 2,
        position: 'absolute',
      },
    ]}
  />
);

const ListeningPulseRings: React.FC<PulseRingProps> = ({ sizes, shouldAnimate }) => {
  if (!shouldAnimate) return null;

  return (
    <>
      <OuterRing size={sizes.pulseRing1} delay={ANIMATION_CONFIG.PULSE.DELAYS[0]} />
      <OuterRing size={sizes.pulseRing2} delay={ANIMATION_CONFIG.PULSE.DELAYS[1]} />
      <OuterRing size={sizes.pulseRing3} delay={ANIMATION_CONFIG.PULSE.DELAYS[2]} />
    </>
  );
};

// ============================================================================
// Main Component
// ============================================================================

export default function VoiceBubble({
  status,
  language,
  microphonePermission,
  textSize = DEFAULT_VALUES.TEXT_SIZE,
  getFontSize,
}: VoiceBubbleProps): JSX.Element {
  const currentLanguage = language || DEFAULT_VALUES.LANGUAGE;

  const screenWidth = Dimensions.get('window').width;
  const deviceSize = useMemo(() => getDeviceSize(screenWidth), [screenWidth]);

  const dynamicSizes = useMemo(
    () => calculateDynamicSizes(textSize, deviceSize),
    [textSize, deviceSize]
  );

  const dynamicStyles = useMemo(
    () => createDynamicStyles(dynamicSizes),
    [dynamicSizes]
  );

  const shouldAnimate = useMemo(() => status === 'listening', [status]);

  const statusText = useMemo(
    () => getStatusText(status, currentLanguage),
    [status, currentLanguage]
  );

  return (
    <View style={dynamicStyles.container}>
      <ListeningPulseRings sizes={dynamicSizes} shouldAnimate={shouldAnimate} />

      <View style={dynamicStyles.bubbleWrapper}>
        <LinearGradient
          colors={COLORS.GRADIENT}
          style={dynamicStyles.bubble}
          start={GRADIENT_POINTS.start}
          end={GRADIENT_POINTS.end}
        />
      </View>

      <View style={dynamicStyles.content}>
        {shouldAnimate ? (
          <Animatable.View
            animation={ANIMATION_CONFIG.BREATHING.KEYFRAMES}
            duration={ANIMATION_CONFIG.BREATHING.DURATION}
            easing={ANIMATION_CONFIG.BREATHING.EASING}
            iterationCount={ANIMATION_CONFIG.BREATHING.ITERATION}
            style={dynamicStyles.micIconWrapper}
          >
            <MicGradientIcon size={dynamicSizes.micSize} />
          </Animatable.View>
        ) : (
          <Text style={dynamicStyles.text}>{statusText}</Text>
        )}
      </View>
    </View>
  );
}

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  pulseRing: {
    backgroundColor: COLORS.PULSE_RING,
    shadowColor: COLORS.PULSE_RING_SHADOW,
    shadowOffset: SHADOW_CONFIG.PULSE_RING.OFFSET,
    shadowOpacity: SHADOW_CONFIG.PULSE_RING.OPACITY,
    shadowRadius: SHADOW_CONFIG.PULSE_RING.RADIUS,
    elevation: SHADOW_CONFIG.PULSE_RING.ELEVATION,
  },
});