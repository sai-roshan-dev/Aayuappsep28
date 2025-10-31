import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  useColorScheme,
  Animated,
  Easing,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as Animatable from 'react-native-animatable';
import { type TextSizeType } from '@/context/TextSettingsContext';

// ============================================================================
// Types
// ============================================================================

type VoiceStatus = 'idle' | 'listening' | 'mic-off' | 'connecting' | 'speaking';
type PermissionStatus = 'undetermined' | 'denied' | 'granted' | string;
type ActiveButton = 'comments' | 'mic' | 'settings' | null;
type DeviceSize = 'small' | 'medium' | 'large';

interface VoiceActionsProps {
  status: VoiceStatus;
  permissionStatus?: PermissionStatus;
  microphonePermission?: boolean;
  onMicToggle: () => void;
  textSize?: TextSizeType;
  getFontSize?: () => number;
}

interface DynamicSizes {
  wrapperWidth: number;
  wrapperHeight: number;
  borderRadius: number;
  iconCircle: number;
  iconSize: number;
  outerRing: number;
  staticRing: number;
  innerCircle: number;
  micIconSize: number;
  outerRingSize: number;
  staticRingSize: number;
  sideSpacing: number;
  marginTop: number;
  shadowRadius: number;
}

// ============================================================================
// Constants
// ============================================================================

const COLORS = {
  BACKGROUND: '#FFFFFF',
  PRIMARY: '#4F46E5',
  PRIMARY_TRANSPARENT: '#4F46E51A',
  ICON: 'white',
} as const;

const TEXT_SIZE_MULTIPLIERS: Record<TextSizeType, number> = {
  Small: 0.875,
  Medium: 1.0,
  Large: 1.125,
} as const;

const DEVICE_SIZE_MULTIPLIERS: Record<DeviceSize, number> = {
  small: 0.85,
  medium: 1.0,
  large: 1.15,
} as const;

const SCREEN_SIZE_BREAKPOINTS = {
  SMALL_MAX: 375,
  LARGE_MIN: 414,
} as const;

const BASE_SIZES = {
  WRAPPER_WIDTH: 262,
  WRAPPER_HEIGHT: 48,
  BORDER_RADIUS: 24,
  ICON_CIRCLE: 40,
  ICON_SIZE: 20,
  OUTER_RING: 80,
  STATIC_RING: 70,
  INNER_CIRCLE: 56,
  MIC_ICON_SIZE: 26,
  SIDE_SPACING: 4,
  BASE_MARGIN_TOP: 131,
  SHADOW_RADIUS: 15,
} as const;

const ANIMATION_CONFIG = {
  PULSE: {
    DURATION: 1600,
    EASING: 'ease-out' as const,
    ITERATION: 'infinite' as const,
  },
  SCALE: {
    TO_VALUE: 1.05,
    FROM_VALUE: 1,
    DURATION: 800,
  },
} as const;

const SHADOW_CONFIG = {
  OFFSET: { width: 0, height: 0 },
  OPACITY: 0.32,
  ELEVATION: 15,
} as const;

const MARGIN_TOP_CONFIG = {
  MIN_MULTIPLIER: 0.65,
  BASE_MULTIPLIER: 1.4,
  SCALE_FACTOR: 0.4,
  ADDITIONAL_OFFSET: 10,
} as const;

const DEFAULT_TEXT_SIZE: TextSizeType = 'Medium';

const CONVERSATION_ACTIVE_STATUSES: VoiceStatus[] = ['listening', 'speaking', 'connecting'];
const PERMISSION_DENIED_STATUSES: PermissionStatus[] = ['undetermined', 'denied'];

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
  const baseCalculation =
    BASE_SIZES.BASE_MARGIN_TOP *
    Math.max(
      MARGIN_TOP_CONFIG.MIN_MULTIPLIER,
      MARGIN_TOP_CONFIG.BASE_MULTIPLIER - finalMultiplier * MARGIN_TOP_CONFIG.SCALE_FACTOR
    );
  return Math.round(baseCalculation) + MARGIN_TOP_CONFIG.ADDITIONAL_OFFSET;
};

