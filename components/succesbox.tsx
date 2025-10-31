import React, { useEffect, useRef, useCallback } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Image,
  type ImageSourcePropType,
} from 'react-native';
import { useLanguage } from '@/context/LanguageContext';

// ============================================================================
// Types
// ============================================================================

interface SuccessAlertBoxProps {
  visible: boolean;
  onClose: () => void;
}

// ============================================================================
// Constants
// ============================================================================

const COLORS = {
  BACKDROP: 'rgba(0, 0, 0, 0.5)',
  CONTAINER_BACKGROUND: '#FFFFFF',
  TEXT: '#000000',
  BUTTON_BACKGROUND: 'rgba(0, 148, 5, 1)',
  BUTTON_TEXT: '#FFFFFF',
} as const;

const ANIMATION_CONFIG = {
  SPRING: {
    TENSION: 50,
    FRICTION: 7,
  },
  TIMING: {
    FADE_IN_DURATION: 300,
    FADE_OUT_DURATION: 200,
  },
} as const;

const SIZES = {
  OUTER_CONTAINER: { width: 248, height: 190 },
  INNER_CONTAINER: { width: 182, height: 142 },
  ICON_CONTAINER: 42,
  ICON: 32,
  TEXT_CONTAINER: { width: 200, height: 40 },
  BUTTON: { width: 200, height: 32 },
} as const;

const SPACING = {
  INNER_CONTAINER: { top: 22, left: 33 },
  ICON_PADDING_TOP: 15,
  TEXT_MARGIN_TOP: 8,
  BUTTON_MARGIN_TOP: 24,
  BUTTON_MARGIN_LEFT: -10,
  BUTTON_PADDING: {
    vertical: 8,
    horizontal: 12,
  },
  BORDER_RADIUS: {
    CONTAINER: 15,
    BUTTON: 6,
  },
} as const;

const IMAGES = {
  SUCCESS_ICON: require('../assets/images/successbox.png') as ImageSourcePropType,
} as const;

const ANIMATION_INITIAL_VALUES = {
  SCALE: 0,
  FADE: 0,
} as const;

const ANIMATION_TARGET_VALUES = {
  SCALE: 1,
  FADE: 1,
} as const;

const TOUCH_OPACITY = {
  ACTIVE: 0.8,
  FULL: 1,
} as const;

// ============================================================================
// Helper Functions
// ============================================================================

const animateIn = (
  scaleAnim: Animated.Value,
  fadeAnim: Animated.Value
): void => {
  Animated.parallel([
    Animated.spring(scaleAnim, {
      toValue: ANIMATION_TARGET_VALUES.SCALE,
      useNativeDriver: true,
      tension: ANIMATION_CONFIG.SPRING.TENSION,
      friction: ANIMATION_CONFIG.SPRING.FRICTION,
    }),
    Animated.timing(fadeAnim, {
      toValue: ANIMATION_TARGET_VALUES.FADE,
      duration: ANIMATION_CONFIG.TIMING.FADE_IN_DURATION,
      useNativeDriver: true,
    }),
  ]).start();
};

const animateOut = (
  scaleAnim: Animated.Value,
  fadeAnim: Animated.Value,
  onComplete: () => void
): void => {
  Animated.parallel([
    Animated.timing(scaleAnim, {
      toValue: ANIMATION_INITIAL_VALUES.SCALE,
      duration: ANIMATION_CONFIG.TIMING.FADE_OUT_DURATION,
      useNativeDriver: true,
    }),
    Animated.timing(fadeAnim, {
      toValue: ANIMATION_INITIAL_VALUES.FADE,
      duration: ANIMATION_CONFIG.TIMING.FADE_OUT_DURATION,
      useNativeDriver: true,
    }),
  ]).start(() => {
    scaleAnim.setValue(ANIMATION_INITIAL_VALUES.SCALE);
    fadeAnim.setValue(ANIMATION_INITIAL_VALUES.FADE);
    onComplete();
  });
};

// ============================================================================
// Component
// ============================================================================

