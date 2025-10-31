import { useCallback } from 'react';
import { type BottomTabBarButtonProps } from '@react-navigation/bottom-tabs';
import { PlatformPressable } from '@react-navigation/elements';
import * as Haptics from 'expo-haptics';
import { type GestureResponderEvent } from 'react-native';

// ============================================================================
// Types
// ============================================================================

type HapticTabProps = BottomTabBarButtonProps;

// ============================================================================
// Constants
// ============================================================================

const PLATFORMS = {
  IOS: 'ios',
} as const;

const HAPTIC_CONFIG = {
  FEEDBACK_STYLE: Haptics.ImpactFeedbackStyle.Light,
} as const;

// ============================================================================
// Component
// ============================================================================

export function HapticTab(props: HapticTabProps) {
  const handlePressIn = useCallback(
    (event: GestureResponderEvent) => {
      // Provide haptic feedback on iOS for better UX
      if (process.env.EXPO_OS === PLATFORMS.IOS) {
        Haptics.impactAsync(HAPTIC_CONFIG.FEEDBACK_STYLE);
      }

      // Call original onPressIn handler if provided
      props.onPressIn?.(event);
    },
    [props.onPressIn]
  );

  return (
    <PlatformPressable
      {...props}
      onPressIn={handlePressIn}
    />
  );
}