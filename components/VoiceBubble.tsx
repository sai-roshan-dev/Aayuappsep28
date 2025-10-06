import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Animatable from 'react-native-animatable';
import { TextSizeType } from '@/context/TextSettingsContext';
import MicGradientIcon from './ui/MicIcon';

// TypeScript type definitions
type Status = 'idle' | 'listening' | 'mic-off' | 'connecting' | 'speaking';

interface Props {
  status: Status;
  language?: string;
  microphonePermission?: boolean;
  textSize?: TextSizeType;
  getFontSize?: () => number;
}

// Reference version pulse rings component for listening state
const ListeningPulseRings: React.FC<{ sizes: any; shouldAnimate: boolean }> = ({ sizes, shouldAnimate }) => {
  if (!shouldAnimate) return null;

  const OuterRing = ({ size, delay = 0 }: { size: number; delay?: number }) => (
    <Animatable.View
      animation={{
        0: {
          opacity: 0.7,
          transform: [{ scale: 1 }, { rotateX: '0deg' }],
        },
        1: {
          opacity: 0,
          transform: [{ scale: 2.0 }, { rotateX: '10deg' }],
        },
      }}
      iterationCount="infinite"
      duration={2000}
      delay={delay}
      easing="ease-out"
      style={[
        styles.pulseRing,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          position: 'absolute',
        },
      ]}
    />
  );

  return (
    <>
      <OuterRing size={sizes.pulseRing1} delay={0} />
      <OuterRing size={sizes.pulseRing2} delay={400} />
      <OuterRing size={sizes.pulseRing3} delay={800} />
    </>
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
      
      // Pulse rings (optimized sizes to stay within screen bounds)
      pulseRing1: Math.round(110 * finalMultiplier),
      pulseRing2: Math.round(140 * finalMultiplier),
      pulseRing3: Math.round(170 * finalMultiplier),
      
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
      shadowColor: '#4F46E5',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.4,
      shadowRadius: dynamicSizes.shadowRadius,
      elevation: 28,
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
      {/* Reference version pulse rings for listening state */}
      <ListeningPulseRings sizes={dynamicSizes} shouldAnimate={shouldAnimate} />

      <View style={dynamicStyles.bubbleWrapper}>
        <LinearGradient
          colors={['#4F46E5', '#6C63FF', 'rgba(79,70,229,0.2)']}
          style={dynamicStyles.bubble}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
        />
      </View>

      <View style={dynamicStyles.content}>
        {shouldAnimate ? (
          // Reference version breathing animation - more dramatic
          <Animatable.View
            animation={{
              0: { transform: [{ scale: 1 }] },
              0.25: { transform: [{ scale: 1.15 }] },
              0.5: { transform: [{ scale: 1.3 }] },
              0.75: { transform: [{ scale: 1.15 }] },
              1: { transform: [{ scale: 1 }] },
            }}
            duration={1400}
            easing="ease-in-out"
            iterationCount="infinite"
            style={dynamicStyles.micIconWrapper}
          >
            <MicGradientIcon size={dynamicSizes.micSize} />
          </Animatable.View>
        ) : (
          <Text style={dynamicStyles.text}>{getText()}</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Reference version pulse ring styles - light blue theme
  pulseRing: {
    backgroundColor: '#d2ebff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
});