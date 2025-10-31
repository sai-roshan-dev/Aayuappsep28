import { Tabs } from 'expo-router';
import React from 'react';
import { Platform } from 'react-native';

import { HapticTab } from '@/components/HapticTab';
import { IconSymbol } from '@/components/ui/IconSymbol';
import TabBarBackground from '@/components/ui/TabBarBackground';
import { Colors } from '@/constants/Colors';
import { useColorScheme } from '@/hooks/useColorScheme';

type TabIconProps = {
  color: string;
};

type IconName = 'house.fill' | 'paperplane.fill';

const ICON_SIZE = 28;

const tabScreens = [
  {
    name: 'index' as const,
    title: 'Home',
    iconName: 'house.fill' as IconName,
  },
  {
    name: 'explore' as const,
    title: 'Explore',
    iconName: 'paperplane.fill' as IconName,
  },
] as const;

export default function TabLayout() {
  const colorScheme = useColorScheme();

  const getTabBarStyle = () => {
    if (Platform.OS === 'ios') {
      return {
        position: 'absolute' as const,
      };
    }
    return {};
  };

  const renderTabIcon = (iconName: IconName) => ({ color }: TabIconProps) => (
    <IconSymbol size={ICON_SIZE} name={iconName} color={color} />
  );

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors[colorScheme ?? 'light'].tint,
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarBackground: TabBarBackground,
        tabBarStyle: getTabBarStyle(),
      }}
    >
      {tabScreens.map((screen) => (
        <Tabs.Screen
          key={screen.name}
          name={screen.name}
          options={{
            title: screen.title,
            tabBarIcon: renderTabIcon(screen.iconName),
          }}
        />
      ))}
    </Tabs>
  );
}