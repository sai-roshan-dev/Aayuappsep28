import React, { useEffect, useRef, useCallback } from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Image,
  Dimensions,
  type ImageSourcePropType,
} from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { useLanguage } from '@/context/LanguageContext';

// ============================================================================
// Types
// ============================================================================

interface UnsavedChangesModalProps {
  visible: boolean;
  onDiscard: () => void;
  onSave: () => void;
}

// ============================================================================
// Constants
// ============================================================================

const COLORS = {
  BACKDROP: 'rgba(0, 0, 0, 0.5)',
  MODAL_BACKGROUND: '#FFFFFF',
  ICON_TINT: '#4F46E5',
  TEXT: '#000000',
  DISCARD_BUTTON_BACKGROUND: '#F50000',
  DISCARD_BUTTON_TEXT: '#FFFFFF',
  SAVE_BUTTON_BACKGROUND: '#4F46E5',
  SAVE_BUTTON_TEXT: '#FFFFFF',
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
  MODAL_WIDTH_PERCENTAGE: 0.75,
  MODAL_MAX_WIDTH: 400,
  ICON_CONTAINER: 42,
  ICON: 32,
  TEXT_CONTAINER: { width: 182, height: 60 },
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
  UNSAVED_ICON: require('../assets/images/unsavedicon.png') as ImageSourcePropType,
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

const UnsavedChangesModal: React.FC<UnsavedChangesModalProps> = ({
  visible,
  onDiscard,
  onSave,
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

  const handleDiscard = useCallback(() => {
    onDiscard();
  }, [onDiscard]);

  const handleSave = useCallback(() => {
    onSave();
  }, [onSave]);

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      onRequestClose={handleDiscard}
    >
      <Animated.View style={[styles.backdrop, { opacity: fadeAnim }]}>
        <TouchableOpacity
          style={styles.backdropTouchable}
          activeOpacity={TOUCH_OPACITY.FULL}
          // Backdrop tap disabled - user must choose discard or save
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
              source={IMAGES.UNSAVED_ICON}
              style={styles.iconImage}
            />
          </View>

          {/* Text Section */}
          <View style={styles.textContainer}>
            <ThemedText style={styles.descriptionText}>
              {t('unsaved_changes_modal_message')}
            </ThemedText>
          </View>

          {/* Buttons Section */}
          <View style={styles.buttonsContainer}>
            <TouchableOpacity
              style={styles.discardButton}
              onPress={handleDiscard}
              activeOpacity={TOUCH_OPACITY.ACTIVE}
            >
              <ThemedText style={styles.discardButtonText}>
                {t('discard_changes')}
              </ThemedText>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.saveButton}
              onPress={handleSave}
              activeOpacity={TOUCH_OPACITY.ACTIVE}
            >
              <ThemedText style={styles.saveButtonText}>
                {t('save')}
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
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.TEXT,
    textAlign: 'center',
    lineHeight: 20,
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
  discardButton: {
    width: SIZES.BUTTON.width,
    height: SIZES.BUTTON.height,
    backgroundColor: COLORS.DISCARD_BUTTON_BACKGROUND,
    borderRadius: SPACING.BORDER_RADIUS.BUTTON,
    justifyContent: 'center',
    alignItems: 'center',
  },
  discardButtonText: {
    color: COLORS.DISCARD_BUTTON_TEXT,
    fontSize: 14,
    fontWeight: '500',
  },
  saveButton: {
    width: SIZES.BUTTON.width,
    height: SIZES.BUTTON.height,
    backgroundColor: COLORS.SAVE_BUTTON_BACKGROUND,
    borderRadius: SPACING.BORDER_RADIUS.BUTTON,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveButtonText: {
    color: COLORS.SAVE_BUTTON_TEXT,
    fontSize: 14,
    fontWeight: '500',
  },
});

export default UnsavedChangesModal;