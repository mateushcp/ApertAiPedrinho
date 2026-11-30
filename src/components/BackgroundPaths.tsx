import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

/**
 * React Native port of the web BackgroundPaths component.
 * Uses react-native-svg for the paths and the built-in Animated API
 * to softly pulse the whole background (cheap — one driver, no per-path animation).
 */

function buildPaths(position: number) {
  return Array.from({ length: 36 }, (_, i) => {
    const d = `M-${380 - i * 5 * position} -${189 + i * 6}C-${
      380 - i * 5 * position
    } -${189 + i * 6} -${312 - i * 5 * position} ${216 - i * 6} ${
      152 - i * 5 * position
    } ${343 - i * 6}C${616 - i * 5 * position} ${470 - i * 6} ${
      684 - i * 5 * position
    } ${875 - i * 6} ${684 - i * 5 * position} ${875 - i * 6}`;
    return {
      id: `${position}-${i}`,
      d,
      strokeWidth: 0.5 + i * 0.03,
      opacity: 0.1 + i * 0.03,
    };
  });
}

const pathsA = buildPaths(1);
const pathsB = buildPaths(-1);

interface Props {
  color?: string;
  style?: ViewStyle;
}

const BackgroundPaths: React.FC<Props> = ({ color = '#ffffff', style }) => {
  const pulse = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 8000,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.5,
          duration: 8000,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { opacity: pulse }, style]}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 696 316"
        preserveAspectRatio="xMidYMid slice"
      >
        {pathsA.map((p) => (
          <Path
            key={p.id}
            d={p.d}
            stroke={color}
            strokeWidth={p.strokeWidth}
            strokeOpacity={p.opacity}
            fill="none"
          />
        ))}
        {pathsB.map((p) => (
          <Path
            key={p.id}
            d={p.d}
            stroke={color}
            strokeWidth={p.strokeWidth}
            strokeOpacity={p.opacity}
            fill="none"
          />
        ))}
      </Svg>
    </Animated.View>
  );
};

export default BackgroundPaths;
