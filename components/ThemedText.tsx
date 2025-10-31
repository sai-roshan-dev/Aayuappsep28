import { useMemo } from 'react';
import { Text, type TextProps, type TextStyle } from 'react-native';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useTextSize } from '@/context/TextSettingsContext';

// ============================================================================
// Types
// ============================================================================

type TextSizeType = 'Small' | 'Medium' | 'Large';
type TextVariant = 'default' | 'title' | 'defaultSemiBold' | 'subtitle' | 'link';

export type ThemedTextProps = TextProps & {
  lightColor?: string;
  darkColor?: string;
  type?: TextVariant;
};

interface FontSizeConfig {
  fontSize: number;
  lineHeight?: number;
  fontWeight?: TextStyle['fontWeight'];
  color?: string;
}

// ============================================================================
// Constants
// ============================================================================

const TEXT_SIZE_MULTIPLIERS: Record<TextSizeType, number> = {
  Small: 0.85,
  Medium: 1,
  Large: 1.2,
} as const;

const BASE_FONT_SIZES = {
  DEFAULT: 16,
  TITLE: 32,
  SUBTITLE: 20,
  LINK: 16,
} as const;

const BASE_LINE_HEIGHTS = {
  DEFAULT: 24,
  TITLE: 32,
  LINK: 30,
} as const;

const FONT_WEIGHTS = {
  NORMAL: 'normal' as const,
  SEMI_BOLD: '600' as const,
  BOLD: 'bold' as const,
} as const;

const COLORS = {
  LINK: '#0a7ea4',
} as const;

const DEFAULT_TEXT_SIZE: TextSizeType = 'Medium';
const DEFAULT_TEXT_TYPE: TextVariant = 'default';

// ============================================================================
// Helper Functions
// ============================================================================

const getTextSizeMultiplier = (textSize: TextSizeType): number => {
  return TEXT_SIZE_MULTIPLIERS[textSize] || TEXT_SIZE_MULTIPLIERS[DEFAULT_TEXT_SIZE];
};

const calculateScaledValue = (baseValue: number, scale: number): number => {
  return baseValue * scale;
};

const getTextStyleForType = (
  type: TextVariant,
  scale: number
): FontSizeConfig | null => {
  switch (type) {
    case 'default':
      return {
        fontSize: calculateScaledValue(BASE_FONT_SIZES.DEFAULT, scale),
        lineHeight: calculateScaledValue(BASE_LINE_HEIGHTS.DEFAULT, scale),
      };
    
    case 'title':
      return {
        fontSize: calculateScaledValue(BASE_FONT_SIZES.TITLE, scale),
        lineHeight: calculateScaledValue(BASE_LINE_HEIGHTS.TITLE, scale),
        fontWeight: FONT_WEIGHTS.BOLD,
      };
    
    case 'defaultSemiBold':
      return {
        fontSize: calculateScaledValue(BASE_FONT_SIZES.DEFAULT, scale),
        lineHeight: calculateScaledValue(BASE_LINE_HEIGHTS.DEFAULT, scale),
        fontWeight: FONT_WEIGHTS.SEMI_BOLD,
      };
    
    case 'subtitle':
      return {
        fontSize: calculateScaledValue(BASE_FONT_SIZES.SUBTITLE, scale),
        fontWeight: FONT_WEIGHTS.BOLD,
      };
    
    case 'link':
      return {
        fontSize: calculateScaledValue(BASE_FONT_SIZES.LINK, scale),
        lineHeight: calculateScaledValue(BASE_LINE_HEIGHTS.LINK, scale),
        color: COLORS.LINK,
      };
    
    default:
      return null;
  }
};

// ============================================================================
// Component
// ============================================================================

export function ThemedText({
  style,
  lightColor,
  darkColor,
  type = DEFAULT_TEXT_TYPE,
  ...rest
}: ThemedTextProps) {
  const color = useThemeColor({ light: lightColor, dark: darkColor }, 'text');
  const { textSize } = useTextSize();

  const scale = useMemo(
    () => getTextSizeMultiplier(textSize as TextSizeType),
    [textSize]
  );

  const typeStyle = useMemo(
    () => getTextStyleForType(type, scale),
    [type, scale]
  );

  const combinedStyle = useMemo(
    () => [
      { color },
      typeStyle,
      style,
    ],
    [color, typeStyle, style]
  );

  return <Text style={combinedStyle} {...rest} />;
}