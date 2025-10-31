import React, { useState, useMemo, useRef, useCallback } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, Dimensions, ImageSourcePropType } from 'react-native';
import { useRouter } from 'expo-router';
import SwiperFlatList from 'react-native-swiper-flatlist';

import { useLanguage } from '@/context/LanguageContext';
import { useTextSize } from '@/context/TextSettingsContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type TextSizeType = 'Small' | 'Medium' | 'Large';

type OnboardingScreen = {
  key: string;
  title: string;
  description: string;
  image: ImageSourcePropType;
};

type FontSizeCalculation = {
  fontSize: number;
  lineHeight: number;
};

type FontSizes = {
  title: FontSizeCalculation;
  subtitle: FontSizeCalculation;
  body: FontSizeCalculation;
};

type ImageDimensions = {
  width: number;
  height: number;
};

const TEXT_SIZE_MULTIPLIERS: Record<TextSizeType, number> = {
  Small: 0.875,
  Medium: 1.0,
  Large: 1.125,
};

const BASE_FONT_SIZES = {
  title: 24,
  subtitle: 16,
  body: 16,
} as const;

const LINE_HEIGHT_RATIOS = {
  title: 1.33,
  subtitle: 1.33,
  body: 1.375,
} as const;

const BASE_IMAGE_SIZE = {
  width: 280,
  height: 190,
} as const;

const COLORS = {
  background: '#fff',
  text: {
    primary: '#000',
    secondary: '#222',
    white: '#fff',
  },
  primary: '#4F46E5',
  dot: {
    inactive: '#E5E7EB',
    active: '#4F46E5',
  },
} as const;

const SPACING = {
  container: { padding: 20 },
  textContainer: { marginTop: 50 },
  imageContainer: { marginTop: -20 },
  bottomRow: { paddingHorizontal: 20, marginBottom: 50 },
  bottomContainer: { paddingHorizontal: 20, marginBottom: 40 },
  button: { marginTop: 15, marginBottom: 8 },
  title: { marginBottom: 14 },
  skip: { marginLeft: 8 },
  next: { marginRight: 8 },
  dot: { marginHorizontal: 4 },
} as const;

const SIZES = {
  button: { height: 56, borderRadius: 8 },
  dot: { inactive: 8, active: 10 },
} as const;

const ONBOARDING_IMAGES = {
  screen1: require('../assets/images/onboarding1.png'),
  screen2: require('../assets/images/onboarding2.png'),
  screen3: require('../assets/images/onboarding3.png'),
} as const;

const calculateFontSize = (baseSize: number, multiplier: number, lineHeightRatio: number): FontSizeCalculation => ({
  fontSize: Math.round(baseSize * multiplier),
  lineHeight: Math.round(baseSize * multiplier * lineHeightRatio),
});

const generateFontSizes = (textSize: TextSizeType): FontSizes => {
  const multiplier = TEXT_SIZE_MULTIPLIERS[textSize];

  return {
    title: calculateFontSize(BASE_FONT_SIZES.title, multiplier, LINE_HEIGHT_RATIOS.title),
    subtitle: calculateFontSize(BASE_FONT_SIZES.subtitle, multiplier, LINE_HEIGHT_RATIOS.subtitle),
    body: calculateFontSize(BASE_FONT_SIZES.body, multiplier, LINE_HEIGHT_RATIOS.body),
  };
};

const calculateImageDimensions = (textSize: TextSizeType): ImageDimensions => {
  const multiplier = TEXT_SIZE_MULTIPLIERS[textSize];
  return {
    width: Math.round(BASE_IMAGE_SIZE.width * multiplier),
    height: Math.round(BASE_IMAGE_SIZE.height * multiplier),
  };
};

export const screenOptions = {
  headerShown: false,
};

type RenderItemProps = {
  item: OnboardingScreen;
};

type PaginationDotsProps = {
  currentPage: number;
  totalPages: number;
};

const PaginationDots = ({ currentPage, totalPages }: PaginationDotsProps) => (
  <View style={styles.dots}>
    {Array.from({ length: totalPages }).map((_, index) => (
      <View
        key={index}
        style={[
          styles.dot,
          currentPage === index && styles.activeDot,
        ]}
      />
    ))}
  </View>
);

