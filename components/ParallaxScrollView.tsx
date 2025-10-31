import { type PropsWithChildren, type ReactElement, useMemo } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedRef,
  useAnimatedStyle,
  useScrollViewOffset,
} from 'react-native-reanimated';
import { ThemedView } from '@/components/ThemedView';
import { useBottomTabOverflow } from '@/components/ui/TabBarBackground';
import { useColorScheme } from '@/hooks/useColorScheme';

// ============================================================================
// Types
// ============================================================================

type ColorScheme = 'light' | 'dark';

type HeaderBackgroundColor = {
  dark: string;
  light: string;
};

type ParallaxScrollViewProps = PropsWithChildren<{
  headerImage: ReactElement;
  headerBackgroundColor: HeaderBackgroundColor;
}>;

// ============================================================================
// Constants
// ============================================================================

const HEADER_HEIGHT = 250;

const SCROLL_CONFIG = {
  EVENT_THROTTLE: 16,
} as const;

const PARALLAX_CONFIG = {
  TRANSLATE_Y: {
    INPUT_RANGE: [-HEADER_HEIGHT, 0, HEADER_HEIGHT] as const,
    OUTPUT_RANGE: [-HEADER_HEIGHT / 2, 0, HEADER_HEIGHT * 0.75] as const,
  },
  SCALE: {
    INPUT_RANGE: [-HEADER_HEIGHT, 0, HEADER_HEIGHT] as const,
    OUTPUT_RANGE: [2, 1, 1] as const,
  },
} as const;

const SPACING = {
  CONTENT_PADDING: 32,
  CONTENT_GAP: 16,
} as const;

const DEFAULT_COLOR_SCHEME: ColorScheme = 'light';

// ============================================================================
// Component
// ============================================================================

export default function ParallaxScrollView({
  children,
  headerImage,
  headerBackgroundColor,
}: ParallaxScrollViewProps) {
  const colorScheme = useColorScheme() ?? DEFAULT_COLOR_SCHEME;
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const scrollOffset = useScrollViewOffset(scrollRef);
  const bottom = useBottomTabOverflow();

  const headerAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [
        {
          translateY: interpolate(
            scrollOffset.value,
            PARALLAX_CONFIG.TRANSLATE_Y.INPUT_RANGE,
            PARALLAX_CONFIG.TRANSLATE_Y.OUTPUT_RANGE
          ),
        },
        {
          scale: interpolate(
            scrollOffset.value,
            PARALLAX_CONFIG.SCALE.INPUT_RANGE,
            PARALLAX_CONFIG.SCALE.OUTPUT_RANGE
          ),
        },
      ],
    };
  });

  const scrollViewContentStyle = useMemo(
    () => ({ paddingBottom: bottom }),
    [bottom]
  );

  const scrollIndicatorInsets = useMemo(
    () => ({ bottom }),
    [bottom]
  );

  const headerStyle = useMemo(
    () => [
      styles.header,
      { backgroundColor: headerBackgroundColor[colorScheme] },
      headerAnimatedStyle,
    ],
    [headerBackgroundColor, colorScheme, headerAnimatedStyle]
  );

  return (
    <ThemedView style={styles.container}>
      <Animated.ScrollView
        ref={scrollRef}
        scrollEventThrottle={SCROLL_CONFIG.EVENT_THROTTLE}
        scrollIndicatorInsets={scrollIndicatorInsets}
        contentContainerStyle={scrollViewContentStyle}
      >
        <Animated.View style={headerStyle}>
          {headerImage}
        </Animated.View>
        <ThemedView style={styles.content}>{children}</ThemedView>
      </Animated.ScrollView>
    </ThemedView>
  );
}

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    height: HEADER_HEIGHT,
    overflow: 'hidden',
  },
  content: {
    flex: 1,
    padding: SPACING.CONTENT_PADDING,
    gap: SPACING.CONTENT_GAP,
    overflow: 'hidden',
  },
});