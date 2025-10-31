import React from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient, type LinearGradientPoint } from 'expo-linear-gradient';

// ============================================================================
// Types
// ============================================================================

type GradientColors = readonly [string, string];

// ============================================================================
// Constants
// ============================================================================

const GRADIENT_CONFIG = {
  COLORS: ['#e6f2ff', '#ffffff'] as GradientColors,
  START_POINT: { x: 0, y: 0 } as LinearGradientPoint,
  END_POINT: { x: 0, y: 1 } as LinearGradientPoint,
} as const;

// ============================================================================
// Component
// ============================================================================

export default function GradientBackground() {
  return (
    <View style={styles.container}>
      <LinearGradient
        colors={GRADIENT_CONFIG.COLORS}
        style={styles.gradient}
        start={GRADIENT_CONFIG.START_POINT}
        end={GRADIENT_CONFIG.END_POINT}
      />
    </View>
  );
}

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  gradient: {
    flex: 1,
  },
});