const SuccessAlertBox: React.FC<SuccessAlertBoxProps> = ({ 
  visible, 
  onClose
}) => {
  const scaleAnim = useRef(
    new Animated.Value(ANIMATION_INITIAL_VALUES.SCALE)
  ).current;
  const fadeAnim = useRef(
    new Animated.Value(ANIMATION_INITIAL_VALUES.FADE)
  ).current;
  const { t } = useLanguage();

  useEffect(() => {
    if (visible) {
      animateIn(scaleAnim, fadeAnim);
    }
  }, [visible, scaleAnim, fadeAnim]);

  const handleClose = useCallback(() => {
    animateOut(scaleAnim, fadeAnim, onClose);
  }, [scaleAnim, fadeAnim, onClose]);

  const handleTouchEnd = useCallback((e: any) => {
    e.stopPropagation();
  }, []);

  const shouldSetResponder = useCallback(() => true, []);

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      onRequestClose={handleClose}
    >
      <TouchableOpacity 
        style={styles.backdrop}
        activeOpacity={TOUCH_OPACITY.FULL}
        // Backdrop tap disabled - user must use OK button
      >
        <View
          onStartShouldSetResponder={shouldSetResponder}
          onTouchEnd={handleTouchEnd}
        >
          <Animated.View
            style={[
              styles.outerContainer,
              {
                opacity: fadeAnim,
                transform: [{ scale: scaleAnim }],
              },
            ]}
          >
            <View style={styles.innerContainer}>
              {/* Icon Container */}
              <View style={styles.iconContainer}>
                <Image 
                  source={IMAGES.SUCCESS_ICON}
                  style={styles.icon}
                  resizeMode="contain"
                />
              </View>

              {/* Text Container */}
              <View style={styles.textContainer}>
                <Text style={styles.text}>
                  {t('settings_saved_success_message')}
                </Text>
              </View>

              {/* Button */}
              <TouchableOpacity 
                style={styles.button}
                onPress={handleClose}
                activeOpacity={TOUCH_OPACITY.ACTIVE}
              >
                <Text style={styles.buttonText}>{t('ok')}</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </TouchableOpacity>
    </Modal>
  );
};

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: COLORS.BACKDROP,
    justifyContent: 'center',
    alignItems: 'center',
  },
  outerContainer: {
    width: SIZES.OUTER_CONTAINER.width,
    height: SIZES.OUTER_CONTAINER.height,
    borderRadius: SPACING.BORDER_RADIUS.CONTAINER,
    backgroundColor: COLORS.CONTAINER_BACKGROUND,
    opacity: 1,
  },
  innerContainer: {
    width: SIZES.INNER_CONTAINER.width,
    height: SIZES.INNER_CONTAINER.height,
    position: 'absolute',
    top: SPACING.INNER_CONTAINER.top,
    left: SPACING.INNER_CONTAINER.left,
    opacity: 1,
  },
  iconContainer: {
    width: SIZES.ICON_CONTAINER,
    height: SIZES.ICON_CONTAINER,
    opacity: 1,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    paddingTop: SPACING.ICON_PADDING_TOP,
  },
  icon: {
    width: SIZES.ICON,
    height: SIZES.ICON,
  },
  textContainer: {
    width: SIZES.TEXT_CONTAINER.width,
    height: SIZES.TEXT_CONTAINER.height,
    opacity: 1,
    marginTop: SPACING.TEXT_MARGIN_TOP,
    alignSelf: 'center',
  },
  text: {
    fontWeight: '500',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    color: COLORS.TEXT,
    opacity: 1,
  },
  button: {
    width: SIZES.BUTTON.width,
    height: SIZES.BUTTON.height,
    borderRadius: SPACING.BORDER_RADIUS.BUTTON,
    backgroundColor: COLORS.BUTTON_BACKGROUND,
    opacity: 1,
    gap: 10,
    paddingVertical: SPACING.BUTTON_PADDING.vertical,
    paddingHorizontal: SPACING.BUTTON_PADDING.horizontal,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: SPACING.BUTTON_MARGIN_TOP,
    marginBottom: 0,
    marginLeft: SPACING.BUTTON_MARGIN_LEFT,
  },
  buttonText: {
    fontWeight: '500',
    fontSize: 12,
    lineHeight: 16,
    paddingTop: -2,
    textAlign: 'center',
    color: COLORS.BUTTON_TEXT,
  },
});

export default SuccessAlertBox;