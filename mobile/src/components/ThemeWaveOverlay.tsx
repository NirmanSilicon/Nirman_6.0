import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, Easing, StyleSheet, View } from 'react-native';
import { getThemeColors } from '../constants/theme';
import { useRailStore } from '../stores/useRailStore';

const { height: SCREEN_H } = Dimensions.get('window');
const CURTAIN_H = SCREEN_H + 140;
const LIQUID_EASE = Easing.bezier(0.65, 0, 0.35, 1);

export const ThemeWaveOverlay: React.FC = () => {
  const { themeWaveNonce, targetWaveTheme, commitTheme } = useRailStore();

  const curtainY = useRef(new Animated.Value(-CURTAIN_H)).current;
  const crestY = useRef(new Animated.Value(-CURTAIN_H)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const activeAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (themeWaveNonce === 0) return;

    activeAnimRef.current?.stop();
    if (timerRef.current) clearTimeout(timerRef.current);

    const isToDark = targetWaveTheme === 'dark';
    const startY = isToDark ? -CURTAIN_H : CURTAIN_H;
    const endY = isToDark ? CURTAIN_H : -CURTAIN_H;

    curtainY.setValue(startY);
    crestY.setValue(startY);
    opacityAnim.setValue(1);

    timerRef.current = setTimeout(() => {
      commitTheme(targetWaveTheme);
    }, 460);

    const anim = Animated.sequence([
      Animated.parallel([
        Animated.timing(crestY, {
          toValue: 0,
          duration: 420,
          easing: LIQUID_EASE,
          useNativeDriver: true,
        }),
        Animated.timing(curtainY, {
          toValue: 0,
          duration: 450,
          delay: 30,
          easing: LIQUID_EASE,
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(40),
      Animated.parallel([
        Animated.timing(curtainY, {
          toValue: endY,
          duration: 440,
          easing: LIQUID_EASE,
          useNativeDriver: true,
        }),
        Animated.timing(crestY, {
          toValue: endY,
          duration: 420,
          delay: 20,
          easing: LIQUID_EASE,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 60,
        useNativeDriver: true,
      }),
    ]);

    activeAnimRef.current = anim;
    anim.start();

    return () => {
      anim.stop();
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [themeWaveNonce, targetWaveTheme, commitTheme, curtainY, crestY, opacityAnim]);

  if (themeWaveNonce === 0) return null;

  const targetColors = getThemeColors(targetWaveTheme);
  const crestColor = targetWaveTheme === 'dark' ? '#888888' : '#CBD2DC';

  return (
    <View pointerEvents="none" style={styles.overlay}>
      <Animated.View
        style={[
          styles.curtain,
          {
            backgroundColor: crestColor,
            opacity: opacityAnim,
            transform: [{ translateY: crestY }],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.curtain,
          {
            backgroundColor: targetColors.bg,
            opacity: opacityAnim,
            transform: [{ translateY: curtainY }],
          },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 999,
    overflow: 'hidden',
  },
  curtain: {
    position: 'absolute',
    top: -70,
    left: -30,
    right: -30,
    height: CURTAIN_H,
    borderBottomLeftRadius: 90,
    borderBottomRightRadius: 90,
    borderTopLeftRadius: 90,
    borderTopRightRadius: 90,
  },
});
