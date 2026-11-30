import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, Easing, StyleSheet, View } from 'react-native';
import BackgroundPaths from '../../components/BackgroundPaths';
import { COLORS } from '../../utils/constants';

interface Props {
  onFinish: () => void;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');

/**
 * Animated splash shown once on cold start. "Apertai" slides in from the
 * right, lands center, holds briefly, fades out, then `onFinish` is called.
 */
const SplashScreen: React.FC<Props> = ({ onFinish }) => {
  const translateX = useRef(new Animated.Value(SCREEN_WIDTH * 0.9)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const screenOpacity = useRef(new Animated.Value(1)).current;
  const shimmer = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      // 1) slide in from right with fade
      Animated.parallel([
        Animated.timing(translateX, {
          toValue: 0,
          duration: 850,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 600,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
      // 2) shimmer pulse
      Animated.timing(shimmer, {
        toValue: 1,
        duration: 550,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
      // 3) hold
      Animated.delay(250),
      // 4) fade whole screen out
      Animated.timing(screenOpacity, {
        toValue: 0,
        duration: 350,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) onFinish();
    });
  }, [onFinish, opacity, screenOpacity, shimmer, translateX]);

  const shimmerScale = shimmer.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [1, 1.06, 1],
  });

  return (
    <Animated.View style={[styles.root, { opacity: screenOpacity }]}>
      <BackgroundPaths color={COLORS.primary} />
      <View style={styles.overlay} />

      <View style={styles.center}>
        <Animated.Text
          style={[
            styles.logo,
            {
              opacity,
              transform: [{ translateX }, { scale: shimmerScale }],
            },
          ]}
        >
          Apertai
        </Animated.Text>
        <Animated.View
          style={[
            styles.underline,
            {
              opacity,
              transform: [{ scaleX: opacity }],
            },
          ]}
        />
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.background,
    zIndex: 100,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10,10,10,0.55)',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  logo: {
    color: COLORS.primary,
    fontSize: 56,
    fontWeight: '900',
    letterSpacing: -2,
    textShadowColor: 'rgba(229,118,5,0.45)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 24,
  },
  underline: {
    marginTop: 14,
    width: 120,
    height: 3,
    borderRadius: 2,
    backgroundColor: COLORS.primary,
  },
});

export default SplashScreen;
