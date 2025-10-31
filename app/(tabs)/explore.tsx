import { StyleSheet, Image, Platform } from 'react-native';

import { Collapsible } from '@/components/Collapsible';
import { ExternalLink } from '@/components/ExternalLink';
import ParallaxScrollView from '@/components/ParallaxScrollView';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { IconSymbol } from '@/components/ui/IconSymbol';

const HEADER_CONFIG = {
  backgroundColor: { light: '#D0D0D0', dark: '#353636' },
  iconSize: 310,
  iconColor: '#808080',
  iconName: 'chevron.left.forwardslash.chevron.right' as const,
};

const LEARN_MORE_LINKS = {
  routing: 'https://docs.expo.dev/router/introduction',
  images: 'https://reactnative.dev/docs/images',
  fonts: 'https://docs.expo.dev/versions/latest/sdk/font',
  colorThemes: 'https://docs.expo.dev/develop/user-interface/color-themes/',
};

type CollapsibleSectionProps = {
  title: string;
  children: React.ReactNode;
};

const CollapsibleSection = ({ title, children }: CollapsibleSectionProps) => (
  <Collapsible title={title}>{children}</Collapsible>
);

const LearnMoreLink = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <ExternalLink href={href}>
    <ThemedText type="link">{children}</ThemedText>
  </ExternalLink>
);

const InlineCode = ({ children }: { children: string }) => (
  <ThemedText type="defaultSemiBold">{children}</ThemedText>
);

export default function TabTwoScreen() {
  const renderFileBasedRoutingSection = () => (
    <CollapsibleSection title="File-based routing">
      <ThemedText>
        This app has two screens: <InlineCode>app/(tabs)/index.tsx</InlineCode> and{' '}
        <InlineCode>app/(tabs)/explore.tsx</InlineCode>
      </ThemedText>
      <ThemedText>
        The layout file in <InlineCode>app/(tabs)/_layout.tsx</InlineCode> sets up the tab
        navigator.
      </ThemedText>
      <LearnMoreLink href={LEARN_MORE_LINKS.routing}>Learn more</LearnMoreLink>
    </CollapsibleSection>
  );

  const renderPlatformSupportSection = () => (
    <CollapsibleSection title="Android, iOS, and web support">
      <ThemedText>
        You can open this project on Android, iOS, and the web. To open the web version, press{' '}
        <InlineCode>w</InlineCode> in the terminal running this project.
      </ThemedText>
    </CollapsibleSection>
  );

  const renderImagesSection = () => (
    <CollapsibleSection title="Images">
      <ThemedText>
        For static images, you can use the <InlineCode>@2x</InlineCode> and{' '}
        <InlineCode>@3x</InlineCode> suffixes to provide files for different screen densities
      </ThemedText>
      <Image
        source={require('@/assets/images/react-logo.png')}
        style={styles.reactLogo}
      />
      <LearnMoreLink href={LEARN_MORE_LINKS.images}>Learn more</LearnMoreLink>
    </CollapsibleSection>
  );

  const renderCustomFontsSection = () => (
    <CollapsibleSection title="Custom fonts">
      <ThemedText>
        Open <InlineCode>app/_layout.tsx</InlineCode> to see how to load{' '}
        <ThemedText style={styles.customFont}>custom fonts such as this one.</ThemedText>
      </ThemedText>
      <LearnMoreLink href={LEARN_MORE_LINKS.fonts}>Learn more</LearnMoreLink>
    </CollapsibleSection>
  );

  const renderThemeSection = () => (
    <CollapsibleSection title="Light and dark mode components">
      <ThemedText>
        This template has light and dark mode support. The <InlineCode>useColorScheme()</InlineCode>{' '}
        hook lets you inspect what the user's current color scheme is, and so you can adjust UI
        colors accordingly.
      </ThemedText>
      <LearnMoreLink href={LEARN_MORE_LINKS.colorThemes}>Learn more</LearnMoreLink>
    </CollapsibleSection>
  );

  const renderAnimationsSection = () => (
    <CollapsibleSection title="Animations">
      <ThemedText>
        This template includes an example of an animated component. The{' '}
        <InlineCode>components/HelloWave.tsx</InlineCode> component uses the powerful{' '}
        <InlineCode>react-native-reanimated</InlineCode> library to create a waving hand animation.
      </ThemedText>
      {Platform.OS === 'ios' && (
        <ThemedText>
          The <InlineCode>components/ParallaxScrollView.tsx</InlineCode> component provides a
          parallax effect for the header image.
        </ThemedText>
      )}
    </CollapsibleSection>
  );

  return (
    <ParallaxScrollView
      headerBackgroundColor={HEADER_CONFIG.backgroundColor}
      headerImage={
        <IconSymbol
          size={HEADER_CONFIG.iconSize}
          color={HEADER_CONFIG.iconColor}
          name={HEADER_CONFIG.iconName}
          style={styles.headerImage}
        />
      }
    >
      <ThemedView style={styles.titleContainer}>
        <ThemedText type="title">Explore</ThemedText>
      </ThemedView>
      <ThemedText>This app includes example code to help you get started.</ThemedText>
      
      {renderFileBasedRoutingSection()}
      {renderPlatformSupportSection()}
      {renderImagesSection()}
      {renderCustomFontsSection()}
      {renderThemeSection()}
      {renderAnimationsSection()}
    </ParallaxScrollView>
  );
}

const styles = StyleSheet.create({
  headerImage: {
    color: '#808080',
    bottom: -90,
    left: -35,
    position: 'absolute',
  },
  titleContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  reactLogo: {
    alignSelf: 'center',
  },
  customFont: {
    fontFamily: 'SpaceMono',
  },
});