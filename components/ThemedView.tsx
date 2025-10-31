import { useMemo } from 'react';
import { View, type ViewProps } from 'react-native';
import { useThemeColor } from '@/hooks/useThemeColor';

// ============================================================================
// Types
// ============================================================================

export type ThemedViewProps = ViewProps & {
  lightColor?: string;
  darkColor?: string;
};

// ============================================================================
// Component
// ============================================================================

export function ThemedView({ 
  style, 
  lightColor, 
  darkColor, 
  ...otherProps 
}: ThemedViewProps) {
  const backgroundColor = useThemeColor(
    { light: lightColor, dark: darkColor }, 
    'background'
  );

  const combinedStyle = useMemo(
    () => [{ backgroundColor }, style],
    [backgroundColor, style]
  );

  return <View style={combinedStyle} {...otherProps} />;
}