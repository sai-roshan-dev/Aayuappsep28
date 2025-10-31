import React, { useEffect, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Image,
  Dimensions,
} from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { useLanguage } from '@/context/LanguageContext';

interface DeleteAccountModalV2Props {
  visible: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

const ANIMATION_DURATIONS = {
  fadeIn: 200,
  fadeOut: 150,
  scaleOut: 150,
} as const;

const ANIMATION_CONFIG = {
  spring: {
    tension: 50,
    friction: 7,
  },
} as const;

const ANIMATION_VALUES = {
  hidden: 0,
  visible: 1,
} as const;

const COLORS = {
  backdrop: 'rgba(0, 0, 0, 0.5)',
  modalBackground: '#FFFFFF',
  iconTint: '#F50000',
  text: '#000000',
  buttonCancel: 'rgba(0, 0, 0, 0.05)',
  buttonCancelBorder: '#E0E0E0',
  buttonDelete: '#F50000',
  buttonDeleteText: '#FFFFFF',
} as const;

const DIMENSIONS = {
  modalWidthRatio: 0.85,
  modalMaxWidth: 400,
  iconSize: 32,
  iconContainer: 42,
  textContainerWidth: 182,
  textContainerHeight: 40,
  buttonsContainerWidth: 182,
  buttonsContainerHeight: 30,
  buttonWidth: 110,
  buttonHeight: 36,
} as const;

const ACTIVE_OPACITY = 0.7;

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const DeleteAccountModalV2: React.FC<DeleteAccountModalV2Props> = ({
  visible,
  onCancel,
  onConfirm,
}) => {
  const scaleAnim = useRef(new Animated.Value(ANIMATION_VALUES.hidden)).current;
  const fadeAnim = useRef(new Animated.Value(ANIMATION_VALUES.hidden)).current;
  const { t } = useLanguage();

  const animateIn = useCallback(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: ANIMATION_VALUES.visible,
        tension: ANIMATION_CONFIG.spring.tension,
        friction: ANIMATION_CONFIG.spring.friction,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: ANIMATION_VALUES.visible,
        duration: ANIMATION_DURATIONS.fadeIn,
        useNativeDriver: true,
      }),
    ]).start();
  }, [scaleAnim, fadeAnim]);

  const animateOut = useCallback(() => {
    Animated.parallel([
      Animated.timing(scaleAnim, {
        toValue: ANIMATION_VALUES.hidden,
        duration: ANIMATION_DURATIONS.scaleOut,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: ANIMATION_VALUES.hidden,
        duration: ANIMATION_DURATIONS.fadeOut,
        useNativeDriver: true,
      }),
    ]).start();
  }, [scaleAnim, fadeAnim]);

  useEffect(() => {
    if (visible) {
      animateIn();
    } else {
      animateOut();
    }
  }, [visible, animateIn, animateOut]);

  const backdropStyle = useMemo(
    () => [
      styles.backdrop,
      {
        opacity: fadeAnim,
      },
    ],
    [fadeAnim]
  );

  const modalContainerStyle = useMemo(
    () => [
      styles.modalContainer,
      {
        transform: [{ scale: scaleAnim }],
        opacity: fadeAnim,
      },
    ],
    [scaleAnim, fadeAnim]
  );

  const iconStyle = useMemo(
    () => ({
      width: DIMENSIONS.iconSize,
      height: DIMENSIONS.iconSize,
      tintColor: COLORS.iconTint,
    }),
    []
  );

  return (
    <Modal transparent visible={visible} animationType="none" onRequestClose={onCancel}>
      <Animated.View style={backdropStyle}>
        <TouchableOpacity style={styles.backdropTouchable} activeOpacity={1} />
        
        <Animated.View style={modalContainerStyle}>
          <View style={styles.iconContainer}>
            <Image source={require('../assets/images/trashicon.png')} style={iconStyle} />
          </View>

          <View style={styles.textContainer}>
            <ThemedText style={styles.descriptionText}>
              {t('delete_account_confirm_message')}
            </ThemedText>
          </View>

          <View style={styles.buttonsContainer}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={onCancel}
              activeOpacity={ACTIVE_OPACITY}
            >
              <ThemedText style={styles.cancelButtonText}>{t('cancel')}</ThemedText>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.deleteButton}
              onPress={onConfirm}
              activeOpacity={ACTIVE_OPACITY}
            >
              <ThemedText style={styles.deleteButtonText}>{t('yes_delete')}</ThemedText>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: COLORS.backdrop,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backdropTouchable: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  modalContainer: {
    backgroundColor: COLORS.modalBackground,
    borderRadius: 12,
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
    width: SCREEN_WIDTH * DIMENSIONS.modalWidthRatio,
    maxWidth: DIMENSIONS.modalMaxWidth,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  iconContainer: {
    width: DIMENSIONS.iconContainer,
    height: DIMENSIONS.iconContainer,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  textContainer: {
    width: DIMENSIONS.textContainerWidth,
    height: DIMENSIONS.textContainerHeight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  descriptionText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    textAlign: 'center',
    lineHeight: 20,
    paddingTop: 1,
  },
  buttonsContainer: {
    flexDirection: 'row',
    width: DIMENSIONS.buttonsContainerWidth,
    height: DIMENSIONS.buttonsContainerHeight,
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  cancelButton: {
    width: DIMENSIONS.buttonWidth,
    height: DIMENSIONS.buttonHeight,
    backgroundColor: COLORS.buttonCancel,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 0,
    borderColor: COLORS.buttonCancelBorder,
  },
  cancelButtonText: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '400',
  },
  deleteButton: {
    width: DIMENSIONS.buttonWidth,
    height: DIMENSIONS.buttonHeight,
    backgroundColor: COLORS.buttonDelete,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteButtonText: {
    color: COLORS.buttonDeleteText,
    fontSize: 14,
    fontWeight: '500',
  },
});

export default DeleteAccountModalV2;