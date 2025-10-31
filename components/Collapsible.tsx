import React, { useState, useCallback, useMemo } from 'react';
import { StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { Colors } from '@/constants/Colors';
import { useColorScheme } from '@/hooks/useColorScheme';

type CollapsibleProps = {
  children: React.ReactNode;
  title: string;
};

const ICON_SIZE = 18;
const ICON_WEIGHT = 'medium';
const ACTIVE_OPACITY = 0.8;

const ROTATION_ANGLES = {
  open: '90deg',
  closed: '0deg',
} as const;

const DEFAULT_THEME = 'light';

const getIconColor = (theme: 'light' | 'dark'): string => {
  return theme === 'light' ? Colors.light.icon : Colors.dark.icon;
};

const getIconRotation = (isOpen: boolean): ViewStyle => ({
  transform: [{ rotate: isOpen ? ROTATION_ANGLES.open : ROTATION_ANGLES.closed }],
});

export function Collapsible({ children, title }: CollapsibleProps) {
  const [isOpen, setIsOpen] = useState(false);
  const theme = useColorScheme() ?? DEFAULT_THEME;

  const handleToggle = useCallback(() => {
    setIsOpen((value) => !value);
  }, []);

  const iconColor = useMemo(() => getIconColor(theme), [theme]);
  const iconStyle = useMemo(() => getIconRotation(isOpen), [isOpen]);

  return (
    <ThemedView>
      <TouchableOpacity
        style={styles.heading}
        onPress={handleToggle}
        activeOpacity={ACTIVE_OPACITY}
      >
        <IconSymbol
          name="chevron.right"
          size={ICON_SIZE}
          weight={ICON_WEIGHT}
          color={iconColor}
          style={iconStyle}
        />
        <ThemedText type="defaultSemiBold">{title}</ThemedText>
      </TouchableOpacity>
      {isOpen && <ThemedView style={styles.content}>{children}</ThemedView>}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  content: {
    marginTop: 6,
    marginLeft: 24,
  },
});