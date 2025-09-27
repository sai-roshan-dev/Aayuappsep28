import React, { useMemo, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Dimensions, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Animatable from 'react-native-animatable';
import { TextSizeType } from '@/context/TextSettingsContext';

// TypeScript type definitions
type Status = 'idle' | 'listening' | 'mic-off' | 'connecting' | 'speaking';

interface Props {
  status: Status;
  language?: string;
  microphonePermission?: boolean;
  textSize?: TextSizeType;
  getFontSize?: () => number;
}

// ChatGPT-style morphing circle component
const ChatGPTBlob: React.FC<{ size: number }> = ({ size }) => {
  // Animated values for smooth effects
  const pulseScale = useRef(new Animated.Value(1)).current;
  const gradientRotation = useRef(new Animated.Value(0)).current;
  const innerRipple1 = useRef(new Animated.Value(0.3)).current;
  const innerRipple2 = useRef(new Animated.Value(0.3)).current;
  const innerRipple3 = useRef(new Animated.Value(0.3)).current;
  const rippleOpacity1 = useRef(new Animated.Value(0.4)).current;
  const rippleOpacity2 = useRef(new Animated.Value(0.4)).current;
  const rippleOpacity3 = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    // Main breathing/pulsing animation
    const createPulseAnimation = () => {
      return Animated.loop(
        Animated.sequence([
          Animated.timing(pulseScale, {
            toValue: 1.15,
            duration: 2000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseScale, {
            toValue: 0.95,
            duration: 1800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseScale, {
            toValue: 1.08,
            duration: 1600,
            useNativeDriver: true,
          }),
          Animated.timing(pulseScale, {
            toValue: 1,
            duration: 1400,
            useNativeDriver: true,
          }),
        ])
      );
    };

    // Gradient rotation animation
    const createRotationAnimation = () => {
      return Animated.loop(
        Animated.timing(gradientRotation, {
          toValue: 1,
          duration: 4000,
          useNativeDriver: true,
        })
      );
    };

    // Inner ripple animations with different timing
    const createRippleAnimation = (animValue: Animated.Value, opacityValue: Animated.Value, delay: number) => {
      return Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.parallel([
            Animated.timing(animValue, {
              toValue: 0.8,
              duration: 1200,
              useNativeDriver: true,
            }),
            Animated.timing(opacityValue, {
              toValue: 0.8,
              duration: 1200,
              useNativeDriver: true,
            }),
          ]),
          Animated.parallel([
            Animated.timing(animValue, {
              toValue: 0.2,
              duration: 1000,
              useNativeDriver: true,
            }),
            Animated.timing(opacityValue, {
              toValue: 0.1,
              duration: 1000,
              useNativeDriver: true,
            }),
          ]),
          Animated.parallel([
            Animated.timing(animValue, {
              toValue: 0.6,
              duration: 800,
              useNativeDriver: true,
            }),
            Animated.timing(opacityValue, {
              toValue: 0.5,
              duration: 800,
              useNativeDriver: true,
            }),
          ]),
        ])
      );
    };

    // Start all animations
    createPulseAnimation().start();
    createRotationAnimation().start();
    createRippleAnimation(innerRipple1, rippleOpacity1, 0).start();
    createRippleAnimation(innerRipple2, rippleOpacity2, 400).start();
    createRippleAnimation(innerRipple3, rippleOpacity3, 800).start();

    return () => {
      pulseScale.stopAnimation();
      gradientRotation.stopAnimation();
      innerRipple1.stopAnimation();
      innerRipple2.stopAnimation();
      innerRipple3.stopAnimation();
      rippleOpacity1.stopAnimation();
      rippleOpacity2.stopAnimation();
      rippleOpacity3.stopAnimation();
    };
  }, []);

  // Convert rotation value to degrees
  const rotationInterpolate = gradientRotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
      {/* Outer glow layer */}
      <Animated.View
        style={[
          styles.chatGPTLayer,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            transform: [
              { scale: pulseScale },
              { rotate: rotationInterpolate },
              { scale: 1.1 },
            ],
            opacity: 0.6,
            position: 'absolute',
          },
        ]}
      >
        <LinearGradient
          colors={['#4F46E5', '#6C63FF', '#8B5FE6', '#4F46E5']}
          style={[styles.gradientFill, { borderRadius: size / 2 }]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        />
      </Animated.View>

      {/* Main circle */}
      <Animated.View
        style={[
          styles.chatGPTLayer,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            transform: [
              { scale: pulseScale },
              { rotate: rotationInterpolate },
            ],
            position: 'absolute',
          },
        ]}
      >
        <LinearGradient
          colors={['#4F46E5', '#6C63FF', '#8B5FE6', '#4F46E5']}
          style={[styles.gradientFill, { borderRadius: size / 2 }]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        />
      </Animated.View>

      {/* Inner wave ripples */}
      <Animated.View
        style={[
          styles.innerRipple,
          {
            width: size * 0.6,
            height: size * 0.6,
            borderRadius: (size * 0.6) / 2,
            transform: [{ scale: innerRipple1 }],
            opacity: rippleOpacity1,
            position: 'absolute',
          },
        ]}
      />
      
      <Animated.View
        style={[
          styles.innerRipple,
          {
            width: size * 0.7,
            height: size * 0.7,
            borderRadius: (size * 0.7) / 2,
            transform: [{ scale: innerRipple2 }],
            opacity: rippleOpacity2,
            position: 'absolute',
          },
        ]}
      />
      
      <Animated.View
        style={[
          styles.innerRipple,
          {
            width: size * 0.5,
            height: size * 0.5,
            borderRadius: (size * 0.5) / 2,
            transform: [{ scale: innerRipple3 }],
            opacity: rippleOpacity3,
            position: 'absolute',
          },
        ]}
      />
    </View>
  );
};

