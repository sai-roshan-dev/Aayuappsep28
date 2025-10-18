import React, { useEffect, useRef } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, Animated, Image } from 'react-native';
import { useLanguage } from '@/context/LanguageContext';

interface ErrorAlertBoxProps {
  visible: boolean;
  onClose: () => void;
}

const ErrorAlertBox: React.FC<ErrorAlertBoxProps> = ({ 
  visible, 
  onClose
}) => {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const { t } = useLanguage();

  useEffect(() => {
    if (visible) {
      // Animate in
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          useNativeDriver: true,
          tension: 50,
          friction: 7,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  const handleClose = () => {
    Animated.parallel([
      Animated.timing(scaleAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      scaleAnim.setValue(0);
      fadeAnim.setValue(0);
      onClose();
    });
  };

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      onRequestClose={handleClose}
    >
      <TouchableOpacity 
        style={styles.backdrop}
        activeOpacity={1}
        // REMOVED: onPress={handleClose} - Now tapping outside won't close the modal
      >
        <View
          onStartShouldSetResponder={() => true}
          onTouchEnd={(e) => e.stopPropagation()}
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
                  source={require('../assets/images/errorbox.png')}
                  style={styles.icon}
                  resizeMode="contain"
                />
              </View>

              {/* Text Container - NOW WITH TRANSLATION */}
              <View style={styles.textContainer}>
                <Text style={styles.text}>{t('failed_update_profile_alert')}</Text>
              </View>

              {/* Button - NOW WITH TRANSLATION */}
              <TouchableOpacity 
                style={styles.button}
                onPress={handleClose}
                activeOpacity={0.8}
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
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  outerContainer: {
    width: 248,
    height: 180,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    opacity: 1,
  },
  innerContainer: {
    width: 182,
    height: 142,
    position: 'absolute',
    top: 22,
    left: 33,
    opacity: 1,
  },
  iconContainer: {
    width: 42,
    height: 42,
    opacity: 1,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    paddingTop: 15,
  },
  icon: {
    width: 32,
    height: 32,
  },
  textContainer: {
    width: 182,
    height: 40,
    opacity: 1,
    marginTop: 6,
  },
  text: {
    fontWeight: '500',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    color: '#000000',
    opacity: 1,
  },
  button: {
    width: 200,
    minHeight: 30,
    borderRadius: 6,
    backgroundColor: 'rgba(245, 0, 0, 1)',
    opacity: 1,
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
    color: '#FFFFFF',
  },
});

export default ErrorAlertBox;