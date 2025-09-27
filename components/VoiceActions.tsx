import React, { useEffect, useRef, useState, useMemo } from 'react';
import { View, TouchableOpacity, StyleSheet, useColorScheme, Animated, Easing, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as Animatable from 'react-native-animatable';
import { TextSizeType } from '@/context/TextSettingsContext';

type Props = {
  status: 'idle' | 'listening' | 'mic-off' | 'connecting' | 'speaking';
  permissionStatus?: string;
  microphonePermission?: boolean;
  onMicToggle: () => void;
  textSize?: TextSizeType;
  getFontSize?: () => number;
};

export default function VoiceActions({ 
  status, 
  permissionStatus, 
  microphonePermission, 
  onMicToggle,
  textSize = 'Medium',
  getFontSize 
}: Props) {
  const [active, setActive] = useState<'comments' | 'mic' | 'settings' | null>(null);
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const scale = useRef(new Animated.Value(1)).current;

  console.log('📏 VoiceActions received textSize:', textSize);
  console.log('📏 VoiceActions received fontSize:', getFontSize?.());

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
      small: 0.85,
      medium: 1.0,
      large: 1.15,
    };

    const textMultiplier = textMultipliers[textSize];
    const deviceMultiplier = deviceMultipliers[deviceSize];
    const finalMultiplier = textMultiplier * deviceMultiplier;

    console.log('📐 VoiceActions scaling:', {
      textSize,
      deviceSize,
      textMultiplier,
      deviceMultiplier,
      finalMultiplier
    });

    // All measurements scale proportionally
    return {
      // Main container
      wrapperWidth: Math.round(262 * finalMultiplier),
      wrapperHeight: Math.round(48 * finalMultiplier),
      borderRadius: Math.round(24 * finalMultiplier),
      
      // Icon circles
      iconCircle: Math.round(40 * finalMultiplier),
      iconSize: Math.round(20 * finalMultiplier),
      
      // Mic structure - maintaining exact proportional relationships
      outerRing: Math.round(80 * finalMultiplier),
      staticRing: Math.round(70 * finalMultiplier),
      innerCircle: Math.round(56 * finalMultiplier),
      micIconSize: Math.round(26 * finalMultiplier),
      
      // Fixed positioning offsets (exact half of dimensions)
      outerRingSize: 80 * finalMultiplier,
      staticRingSize: 70 * finalMultiplier,
      
      // Spacing - optimized for better bottom spacing
      sideSpacing: Math.round(4 * finalMultiplier),
      marginTop: Math.round(131 * Math.max(0.65, 1.4 - finalMultiplier * 0.4)),
      
      // Shadow
      shadowRadius: Math.round(15 * finalMultiplier),
    };
  }, [textSize, deviceSize]);

  // Dynamic styles
  const dynamicStyles = useMemo(() => StyleSheet.create({
    wrapper: {
      alignItems: 'center',
      marginTop: dynamicSizes.marginTop,
    },
    iconRow: {
      width: dynamicSizes.wrapperWidth,
      height: dynamicSizes.wrapperHeight,
      backgroundColor: '#FFFFFF',
      borderRadius: dynamicSizes.borderRadius,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
      shadowColor: '#4F46E5',
      shadowOffset: {
        width: 0,
        height: 0,
      },
      shadowOpacity: 0.32,
      shadowRadius: dynamicSizes.shadowRadius,
      elevation: 15,
    },
    iconCircle: {
      width: dynamicSizes.iconCircle,
      height: dynamicSizes.iconCircle,
      borderRadius: 9999,
      backgroundColor: '#4F46E5',
      alignItems: 'center',
      justifyContent: 'center',
      position: 'absolute',
      aspectRatio: 1,
    },
    chatIcon: {
      left: dynamicSizes.sideSpacing,
    },
    settingsIcon: {
      right: dynamicSizes.sideSpacing,
    },
    // Fixed outer ring positioning - using transform instead of margins
    outerWaveRing: {
      position: 'absolute',
      left: '50%',
      top: '50%',
      width: dynamicSizes.outerRingSize,
      height: dynamicSizes.outerRingSize,
      transform: [
        { translateX: -dynamicSizes.outerRingSize / 2 },
        { translateY: -dynamicSizes.outerRingSize / 2 }
      ],
      borderRadius: dynamicSizes.outerRingSize / 2,
      backgroundColor: '#4F46E51A',
      aspectRatio: 1,
    },
    staticRing: {
      position: 'absolute',
      left: '50%',
      top: '50%',
      width: dynamicSizes.staticRingSize,
      height: dynamicSizes.staticRingSize,
      transform: [
        { translateX: -dynamicSizes.staticRingSize / 2 },
        { translateY: -dynamicSizes.staticRingSize / 2 }
      ],
      borderRadius: dynamicSizes.staticRingSize / 2,
      backgroundColor: '#4F46E51A',
      alignItems: 'center',
      justifyContent: 'center',
      aspectRatio: 1,
    },
    blueCircle: {
      width: dynamicSizes.innerCircle,
      height: dynamicSizes.innerCircle,
      borderRadius: 9999,
      backgroundColor: '#4F46E5',
      alignItems: 'center',
      justifyContent: 'center',
      aspectRatio: 1,
    },
    micTouchArea: {
      width: dynamicSizes.innerCircle,
      height: dynamicSizes.innerCircle,
      borderRadius: 9999,
      alignItems: 'center',
      justifyContent: 'center',
      aspectRatio: 1,
    },
  }), [dynamicSizes]);

  const handleCommentsPress = () => {
    setActive('comments');
    router.push('/history');
  };

  const handleMicToggle = () => {
    setActive('mic');
    onMicToggle();
  };

  const handleSettingsPress = () => {
    setActive('settings');
    router.push('/settings');
  };

  const isMicOff = permissionStatus === 'undetermined' || permissionStatus === 'denied';
  const AnimatedRing = isMicOff ? Animatable.View : View;

  useEffect(() => {
    if (!isMicOff) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, {
          toValue: 1.05,
          duration: 800,
          easing: Easing.out(Easing.circle),
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 1,
          duration: 800,
          easing: Easing.in(Easing.circle),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isMicOff]);

  console.log('🎯 VoiceActions rendering with sizes:', dynamicSizes);

  return (
    <View style={dynamicStyles.wrapper}>
      <View style={dynamicStyles.iconRow}>
        {/* Chat Icon */}
        <TouchableOpacity onPress={handleCommentsPress} style={[dynamicStyles.iconCircle, dynamicStyles.chatIcon]}>
          <Ionicons
            name={active === 'comments' ? 'chatbubble-ellipses' : 'chatbubble-outline'}
            size={dynamicSizes.iconSize}
            color="white"
          />
        </TouchableOpacity>

        {/* Mic Structure */}
        {/* Outer Ring with Wave Animation */}
        <AnimatedRing
          animation={isMicOff ? 'pulse' : undefined}
          iterationCount="infinite"
          duration={1600}
          easing="ease-out"
          style={dynamicStyles.outerWaveRing}
        />

        {/* Static Ring */}
        <View style={dynamicStyles.staticRing}>
          {/* Blue Circle */}
          <View style={dynamicStyles.blueCircle}>
            {/* Mic Icon */}
            <TouchableOpacity onPress={handleMicToggle} style={dynamicStyles.micTouchArea}>
              <Ionicons
                name={permissionStatus === 'granted' ? 'mic-outline' : 'mic-off-outline'}
                size={dynamicSizes.micIconSize}
                color="white"
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Settings Icon */}
        <TouchableOpacity onPress={handleSettingsPress} style={[dynamicStyles.iconCircle, dynamicStyles.settingsIcon]}>
          <Ionicons
            name={active === 'settings' ? 'settings' : 'settings-outline'}
            size={dynamicSizes.iconSize}
            color="white"
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}