const calculateDynamicSizes = (
  textSize: TextSizeType,
  deviceSize: DeviceSize
): DynamicSizes => {
  const finalMultiplier = calculateFinalMultiplier(textSize, deviceSize);

  return {
    wrapperWidth: Math.round(BASE_SIZES.WRAPPER_WIDTH * finalMultiplier),
    wrapperHeight: Math.round(BASE_SIZES.WRAPPER_HEIGHT * finalMultiplier),
    borderRadius: Math.round(BASE_SIZES.BORDER_RADIUS * finalMultiplier),
    iconCircle: Math.round(BASE_SIZES.ICON_CIRCLE * finalMultiplier),
    iconSize: Math.round(BASE_SIZES.ICON_SIZE * finalMultiplier),
    outerRing: Math.round(BASE_SIZES.OUTER_RING * finalMultiplier),
    staticRing: Math.round(BASE_SIZES.STATIC_RING * finalMultiplier),
    innerCircle: Math.round(BASE_SIZES.INNER_CIRCLE * finalMultiplier),
    micIconSize: Math.round(BASE_SIZES.MIC_ICON_SIZE * finalMultiplier),
    outerRingSize: BASE_SIZES.OUTER_RING * finalMultiplier,
    staticRingSize: BASE_SIZES.STATIC_RING * finalMultiplier,
    sideSpacing: Math.round(BASE_SIZES.SIDE_SPACING * finalMultiplier),
    marginTop: calculateMarginTop(finalMultiplier),
    shadowRadius: Math.round(BASE_SIZES.SHADOW_RADIUS * finalMultiplier),
  };
};

const createDynamicStyles = (sizes: DynamicSizes) =>
  StyleSheet.create({
    wrapper: {
      alignItems: 'center',
      marginTop: sizes.marginTop,
    },
    iconRow: {
      width: sizes.wrapperWidth,
      height: sizes.wrapperHeight,
      backgroundColor: COLORS.BACKGROUND,
      borderRadius: sizes.borderRadius,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
      shadowColor: COLORS.PRIMARY,
      shadowOffset: SHADOW_CONFIG.OFFSET,
      shadowOpacity: SHADOW_CONFIG.OPACITY,
      shadowRadius: sizes.shadowRadius,
      elevation: SHADOW_CONFIG.ELEVATION,
    },
    iconCircle: {
      width: sizes.iconCircle,
      height: sizes.iconCircle,
      borderRadius: 9999,
      backgroundColor: COLORS.PRIMARY,
      alignItems: 'center',
      justifyContent: 'center',
      position: 'absolute',
      aspectRatio: 1,
    },
    iconCircleDisabled: {
      opacity: 1,
    },
    chatIcon: {
      left: sizes.sideSpacing,
    },
    settingsIcon: {
      right: sizes.sideSpacing,
    },
    outerWaveRing: {
      position: 'absolute',
      width: sizes.outerRingSize,
      height: sizes.outerRingSize,
      borderRadius: sizes.outerRingSize / 2,
      backgroundColor: COLORS.PRIMARY_TRANSPARENT,
      aspectRatio: 1,
    },
    staticRing: {
      position: 'absolute',
      left: '50%',
      top: '50%',
      width: sizes.staticRingSize,
      height: sizes.staticRingSize,
      transform: [
        { translateX: -sizes.staticRingSize / 2 },
        { translateY: -sizes.staticRingSize / 2 },
      ],
      borderRadius: sizes.staticRingSize / 2,
      backgroundColor: COLORS.PRIMARY_TRANSPARENT,
      alignItems: 'center',
      justifyContent: 'center',
      aspectRatio: 1,
    },
    blueCircle: {
      width: sizes.innerCircle,
      height: sizes.innerCircle,
      borderRadius: 9999,
      backgroundColor: COLORS.PRIMARY,
      alignItems: 'center',
      justifyContent: 'center',
      aspectRatio: 1,
    },
    micTouchArea: {
      width: sizes.innerCircle,
      height: sizes.innerCircle,
      borderRadius: 9999,
      alignItems: 'center',
      justifyContent: 'center',
      aspectRatio: 1,
    },
  });

const isConversationActive = (status: VoiceStatus): boolean => {
  return CONVERSATION_ACTIVE_STATUSES.includes(status);
};

