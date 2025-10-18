import React, { useEffect, useRef } from 'react';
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

interface UnsavedChangesModalProps {
  visible: boolean;
  onDiscard: () => void;
  onSave: () => void;
}

const UnsavedChangesModal: React.FC<UnsavedChangesModalProps> = ({
  visible,
  onDiscard,
  onSave,
}) => {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const { t } = useLanguage();

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(scaleAnim, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      onRequestClose={onDiscard}
    >
      <Animated.View
        style={[
          styles.backdrop,
          {
            opacity: fadeAnim,
          },
        ]}
      >
        <TouchableOpacity
          style={styles.backdropTouchable}
          activeOpacity={1}
          //onPress={onDiscard}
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
              source={require('../assets/images/unsavedicon.png')}
              style={{ width: 32, height: 32, tintColor: '#4F46E5' }}
            />
          </View>

          {/* Text Section - NOW WITH TRANSLATION */}
          <View style={styles.textContainer}>
            <ThemedText style={styles.descriptionText}>
              {t('unsaved_changes_modal_message')}
            </ThemedText>
          </View>

          {/* Buttons Section - NOW WITH TRANSLATION */}
          <View style={styles.buttonsContainer}>
            <TouchableOpacity
              style={styles.discardButton}
              onPress={onDiscard}
              activeOpacity={0.7}
            >
              <ThemedText style={styles.discardButtonText}>{t('discard_changes')}</ThemedText>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.saveButton}
              onPress={onSave}
              activeOpacity={0.7}
            >
              <ThemedText style={styles.saveButtonText}>{t('save')}</ThemedText>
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
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backdropTouchable: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
    width: Dimensions.get('window').width * 0.75,
    maxWidth: 400,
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
    width: 42,
    height: 42,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  textContainer: {
    width: 182,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  descriptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000000',
    textAlign: 'center',
    lineHeight: 20,
  },
  buttonsContainer: {
    flexDirection: 'row',
    width: 182,
    height: 30,
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  discardButton: {
    width: 110,
    height: 36,
    backgroundColor: '#F50000',
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  discardButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  saveButton: {
    width: 110,
    height: 36,
    backgroundColor: '#4F46E5',
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
});

export default UnsavedChangesModal;