export default function OnboardingContainer() {
  const [currentPage, setCurrentPage] = useState(0);
  const router = useRouter();
  const { t } = useLanguage();
  const { textSize } = useTextSize();
  const swiperRef = useRef<SwiperFlatList>(null);

  const screens = useMemo<OnboardingScreen[]>(
    () => [
      {
        key: '1',
        title: t('onboarding.title_1'),
        description: t('onboarding.desc_1'),
        image: ONBOARDING_IMAGES.screen1,
      },
      {
        key: '2',
        title: t('onboarding.title_2'),
        description: t('onboarding.desc_2'),
        image: ONBOARDING_IMAGES.screen2,
      },
      {
        key: '3',
        title: t('onboarding.title_3'),
        description: t('onboarding.desc_3'),
        image: ONBOARDING_IMAGES.screen3,
      },
    ],
    [t]
  );

  const fontSizes = useMemo(() => generateFontSizes(textSize as TextSizeType), [textSize]);

  const imageDimensions = useMemo(() => calculateImageDimensions(textSize as TextSizeType), [textSize]);

  const isLastPage = currentPage === screens.length - 1;

  const getItemLayout = useCallback(
    (_: any, index: number) => ({
      length: SCREEN_WIDTH,
      offset: SCREEN_WIDTH * index,
      index,
    }),
    []
  );

  const onIndexChanged = useCallback(({ index }: { index: number }) => {
    setCurrentPage(index);
  }, []);

  const handleNext = useCallback(() => {
    if (currentPage < screens.length - 1) {
      swiperRef.current?.scrollToIndex({
        index: currentPage + 1,
        animated: true,
      });
    } else {
      router.replace('/login');
    }
  }, [currentPage, screens.length, router]);

  const handleSkip = useCallback(() => {
    router.replace('/login');
  }, [router]);

  const dynamicStyles = useMemo(
    () =>
      StyleSheet.create({
        titleText: {
          ...fontSizes.title,
          fontWeight: 'bold',
          textAlign: 'center',
          marginBottom: SPACING.title.marginBottom,
        },
        subtitleText: {
          ...fontSizes.body,
          color: COLORS.text.secondary,
          textAlign: 'center',
        },
        skipText: {
          ...fontSizes.subtitle,
          color: COLORS.primary,
          marginLeft: SPACING.skip.marginLeft,
        },
        nextText: {
          ...fontSizes.subtitle,
          color: COLORS.text.primary,
          marginRight: SPACING.next.marginRight,
        },
        buttonText: {
          ...fontSizes.subtitle,
          color: COLORS.text.white,
          fontWeight: '600',
          textAlign: 'center',
        },
        image: {
          width: imageDimensions.width,
          height: imageDimensions.height,
        },
      }),
    [fontSizes, imageDimensions]
  );

  const renderItem = useCallback(
    ({ item }: RenderItemProps) => (
      <View style={styles.slideContainer}>
        <View style={styles.textContainer}>
          <Text style={dynamicStyles.titleText}>{item.title}</Text>
          <Text style={dynamicStyles.subtitleText}>{item.description}</Text>
        </View>

        <View style={styles.imageContainer}>
          <Image source={item.image} style={dynamicStyles.image} resizeMode="contain" />
        </View>
      </View>
    ),
    [dynamicStyles]
  );

  return (
    <View style={styles.container}>
      <SwiperFlatList
        ref={swiperRef}
        data={screens}
        renderItem={renderItem}
        onChangeIndex={onIndexChanged}
        showPagination={false}
        getItemLayout={getItemLayout}
      />

      {!isLastPage ? (
        <View style={styles.bottomRow}>
          <TouchableOpacity onPress={handleSkip} activeOpacity={0.7}>
            <Text style={dynamicStyles.skipText}>{t('onboarding.skip')}</Text>
          </TouchableOpacity>

          <PaginationDots currentPage={currentPage} totalPages={screens.length} />

          <TouchableOpacity onPress={handleNext} activeOpacity={0.7}>
            <Text style={dynamicStyles.nextText}>{t('onboarding.next')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.bottomContainer}>
          <PaginationDots currentPage={currentPage} totalPages={screens.length} />
          <TouchableOpacity style={styles.button} onPress={handleNext} activeOpacity={0.8}>
            <Text style={dynamicStyles.buttonText}>{t('onboarding.get_started')}</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  slideContainer: {
    flex: 1,
    width: SCREEN_WIDTH,
    backgroundColor: COLORS.background,
    padding: SPACING.container.padding,
    justifyContent: 'space-between',
  },
  textContainer: {
    alignItems: 'center',
    marginTop: SPACING.textContainer.marginTop,
  },
  imageContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: SPACING.imageContainer.marginTop,
  },
  bottomRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.bottomRow.paddingHorizontal,
    marginBottom: SPACING.bottomRow.marginBottom,
  },
  bottomContainer: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: SPACING.bottomContainer.paddingHorizontal,
    marginBottom: SPACING.bottomContainer.marginBottom,
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: SIZES.dot.inactive,
    height: SIZES.dot.inactive,
    borderRadius: SIZES.dot.inactive / 2,
    backgroundColor: COLORS.dot.inactive,
    marginHorizontal: SPACING.dot.marginHorizontal,
  },
  activeDot: {
    backgroundColor: COLORS.dot.active,
    width: SIZES.dot.active,
    height: SIZES.dot.active,
    borderRadius: SIZES.dot.active / 2,
  },
  button: {
    width: '100%',
    height: SIZES.button.height,
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.button.borderRadius,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.button.marginTop,
    marginBottom: SPACING.button.marginBottom,
  },
});