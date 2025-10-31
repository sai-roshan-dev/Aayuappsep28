import React, { useEffect, useRef, useCallback } from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  Image,
  type ImageSourcePropType,
} from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { useLanguage } from '@/context/LanguageContext';

// ============================================================================
// Types
// ============================================================================

interface LogoutModalProps {
  visible: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

// ============================================================================
// Constants
// ============================================================================

const COLORS = {
  BACKDROP: 'rgba(0, 0, 0, 0.5)',
  MODAL_BACKGROUND: '#FFFFFF',
  ICON_TINT: '#F50000',
  CANCEL_BUTTON_BACKGROUND: 'rgba(0, 0, 0, 0.05)',
  CANCEL_BUTTON_TEXT: '#000000',
  CONFIRM_BUTTON_BACKGROUND: '#F50000',
  CONFIRM_BUTTON_TEXT: '#FFFFFF',
  TEXT: '#000000',
  SHADOW: '#000',
} as const;

const ANIMATION_CONFIG = {
  SPRING: {
    TENSION: 50,
    FRICTION: 7,
  },
  TIMING: {
    FADE_IN_DURATION: 200,
    FADE_OUT_DURATION: 150,
  },
} as const;

const SIZES = {
  MODAL_WIDTH_PERCENTAGE: 0.85,
  MODAL_MAX_WIDTH: 400,
  ICON_CONTAINER: 42,
  ICON: 32,
  TEXT_CONTAINER: { width: 182, height: 40 },
  BUTTONS_CONTAINER: { width: 182, height: 30 },
  BUTTON: { width: 110, height: 36 },
} as const;

const SPACING = {
  MODAL_PADDING_VERTICAL: 24,
  MODAL_PADDING_HORIZONTAL: 20,
  ICON_MARGIN_BOTTOM: 6,
  TEXT_MARGIN_BOTTOM: 24,
  BUTTON_GAP: 8,
  BORDER_RADIUS: {
    MODAL: 12,
    BUTTON: 6,
  },
} as const;

const SHADOW = {
  ELEVATION: 5,
  OPACITY: 0.25,
  RADIUS: 3.84,
  OFFSET: { width: 0, height: 2 },
} as const;

const IMAGES = {
  LOGOUT_ICON: require('../assets/images/logout.png') as ImageSourcePropType,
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
  ACTIVE: 0.7,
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
      tension: ANIMATION_CONFIG.SPRING.TENSION,
      friction: ANIMATION_CONFIG.SPRING.FRICTION,
      useNativeDriver: true,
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
  fadeAnim: Animated.Value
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
  ]).start();
};

// ============================================================================
// Component
// ============================================================================

const LogoutModal: React.FC<LogoutModalProps> = ({
  visible,
  onCancel,
  onConfirm,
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
    } else {
      animateOut(scaleAnim, fadeAnim);
    }
  }, [visible, scaleAnim, fadeAnim]);

  const handleCancel = useCallback(() => {
    onCancel();
  }, [onCancel]);

  const handleConfirm = useCallback(() => {
    onConfirm();
  }, [onConfirm]);

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      onRequestClose={handleCancel}
    >
      <Animated.View style={[styles.backdrop, { opacity: fadeAnim }]}>
        <TouchableOpacity
          style={styles.backdropTouchable}
          activeOpacity={TOUCH_OPACITY.FULL}
          // Backdrop tap disabled - user must use buttons
        />
        <Animated.View
          style={[
            styles.modalContainer,
            {
              transform: [{ scale: scaleAnim }],
              opacity: fadeAnim,
            },
          ]}
        >
          {/* Icon Section */}
          <View style={styles.iconContainer}>
            <Image
              source={IMAGES.LOGOUT_ICON}
              style={styles.iconImage}
            />
          </View>

          {/* Text Section */}
          <View style={styles.textContainer}>
            <ThemedText style={styles.descriptionText}>
              {t('logout_confirm_message')}
            </ThemedText>
          </View>

          {/* Buttons Section */}
          <View style={styles.buttonsContainer}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={handleCancel}
              activeOpacity={TOUCH_OPACITY.ACTIVE}
            >
              <ThemedText style={styles.cancelButtonText}>
                {t('cancel')}
              </ThemedText>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.deleteButton}
              onPress={handleConfirm}
              activeOpacity={TOUCH_OPACITY.ACTIVE}
            >
              <ThemedText style={styles.deleteButtonText}>
                {t('logout')}
              </ThemedText>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Animated.View>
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
  backdropTouchable: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  modalContainer: {
    backgroundColor: COLORS.MODAL_BACKGROUND,
    borderRadius: SPACING.BORDER_RADIUS.MODAL,
    paddingVertical: SPACING.MODAL_PADDING_VERTICAL,
    paddingHorizontal: SPACING.MODAL_PADDING_HORIZONTAL,
    alignItems: 'center',
    width: Dimensions.get('window').width * SIZES.MODAL_WIDTH_PERCENTAGE,
    maxWidth: SIZES.MODAL_MAX_WIDTH,
    elevation: SHADOW.ELEVATION,
    shadowColor: COLORS.SHADOW,
    shadowOffset: SHADOW.OFFSET,
    shadowOpacity: SHADOW.OPACITY,
    shadowRadius: SHADOW.RADIUS,
  },
  iconContainer: {
    width: SIZES.ICON_CONTAINER,
    height: SIZES.ICON_CONTAINER,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.ICON_MARGIN_BOTTOM,
  },
  iconImage: {
    width: SIZES.ICON,
    height: SIZES.ICON,
    tintColor: COLORS.ICON_TINT,
  },
  textContainer: {
    width: SIZES.TEXT_CONTAINER.width,
    height: SIZES.TEXT_CONTAINER.height,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.TEXT_MARGIN_BOTTOM,
  },
  descriptionText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.TEXT,
    textAlign: 'center',
    lineHeight: 20,
    paddingTop: 1,
  },
  buttonsContainer: {
    flexDirection: 'row',
    width: SIZES.BUTTONS_CONTAINER.width,
    height: SIZES.BUTTONS_CONTAINER.height,
    gap: SPACING.BUTTON_GAP,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  cancelButton: {
    width: SIZES.BUTTON.width,
    height: SIZES.BUTTON.height,
    backgroundColor: COLORS.CANCEL_BUTTON_BACKGROUND,
    borderRadius: SPACING.BORDER_RADIUS.BUTTON,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 0,
  },
  cancelButtonText: {
    color: COLORS.CANCEL_BUTTON_TEXT,
    fontSize: 14,
    fontWeight: '400',
  },
  deleteButton: {
    width: SIZES.BUTTON.width,
    height: SIZES.BUTTON.height,
    backgroundColor: COLORS.CONFIRM_BUTTON_BACKGROUND,
    borderRadius: SPACING.BORDER_RADIUS.BUTTON,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteButtonText: {
    color: COLORS.CONFIRM_BUTTON_TEXT,
    fontSize: 14,
    fontWeight: '500',
  },
});

export default LogoutModal;