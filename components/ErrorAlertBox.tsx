import React, { useEffect, useRef, useCallback, useMemo } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, Animated, Image } from 'react-native';
import { useLanguage } from '@/context/LanguageContext';

interface ErrorAlertBoxProps {
  visible: boolean;
  onClose: () => void;
}

const ANIMATION_DURATIONS = {
  fadeIn: 300,
  fadeOut: 200,
  scaleOut: 200,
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
  containerBackground: '#FFFFFF',
  text: '#000000',
  buttonBackground: 'rgba(245, 0, 0, 1)',
  buttonText: '#FFFFFF',
} as const;

const DIMENSIONS = {
  outerContainer: {
    width: 248,
    height: 180,
    borderRadius: 15,
  },
  innerContainer: {
    width: 182,
    height: 142,
    top: 22,
    left: 33,
  },
  iconContainer: {
    width: 42,
    height: 42,
    paddingTop: 15,
  },
  icon: {
    width: 32,
    height: 32,
  },
  textContainer: {
    width: 182,
    height: 40,
  },
  button: {
    width: 200,
    minHeight: 30,
    borderRadius: 6,
  },
} as const;

const ACTIVE_OPACITY = 0.8;

const ErrorAlertBox: React.FC<ErrorAlertBoxProps> = ({ visible, onClose }) => {
  const scaleAnim = useRef(new Animated.Value(ANIMATION_VALUES.hidden)).current;
  const fadeAnim = useRef(new Animated.Value(ANIMATION_VALUES.hidden)).current;
  const { t } = useLanguage();

  const animateIn = useCallback(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: ANIMATION_VALUES.visible,
        useNativeDriver: true,
        tension: ANIMATION_CONFIG.spring.tension,
        friction: ANIMATION_CONFIG.spring.friction,
      }),
      Animated.timing(fadeAnim, {
        toValue: ANIMATION_VALUES.visible,
        duration: ANIMATION_DURATIONS.fadeIn,
        useNativeDriver: true,
      }),
    ]).start();
  }, [scaleAnim, fadeAnim]);

  const animateOut = useCallback(
    (callback?: () => void) => {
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
      ]).start(() => {
        scaleAnim.setValue(ANIMATION_VALUES.hidden);
        fadeAnim.setValue(ANIMATION_VALUES.hidden);
        if (callback) {
          callback();
        }
      });
    },
    [scaleAnim, fadeAnim]
  );

  useEffect(() => {
    if (visible) {
      animateIn();
    }
  }, [visible, animateIn]);

  const handleClose = useCallback(() => {
    animateOut(onClose);
  }, [animateOut, onClose]);

  const handleStopPropagation = useCallback((e: any) => {
    e.stopPropagation();
  }, []);

  const animatedContainerStyle = useMemo(
    () => [
      styles.outerContainer,
      {
        opacity: fadeAnim,
        transform: [{ scale: scaleAnim }],
      },
    ],
    [fadeAnim, scaleAnim]
  );

  return (
    <Modal transparent visible={visible} animationType="none" onRequestClose={handleClose}>
      <TouchableOpacity style={styles.backdrop} activeOpacity={1}>
        <View onStartShouldSetResponder={() => true} onTouchEnd={handleStopPropagation}>
          <Animated.View style={animatedContainerStyle}>
            <View style={styles.innerContainer}>
              <View style={styles.iconContainer}>
                <Image
                  source={require('../assets/images/errorbox.png')}
                  style={styles.icon}
                  resizeMode="contain"
                />
              </View>

              <View style={styles.textContainer}>
                <Text style={styles.text}>{t('failed_update_profile_alert')}</Text>
              </View>

              <TouchableOpacity
                style={styles.button}
                onPress={handleClose}
                activeOpacity={ACTIVE_OPACITY}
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

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: COLORS.backdrop,
    justifyContent: 'center',
    alignItems: 'center',
  },
  outerContainer: {
    width: DIMENSIONS.outerContainer.width,
    height: DIMENSIONS.outerContainer.height,
    borderRadius: DIMENSIONS.outerContainer.borderRadius,
    backgroundColor: COLORS.containerBackground,
  },
  innerContainer: {
    width: DIMENSIONS.innerContainer.width,
    height: DIMENSIONS.innerContainer.height,
    position: 'absolute',
    top: DIMENSIONS.innerContainer.top,
    left: DIMENSIONS.innerContainer.left,
  },
  iconContainer: {
    width: DIMENSIONS.iconContainer.width,
    height: DIMENSIONS.iconContainer.height,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    paddingTop: DIMENSIONS.iconContainer.paddingTop,
  },
  icon: {
    width: DIMENSIONS.icon.width,
    height: DIMENSIONS.icon.height,
  },
  textContainer: {
    width: DIMENSIONS.textContainer.width,
    height: DIMENSIONS.textContainer.height,
    marginTop: 6,
  },
  text: {
    fontWeight: '500',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    color: COLORS.text,
  },
  button: {
    width: DIMENSIONS.button.width,
    minHeight: DIMENSIONS.button.minHeight,
    borderRadius: DIMENSIONS.button.borderRadius,
    backgroundColor: COLORS.buttonBackground,
    gap: 10,
    paddingTop: 8,
    paddingRight: 12,
    paddingBottom: 8,
    paddingLeft: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 0,
    marginLeft: -9,
  },
  buttonText: {
    fontWeight: '500',
    fontSize: 12,
    lineHeight: 12,
    paddingTop: 4,
    textAlign: 'center',
    color: COLORS.buttonText,
  },
});

export default ErrorAlertBox;