const isMicrophoneDisabled = (permissionStatus?: PermissionStatus): boolean => {
  return (
    permissionStatus !== undefined &&
    PERMISSION_DENIED_STATUSES.includes(permissionStatus)
  );
};

const createScaleAnimation = (scale: Animated.Value): Animated.CompositeAnimation => {
  return Animated.loop(
    Animated.sequence([
      Animated.timing(scale, {
        toValue: ANIMATION_CONFIG.SCALE.TO_VALUE,
        duration: ANIMATION_CONFIG.SCALE.DURATION,
        easing: Easing.out(Easing.circle),
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: ANIMATION_CONFIG.SCALE.FROM_VALUE,
        duration: ANIMATION_CONFIG.SCALE.DURATION,
        easing: Easing.in(Easing.circle),
        useNativeDriver: true,
      }),
    ])
  );
};

// ============================================================================
// Component
// ============================================================================

export default function VoiceActions({
  status,
  permissionStatus,
  microphonePermission,
  onMicToggle,
  textSize = DEFAULT_TEXT_SIZE,
  getFontSize,
}: VoiceActionsProps) {
  const [active, setActive] = useState<ActiveButton>(null);
  const router = useRouter();
  const colorScheme = useColorScheme();
  const scale = useRef(new Animated.Value(ANIMATION_CONFIG.SCALE.FROM_VALUE)).current;

  const conversationActive = useMemo(
    () => isConversationActive(status),
    [status]
  );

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

  const isMicOff = useMemo(
    () => isMicrophoneDisabled(permissionStatus),
    [permissionStatus]
  );

  const handleCommentsPress = useCallback(() => {
    if (!conversationActive) {
      setActive('comments');
      router.push('/history');
    }
  }, [conversationActive, router]);

  const handleMicToggle = useCallback(() => {
    setActive('mic');
    onMicToggle();
  }, [onMicToggle]);

  const handleSettingsPress = useCallback(() => {
    if (!conversationActive) {
      setActive('settings');
      router.push('/settings');
    }
  }, [conversationActive, router]);

  useEffect(() => {
    if (!isMicOff) return;

    const loop = createScaleAnimation(scale);
    loop.start();

    return () => loop.stop();
  }, [isMicOff, scale]);

  const AnimatedRing = isMicOff ? Animatable.View : View;

  return (
    <View style={dynamicStyles.wrapper}>
      <View style={dynamicStyles.iconRow}>
        {/* Chat Icon - Disabled when conversation is active */}
        <TouchableOpacity
          onPress={handleCommentsPress}
          style={[
            dynamicStyles.iconCircle,
            dynamicStyles.chatIcon,
            conversationActive && dynamicStyles.iconCircleDisabled,
          ]}
          disabled={conversationActive}
        >
          <Ionicons
            name={active === 'comments' ? 'chatbubble-ellipses' : 'chatbubble-outline'}
            size={dynamicSizes.iconSize}
            color={COLORS.ICON}
          />
        </TouchableOpacity>

        {/* Mic Structure */}
        <View style={dynamicStyles.staticRing}>
          <AnimatedRing
            animation={isMicOff ? 'pulse' : undefined}
            iterationCount={ANIMATION_CONFIG.PULSE.ITERATION}
            duration={ANIMATION_CONFIG.PULSE.DURATION}
            easing={ANIMATION_CONFIG.PULSE.EASING}
            style={dynamicStyles.outerWaveRing}
          />

          <View style={dynamicStyles.blueCircle}>
            <TouchableOpacity onPress={handleMicToggle} style={dynamicStyles.micTouchArea}>
              <Ionicons
                name={permissionStatus === 'granted' ? 'mic-outline' : 'mic-off-outline'}
                size={dynamicSizes.micIconSize}
                color={COLORS.ICON}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Settings Icon - Disabled when conversation is active */}
        <TouchableOpacity
          onPress={handleSettingsPress}
          style={[
            dynamicStyles.iconCircle,
            dynamicStyles.settingsIcon,
            conversationActive && dynamicStyles.iconCircleDisabled,
          ]}
          disabled={conversationActive}
        >
          <Ionicons
            name={active === 'settings' ? 'settings' : 'settings-outline'}
            size={dynamicSizes.iconSize}
            color={COLORS.ICON}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}