export default function VoiceBubble({ 
  status, 
  language, 
  microphonePermission,
  textSize = 'Medium',
  getFontSize 
}: Props): JSX.Element {
  
  console.log('✅ Language received in VoiceBubble:', language);
  console.log('📏 VoiceBubble received textSize:', textSize);
  console.log('📏 VoiceBubble received fontSize:', getFontSize?.());
  
  const currentLanguage = language || 'English';
  
  // Device size detection
  const screenWidth = Dimensions.get('window').width;
  const deviceSize = useMemo(() => {
    if (screenWidth < 375) return 'small';
    if (screenWidth > 414) return 'large';
    return 'medium';
  }, [screenWidth]);

  // Dynamic sizing calculation
  const dynamicSizes = useMemo(() => {
    // Text size multiplier
    const textMultipliers = {
      Small: 0.875,
      Medium: 1.0,
      Large: 1.125,
    };

    // Device size multiplier
    const deviceMultipliers = {
      small: 0.9,
      medium: 1.0,
      large: 1.1,
    };

    const textMultiplier = textMultipliers[textSize];
    const deviceMultiplier = deviceMultipliers[deviceSize];
    const finalMultiplier = textMultiplier * deviceMultiplier;

    console.log('📐 VoiceBubble scaling:', {
      textSize,
      deviceSize,
      textMultiplier,
      deviceMultiplier,
      finalMultiplier
    });

    // All measurements scale proportionally
    return {
      // Container dimensions
      bubbleWrapperSize: Math.round(300 * finalMultiplier),
      bubbleSize: Math.round(190 * finalMultiplier),
      bubbleRadius: Math.round(95 * finalMultiplier),
      wrapperRadius: Math.round(150 * finalMultiplier),
      
      // Content dimensions
      contentSize: Math.round(190 * finalMultiplier),
      chatGPTSize: Math.round(180 * finalMultiplier), // Slightly smaller for better fit
      
      // Text sizing
      fontSize: Math.round(20 * finalMultiplier),
      
      // Mic placeholder
      micSize: Math.round(64 * finalMultiplier),
      micRadius: Math.round(32 * finalMultiplier),
      
      // Positioning and spacing - optimized for better top space usage
      paddingTop: Math.round(30 * finalMultiplier),
      marginTop: Math.round(97 * Math.max(0.7, 1.3 - finalMultiplier * 0.3)),
      
      // Shadow properties
      shadowRadius: Math.round(24 * finalMultiplier),
      textShadowRadius: Math.round(8 * finalMultiplier),
    };
  }, [textSize, deviceSize]);

  // Dynamic styles
  const dynamicStyles = useMemo(() => StyleSheet.create({
    container: {
      justifyContent: 'center',
      alignItems: 'center',
      position: 'relative',
      paddingTop: dynamicSizes.paddingTop,
      marginTop: dynamicSizes.marginTop,
    },
    bubbleWrapper: {
      width: dynamicSizes.bubbleWrapperSize,
      height: dynamicSizes.bubbleWrapperSize,
      borderRadius: dynamicSizes.wrapperRadius,
      justifyContent: 'center',
      alignItems: 'center',
      position: 'absolute',
    },
    bubble: {
      width: dynamicSizes.bubbleSize,
      height: dynamicSizes.bubbleSize,
      borderRadius: dynamicSizes.bubbleRadius,
      shadowColor: '#6963e7aa',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.35,
      shadowRadius: dynamicSizes.shadowRadius,
      elevation: 24,
      backgroundColor: 'rgba(79,70,229,0.2)',
    },
    content: {
      justifyContent: 'center',
      alignItems: 'center',
      width: dynamicSizes.contentSize,
      height: dynamicSizes.contentSize,
    },
    text: {
      fontSize: dynamicSizes.fontSize,
      fontWeight: '600',
      color: '#ffffff',
      textShadowColor: '#4F46E5AA',
      textShadowOffset: { width: 0, height: 2 },
      textShadowRadius: dynamicSizes.textShadowRadius,
      textAlign: 'center',
    },
    micIconWrapper: {
      justifyContent: 'center',
      alignItems: 'center',
    },
    placeholderMic: {
      width: dynamicSizes.micSize,
      height: dynamicSizes.micSize,
      borderRadius: dynamicSizes.micRadius,
      backgroundColor: '#6C63FF',
    },
  }), [dynamicSizes]);
  
  const showChatGPTAnimation: boolean = status === 'speaking';
  const shouldAnimate: boolean = status === 'listening';
  
  const getText = (): string => {
    if (currentLanguage === 'Hindi' || currentLanguage === 'hi') {
      switch (status) {
        case 'connecting': return 'कनेक्ट हो रहा है...';
        case 'listening': return 'सुन रहा है...';
        case 'speaking': return '';
        case 'idle': return 'बोलने के लिए टैप करें';
        case 'mic-off': return 'माइक बंद है';
        default: return '';
      }
    }

    switch (status) {
      case 'connecting': return 'Connecting...';
      case 'listening': return 'Listening..';
      case 'speaking': return '';
      case 'idle': return 'Tap to Speak';
      case 'mic-off': return 'Mic Off';
      default: return '';
    }
  };

  console.log('🎯 VoiceBubble rendering with sizes:', dynamicSizes);

  return (
    <View style={dynamicStyles.container}>
      <View style={dynamicStyles.bubbleWrapper}>
        <LinearGradient
          colors={['#4F46E5', '#6C63FF', 'rgba(79,70,229,0.2)']}
          style={dynamicStyles.bubble}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
        />
      </View>

      <View style={dynamicStyles.content}>
        {showChatGPTAnimation ? (
          <ChatGPTBlob size={dynamicSizes.chatGPTSize} />
        ) : shouldAnimate ? (
          <Animatable.View
            animation={{
              0: { transform: [{ scale: 1 }] },
              0.25: { transform: [{ scale: 1.1 }] },
              0.5: { transform: [{ scale: 1.2 }] },
              0.75: { transform: [{ scale: 1.1 }] },
              1: { transform: [{ scale: 1 }] },
            }}
            duration={1400}
            easing="easeInOut"
            iterationCount="infinite"
            style={dynamicStyles.micIconWrapper}
          >
            <View style={dynamicStyles.placeholderMic} />
          </Animatable.View>
        ) : (
          <Text style={dynamicStyles.text}>{getText()}</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chatGPTLayer: {
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 25,
    elevation: 15,
  },
  gradientFill: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  innerRipple: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    shadowColor: 'rgba(255, 255, 255, 0.5)',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 10,
    elevation: 5,
  },
});