import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { IconSymbol } from '@/components/ui/IconSymbol';

type IconName = 'house.fill' | 'mic.fill' | 'brain.head.profile' | 'heart.fill';

type Feature = {
  iconName: IconName;
  iconColor: string;
  label: string;
};

const APP_CONFIG = {
  title: 'Welcome to Aayu',
  description: 'Your AI-powered health companion',
  headerIcon: {
    name: 'house.fill' as IconName,
    size: 48,
    color: '#007AFF',
  },
};

const FEATURES: Feature[] = [
  {
    iconName: 'mic.fill',
    iconColor: '#34C759',
    label: 'Voice Chat',
  },
  {
    iconName: 'brain.head.profile',
    iconColor: '#FF9500',
    label: 'AI Assistant',
  },
  {
    iconName: 'heart.fill',
    iconColor: '#FF3B30',
    label: 'Health Insights',
  },
];

const FEATURE_ICON_SIZE = 24;

type FeatureItemProps = {
  feature: Feature;
};

const FeatureItem = ({ feature }: FeatureItemProps) => (
  <View style={styles.feature}>
    <IconSymbol size={FEATURE_ICON_SIZE} name={feature.iconName} color={feature.iconColor} />
    <ThemedText type="defaultSemiBold">{feature.label}</ThemedText>
  </View>
);

const Header = () => (
  <View style={styles.header}>
    <IconSymbol
      size={APP_CONFIG.headerIcon.size}
      name={APP_CONFIG.headerIcon.name}
      color={APP_CONFIG.headerIcon.color}
    />
    <ThemedText type="title" style={styles.title}>
      {APP_CONFIG.title}
    </ThemedText>
  </View>
);

const Content = () => (
  <View style={styles.content}>
    <ThemedText type="default" style={styles.description}>
      {APP_CONFIG.description}
    </ThemedText>

    <View style={styles.features}>
      {FEATURES.map((feature) => (
        <FeatureItem key={feature.label} feature={feature} />
      ))}
    </View>
  </View>
);

export default function TabOneScreen() {
  return (
    <ThemedView style={styles.container}>
      <Header />
      <Content />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginTop: 60,
    marginBottom: 40,
  },
  title: {
    marginTop: 16,
    textAlign: 'center',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  description: {
    textAlign: 'center',
    marginBottom: 40,
    fontSize: 18,
  },
  features: {
    gap: 20,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
});